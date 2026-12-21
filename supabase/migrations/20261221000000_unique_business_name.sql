-- Validación única de nombre de empresa y verificación automática con 3 sugerencias
CREATE OR REPLACE FUNCTION public.normalize_business_slug(p_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT pg_catalog.regexp_replace(
    pg_catalog.regexp_replace(
      pg_catalog.regexp_replace(
        pg_catalog.regexp_replace(
          pg_catalog.translate(
            pg_catalog.lower(pg_catalog.btrim(coalesce(p_name, ''))),
            'áéíóúüñàèìòùâêîôûãõç',
            'aeiouunaeiouaeiouaoc'
          ),
          '[^a-z0-9\s-]', '', 'g'
        ),
        '[\s-]+', '-', 'g'
      ),
      '^-+|-+$', '', 'g'
    ),
    '-{2,}', '-', 'g'
  );
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_perfiles_business_slug_unique
  ON public.perfiles (public.normalize_business_slug(business_name))
  WHERE pg_catalog.btrim(business_name) <> ''
    AND pg_catalog.lower(pg_catalog.btrim(business_name)) <> 'mi negocio';

CREATE OR REPLACE FUNCTION public.verificar_nombre_empresa(
  p_nombre text,
  p_exclude_uid uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_clean text;
  v_slug text;
  v_compact text;
  v_taken boolean := false;
  v_reserved text[] := ARRAY['www', 'app', 'admin', 'api', 'dashboard', 'preview', 'shooter', 'auth', 'mail', 'static'];
  v_chars text := '0123456789abcdefghijklmnopqrstuvwxyz';
  v_suggestions text[] := ARRAY[]::text[];
  v_suffix text;
  v_cand_name text;
  v_cand_slug text;
  v_cand_compact text;
  v_cand_taken boolean;
  v_attempts int := 0;
  v_idx1 int;
  v_idx2 int;
BEGIN
  v_clean := pg_catalog.regexp_replace(
    pg_catalog.regexp_replace(pg_catalog.btrim(coalesce(p_nombre, '')), '[^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ\s]', '', 'g'),
    '\s{2,}', ' ', 'g'
  );
  v_slug := public.normalize_business_slug(v_clean);
  v_compact := pg_catalog.replace(v_slug, '-', '');

  IF v_slug = '' OR pg_catalog.length(v_slug) < 2 OR v_slug = ANY(v_reserved) OR v_slug LIKE '%-link' OR pg_catalog.lower(v_clean) = 'mi negocio' THEN
    RETURN jsonb_build_object(
      'available', false,
      'slug', v_slug,
      'reason', CASE WHEN v_slug = '' OR pg_catalog.length(v_slug) < 2 THEN 'too_short' ELSE 'reserved' END,
      'suggestions', ARRAY[]::text[]
    );
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.perfiles p
    WHERE (p_exclude_uid IS NULL OR p.id <> p_exclude_uid)
      AND pg_catalog.btrim(p.business_name) <> ''
      AND pg_catalog.lower(pg_catalog.btrim(p.business_name)) <> 'mi negocio'
      AND (
        public.normalize_business_slug(p.business_name) = v_slug
        OR pg_catalog.replace(public.normalize_business_slug(p.business_name), '-', '') = v_compact
      )
  ) OR EXISTS (
    SELECT 1
    FROM public.sitios_cmd s
    WHERE (p_exclude_uid IS NULL OR s.user_id <> p_exclude_uid)
      AND (
        s.subdominio = v_slug
        OR pg_catalog.replace(s.subdominio, '-', '') = v_compact
        OR (
          pg_catalog.btrim(s.titulo_sitio) <> ''
          AND pg_catalog.lower(pg_catalog.btrim(s.titulo_sitio)) <> 'wanter atelier'
          AND (
            public.normalize_business_slug(s.titulo_sitio) = v_slug
            OR pg_catalog.replace(public.normalize_business_slug(s.titulo_sitio), '-', '') = v_compact
          )
        )
      )
  ) INTO v_taken;

  IF NOT v_taken THEN
    RETURN jsonb_build_object(
      'available', true,
      'slug', v_slug,
      'reason', 'ok',
      'suggestions', ARRAY[]::text[]
    );
  END IF;

  WHILE coalesce(pg_catalog.array_length(v_suggestions, 1), 0) < 3 AND v_attempts < 40 LOOP
    v_attempts := v_attempts + 1;
    v_idx1 := 1 + pg_catalog.floor(pg_catalog.random() * 36)::int;
    v_idx2 := 1 + pg_catalog.floor(pg_catalog.random() * 36)::int;
    IF v_attempts <= 2 THEN
      v_suffix := pg_catalog.substr('0123456789', 1 + pg_catalog.floor(pg_catalog.random() * 10)::int, 1)
               || pg_catalog.substr(v_chars, v_idx2, 1);
    ELSE
      v_suffix := pg_catalog.substr(v_chars, v_idx1, 1) || pg_catalog.substr(v_chars, v_idx2, 1);
    END IF;

    v_cand_name := v_clean || v_suffix;
    v_cand_slug := public.normalize_business_slug(v_cand_name);
    v_cand_compact := pg_catalog.replace(v_cand_slug, '-', '');

    CONTINUE WHEN v_cand_name = ANY(v_suggestions);

    SELECT EXISTS (
      SELECT 1
      FROM public.perfiles p
      WHERE (p_exclude_uid IS NULL OR p.id <> p_exclude_uid)
        AND (
          public.normalize_business_slug(p.business_name) = v_cand_slug
          OR pg_catalog.replace(public.normalize_business_slug(p.business_name), '-', '') = v_cand_compact
        )
    ) OR EXISTS (
      SELECT 1
      FROM public.sitios_cmd s
      WHERE (p_exclude_uid IS NULL OR s.user_id <> p_exclude_uid)
        AND (
          s.subdominio = v_cand_slug
          OR pg_catalog.replace(s.subdominio, '-', '') = v_cand_compact
          OR (
            pg_catalog.btrim(s.titulo_sitio) <> ''
            AND (
              public.normalize_business_slug(s.titulo_sitio) = v_cand_slug
              OR pg_catalog.replace(public.normalize_business_slug(s.titulo_sitio), '-', '') = v_cand_compact
            )
          )
        )
    ) INTO v_cand_taken;

    IF NOT v_cand_taken THEN
      v_suggestions := pg_catalog.array_append(v_suggestions, v_cand_name);
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'available', false,
    'slug', v_slug,
    'reason', 'taken',
    'suggestions', v_suggestions
  );
END;
$$;

REVOKE ALL ON FUNCTION public.verificar_nombre_empresa(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verificar_nombre_empresa(text, uuid) TO anon, authenticated;
