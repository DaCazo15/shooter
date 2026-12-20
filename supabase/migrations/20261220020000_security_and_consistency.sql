-- ============================================================================
-- Wanter: Blindaje de catálogo público, reversión de saldo, columnas dedicadas y Storage DELETE
-- ============================================================================

-- 1. COLUMNAS DEDICADAS QUE ANTES DEPENDÍAN DE LOCALSTORAGE / JSONB
ALTER TABLE public.cuentas
  ADD COLUMN IF NOT EXISTS tipo_cuenta text NOT NULL DEFAULT 'efectivo';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'cuentas_tipo_cuenta_check'
  ) THEN
    ALTER TABLE public.cuentas
      ADD CONSTRAINT cuentas_tipo_cuenta_check
      CHECK (tipo_cuenta IN ('efectivo', 'banco', 'digital'));
  END IF;
END $$;

ALTER TABLE public.sitios_cmd
  ADD COLUMN IF NOT EXISTS tipo_sitio text NOT NULL DEFAULT 'landing';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sitios_cmd_tipo_sitio_check'
  ) THEN
    ALTER TABLE public.sitios_cmd
      ADD CONSTRAINT sitios_cmd_tipo_sitio_check
      CHECK (tipo_sitio IN ('landing', 'ecommerce'));
  END IF;
END $$;

UPDATE public.sitios_cmd
SET tipo_sitio = CASE
  WHEN footer_config->>'tipoSitio' = 'ecommerce' THEN 'ecommerce'
  ELSE 'landing'
END
WHERE footer_config ? 'tipoSitio';

-- 2. BLINDAR COSTO Y CALCULO_CHAT EN PUBLIC.CATALOGO
-- Solo el dueño puede leer public.catalogo completo; la vitrina pública usa RPC segura.
DROP POLICY IF EXISTS "catalogo_select_public" ON public.catalogo;
DROP POLICY IF EXISTS "catalogo_select_own" ON public.catalogo;

CREATE POLICY "catalogo_select_own" ON public.catalogo
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

REVOKE SELECT ON TABLE public.catalogo FROM anon;

CREATE OR REPLACE FUNCTION public.obtener_catalogo_publico(p_store_uid uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  titulo text,
  categoria text,
  descripcion text,
  imagen text,
  precio numeric(12,2),
  stock integer,
  variantes jsonb,
  destacado boolean,
  codigo_barras text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    c.id,
    c.user_id,
    c.titulo,
    c.categoria,
    c.descripcion,
    c.imagen,
    c.precio,
    c.stock,
    c.variantes,
    c.destacado,
    c.codigo_barras,
    c.created_at
  FROM public.catalogo c
  WHERE c.user_id = p_store_uid
  ORDER BY c.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.obtener_catalogo_publico(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.obtener_catalogo_publico(uuid) TO anon, authenticated;

-- 3. REVERTIR SALDO ATÓMICAMENTE AL ELIMINAR UN MOVIMIENTO DE CAJA
CREATE OR REPLACE FUNCTION private.revertir_movimiento_caja()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_delta numeric(14,2);
BEGIN
  v_delta := CASE WHEN OLD.tipo = 'ingreso' THEN -OLD.monto ELSE OLD.monto END;

  UPDATE public.cuentas
  SET saldo_actual = saldo_actual + v_delta
  WHERE id = OLD.cuenta_id AND user_id = OLD.user_id;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS on_movimiento_caja_delete ON public.movimientos_caja;
CREATE TRIGGER on_movimiento_caja_delete
  AFTER DELETE ON public.movimientos_caja
  FOR EACH ROW EXECUTE FUNCTION private.revertir_movimiento_caja();

-- 4. PERMITIR AL DUEÑO ELIMINAR ARCHIVOS PROPIOS EN STORAGE (wanter-media)
DROP POLICY IF EXISTS "wanter_media_auth_delete" ON storage.objects;
CREATE POLICY "wanter_media_auth_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'wanter-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 5. ÍNDICES PARA LLAVES FORÁNEAS (Performance Advisor)
CREATE INDEX IF NOT EXISTS idx_movimientos_caja_cuenta_id
  ON public.movimientos_caja (cuenta_id);

CREATE INDEX IF NOT EXISTS idx_cuentas_por_pagar_proveedor_id
  ON public.cuentas_por_pagar (proveedor_id)
  WHERE proveedor_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_documentos_notas_pedido_id
  ON public.documentos_notas (pedido_id)
  WHERE pedido_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_documentos_notas_cliente_id
  ON public.documentos_notas (cliente_id)
  WHERE cliente_id IS NOT NULL;
