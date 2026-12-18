-- ============================================================================
-- Wanter: Variantes de catálogo + Pedidos web por confirmar con código único
-- ============================================================================

ALTER TABLE public.catalogo
  ADD COLUMN IF NOT EXISTS variantes jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS codigo_pedido text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS origen text NOT NULL DEFAULT 'manual'
    CHECK (origen IN ('manual', 'web')),
  ADD COLUMN IF NOT EXISTS por_confirmar boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_pedidos_user_codigo
  ON public.pedidos (user_id, codigo_pedido)
  WHERE codigo_pedido <> '';

CREATE OR REPLACE FUNCTION public.crear_pedido_web(
  p_store_uid uuid,
  p_cliente_nombre text,
  p_cliente_telefono text DEFAULT '',
  p_items jsonb DEFAULT '[]'::jsonb,
  p_nota text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item jsonb;
  v_prod_id uuid;
  v_qty integer;
  v_variante text;
  v_titulo text;
  v_precio numeric(12,2);
  v_stock integer;
  v_total numeric(14,2) := 0;
  v_lineas text[] := ARRAY[]::text[];
  v_codigo text;
  v_pedido_id uuid;
  v_cliente_final text;
  v_descripcion text;
BEGIN
  IF p_store_uid IS NULL THEN
    RAISE EXCEPTION 'Tienda inválida';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_store_uid) THEN
    RAISE EXCEPTION 'La tienda no existe';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) < 1 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'El carrito debe incluir entre 1 y 50 productos';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_prod_id := NULLIF(v_item->>'productoId', '')::uuid;
    v_qty := GREATEST(1, LEAST(999, COALESCE((v_item->>'cantidad')::integer, 1)));
    v_variante := trim(COALESCE(v_item->>'variante', ''));

    SELECT titulo, precio, stock
      INTO v_titulo, v_precio, v_stock
      FROM public.catalogo
     WHERE id = v_prod_id
       AND user_id = p_store_uid;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no encontrado en el catálogo de esta tienda';
    END IF;

    IF v_stock <= 0 THEN
      RAISE EXCEPTION 'Producto agotado: %', v_titulo;
    END IF;

    IF v_qty > v_stock THEN
      RAISE EXCEPTION 'Stock insuficiente para % (disponible: %)', v_titulo, v_stock;
    END IF;

    v_total := v_total + (v_precio * v_qty);
    v_lineas := array_append(
      v_lineas,
      format('%sx %s%s ($%s)', v_qty, v_titulo, CASE WHEN v_variante <> '' THEN ' [' || v_variante || ']' ELSE '' END, to_char(v_precio * v_qty, 'FM999999990.00'))
    );
  END LOOP;

  v_codigo := 'WNT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));
  v_cliente_final := COALESCE(NULLIF(trim(p_cliente_nombre), ''), 'Cliente Web');
  v_descripcion := array_to_string(v_lineas, ' · ');

  IF NULLIF(trim(COALESCE(p_nota, '')), '') IS NOT NULL THEN
    v_descripcion := v_descripcion || ' | Nota: ' || left(trim(p_nota), 240);
  END IF;

  INSERT INTO public.pedidos (
    user_id,
    cliente_nombre,
    cliente_telefono,
    descripcion,
    total,
    abonos,
    estado_taller,
    codigo_pedido,
    origen,
    por_confirmar
  )
  VALUES (
    p_store_uid,
    left(v_cliente_final, 120),
    left(trim(COALESCE(p_cliente_telefono, '')), 40),
    v_descripcion,
    v_total,
    '[]'::jsonb,
    'pendiente',
    v_codigo,
    'web',
    true
  )
  RETURNING id INTO v_pedido_id;

  INSERT INTO public.notificaciones (
    user_id,
    tipo,
    titulo,
    mensaje,
    enlace,
    metadata
  )
  VALUES (
    p_store_uid,
    'sistema',
    format('Nuevo pedido web #%s', v_codigo),
    format('%s envió un pedido por $%s (por confirmar vía WhatsApp).', left(v_cliente_final, 80), to_char(v_total, 'FM999999990.00')),
    '/dashboard/pedidos',
    jsonb_build_object('pedido_id', v_pedido_id, 'codigo_pedido', v_codigo, 'origen', 'web')
  );

  RETURN jsonb_build_object(
    'id', v_pedido_id,
    'codigo', v_codigo,
    'total', v_total
  );
END;
$$;

REVOKE ALL ON FUNCTION public.crear_pedido_web(uuid, text, text, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.crear_pedido_web(uuid, text, text, jsonb, text) TO anon, authenticated;
