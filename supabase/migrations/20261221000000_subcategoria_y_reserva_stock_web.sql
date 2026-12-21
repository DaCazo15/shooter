-- ============================================================================
-- Wanter: Subcategoría en catálogo + Reserva y restauración automática de stock en pedidos web
-- ============================================================================

-- 1. SUBCATEGORÍA EN CATÁLOGO Y RPC PÚBLICA
ALTER TABLE public.catalogo
  ADD COLUMN IF NOT EXISTS subcategoria text NOT NULL DEFAULT '';

DROP FUNCTION IF EXISTS public.obtener_catalogo_publico(uuid);

CREATE OR REPLACE FUNCTION public.obtener_catalogo_publico_v2(p_store_uid uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  titulo text,
  categoria text,
  subcategoria text,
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
    c.subcategoria,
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

REVOKE ALL ON FUNCTION public.obtener_catalogo_publico_v2(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.obtener_catalogo_publico_v2(uuid) TO anon, authenticated;

-- 2. ESTRUCTURA DE ITEMS Y RESERVA DE STOCK EN PEDIDOS
ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS items jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS stock_reservado boolean NOT NULL DEFAULT false;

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
  v_items_snapshot jsonb := '[]'::jsonb;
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
       AND user_id = p_store_uid
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no encontrado en el catálogo de esta tienda';
    END IF;

    IF v_stock <= 0 THEN
      RAISE EXCEPTION 'Producto agotado: %', v_titulo;
    END IF;

    IF v_qty > v_stock THEN
      RAISE EXCEPTION 'Stock insuficiente para % (disponible: %)', v_titulo, v_stock;
    END IF;

    -- Reservar stock inmediatamente mientras el pedido está por confirmar/pagar
    UPDATE public.catalogo
       SET stock = GREATEST(0, stock - v_qty)
     WHERE id = v_prod_id
       AND user_id = p_store_uid;

    v_total := v_total + (v_precio * v_qty);
    v_lineas := array_append(
      v_lineas,
      format('%sx %s%s ($%s)', v_qty, v_titulo, CASE WHEN v_variante <> '' THEN ' [' || v_variante || ']' ELSE '' END, to_char(v_precio * v_qty, 'FM999999990.00'))
    );
    v_items_snapshot := v_items_snapshot || jsonb_build_array(
      jsonb_build_object(
        'productoId', v_prod_id,
        'titulo', v_titulo,
        'cantidad', v_qty,
        'precio', v_precio,
        'variante', v_variante
      )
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
    por_confirmar,
    items,
    stock_reservado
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
    true,
    v_items_snapshot,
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

-- 3. RESTAURAR STOCK AUTOMÁTICAMENTE SI SE ELIMINA UN PEDIDO NO ENTREGADO CON STOCK RESERVADO
CREATE OR REPLACE FUNCTION private.restaurar_stock_pedido()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item jsonb;
  v_prod_id uuid;
  v_qty integer;
BEGIN
  IF COALESCE(OLD.stock_reservado, false) = false THEN
    RETURN OLD;
  END IF;

  IF COALESCE(OLD.estado_taller, 'pendiente') = 'entregado' THEN
    RETURN OLD;
  END IF;

  IF OLD.items IS NULL OR jsonb_typeof(OLD.items) <> 'array' THEN
    RETURN OLD;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(OLD.items)
  LOOP
    BEGIN
      v_prod_id := NULLIF(v_item->>'productoId', '')::uuid;
    EXCEPTION WHEN OTHERS THEN
      v_prod_id := NULL;
    END;
    v_qty := GREATEST(0, COALESCE((v_item->>'cantidad')::integer, 0));

    IF v_prod_id IS NOT NULL AND v_qty > 0 THEN
      UPDATE public.catalogo
         SET stock = stock + v_qty
       WHERE id = v_prod_id
         AND user_id = OLD.user_id;
    END IF;
  END LOOP;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS on_pedido_delete_restaurar_stock ON public.pedidos;
CREATE TRIGGER on_pedido_delete_restaurar_stock
  AFTER DELETE ON public.pedidos
  FOR EACH ROW EXECUTE FUNCTION private.restaurar_stock_pedido();
