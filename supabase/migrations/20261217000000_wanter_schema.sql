-- ============================================================================
-- Wanter: Esquema Postgres inicial, RLS, Realtime, Storage y Notificaciones
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS private;

-- Permisos explícitos del esquema public para Data API
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- ============================================================================
-- 1. PERFILES DE NEGOCIO Y USUARIO
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.perfiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  display_name text NOT NULL DEFAULT 'Usuario',
  business_name text NOT NULL DEFAULT 'Mi Negocio',
  bio text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  currency text NOT NULL DEFAULT 'USD',
  currency_symbol text NOT NULL DEFAULT '$',
  avatar_url text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  legal_settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "perfiles_select_own" ON public.perfiles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY "perfiles_insert_own" ON public.perfiles
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "perfiles_update_own" ON public.perfiles
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

GRANT SELECT, INSERT, UPDATE ON TABLE public.perfiles TO authenticated;

-- ============================================================================
-- 2. CONSTRUCTOR WEB & LINKTREE (CMD)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sitios_cmd (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  tema_id text NOT NULL DEFAULT 'botanico',
  subdominio text NOT NULL UNIQUE,
  titulo_sitio text NOT NULL DEFAULT 'Wanter Atelier',
  descripcion text NOT NULL DEFAULT '',
  bloques_web jsonb NOT NULL DEFAULT '[]'::jsonb,
  linktree jsonb NOT NULL DEFAULT '{}'::jsonb,
  footer_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sitios_cmd_subdominio ON public.sitios_cmd (subdominio);

ALTER TABLE public.sitios_cmd ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sitios_cmd_select_public" ON public.sitios_cmd
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "sitios_cmd_insert_own" ON public.sitios_cmd
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "sitios_cmd_update_own" ON public.sitios_cmd
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "sitios_cmd_delete_own" ON public.sitios_cmd
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

GRANT SELECT ON TABLE public.sitios_cmd TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sitios_cmd TO authenticated;

-- ============================================================================
-- 3. CATÁLOGO DE PRODUCTOS (Lectura pública para tienda, escritura dueño)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.catalogo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  categoria text NOT NULL DEFAULT 'General',
  descripcion text NOT NULL DEFAULT '',
  imagen text NOT NULL DEFAULT '',
  precio numeric(12,2) NOT NULL DEFAULT 0,
  costo numeric(12,2) NOT NULL DEFAULT 0,
  stock integer NOT NULL DEFAULT 0,
  destacado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalogo_user_created ON public.catalogo (user_id, created_at DESC);

ALTER TABLE public.catalogo ENABLE ROW LEVEL SECURITY;

CREATE POLICY "catalogo_select_public" ON public.catalogo
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "catalogo_insert_own" ON public.catalogo
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "catalogo_update_own" ON public.catalogo
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "catalogo_delete_own" ON public.catalogo
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

GRANT SELECT ON TABLE public.catalogo TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalogo TO authenticated;

-- ============================================================================
-- 4. INVENTARIO DE INSUMOS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.inventario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  categoria text NOT NULL DEFAULT 'General',
  cantidad numeric(12,2) NOT NULL DEFAULT 0,
  unidad text NOT NULL DEFAULT 'unidad',
  costo_unitario numeric(12,2) NOT NULL DEFAULT 0,
  stock_minimo numeric(12,2) NOT NULL DEFAULT 0,
  proveedor text NOT NULL DEFAULT '',
  notas text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventario_user ON public.inventario (user_id, created_at DESC);

ALTER TABLE public.inventario ENABLE ROW LEVEL SECURITY;

CREATE POLICY "inventario_select_own" ON public.inventario
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "inventario_insert_own" ON public.inventario
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "inventario_update_own" ON public.inventario
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "inventario_delete_own" ON public.inventario
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.inventario TO authenticated;

-- ============================================================================
-- 5. PROVEEDORES Y CLIENTES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.proveedores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  apellido text NOT NULL DEFAULT '',
  telefono text NOT NULL DEFAULT '',
  correo text NOT NULL DEFAULT '',
  mercancia text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_proveedores_user ON public.proveedores (user_id, created_at DESC);

ALTER TABLE public.proveedores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "proveedores_select_own" ON public.proveedores
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "proveedores_insert_own" ON public.proveedores
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "proveedores_update_own" ON public.proveedores
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "proveedores_delete_own" ON public.proveedores
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.proveedores TO authenticated;

CREATE TABLE IF NOT EXISTS public.clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  apellido text NOT NULL DEFAULT '',
  telefono text NOT NULL DEFAULT '',
  correo text NOT NULL DEFAULT '',
  direccion text NOT NULL DEFAULT '',
  cantidad_pedidos integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clientes_user ON public.clientes (user_id, created_at DESC);

ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "clientes_select_own" ON public.clientes
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "clientes_insert_own" ON public.clientes
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "clientes_update_own" ON public.clientes
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "clientes_delete_own" ON public.clientes
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.clientes TO authenticated;

-- ============================================================================
-- 6. CUENTAS MULTIMONEDA Y MOVIMIENTOS DE CAJA
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.cuentas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  moneda text NOT NULL DEFAULT 'USD',
  saldo_inicial numeric(14,2) NOT NULL DEFAULT 0,
  saldo_actual numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cuentas_user ON public.cuentas (user_id, created_at DESC);

ALTER TABLE public.cuentas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cuentas_select_own" ON public.cuentas
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "cuentas_insert_own" ON public.cuentas
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "cuentas_update_own" ON public.cuentas
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "cuentas_delete_own" ON public.cuentas
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cuentas TO authenticated;

CREATE TABLE IF NOT EXISTS public.movimientos_caja (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cuenta_id uuid NOT NULL REFERENCES public.cuentas(id) ON DELETE CASCADE,
  cuenta_nombre text NOT NULL DEFAULT '',
  moneda text NOT NULL DEFAULT 'USD',
  tipo text NOT NULL CHECK (tipo IN ('ingreso', 'egreso')),
  monto numeric(14,2) NOT NULL CHECK (monto > 0),
  concepto text NOT NULL DEFAULT '',
  categoria text NOT NULL DEFAULT 'General',
  fecha timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_movimientos_user_fecha ON public.movimientos_caja (user_id, fecha DESC);

ALTER TABLE public.movimientos_caja ENABLE ROW LEVEL SECURITY;

CREATE POLICY "movimientos_select_own" ON public.movimientos_caja
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "movimientos_insert_own" ON public.movimientos_caja
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "movimientos_delete_own" ON public.movimientos_caja
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, DELETE ON TABLE public.movimientos_caja TO authenticated;

-- ============================================================================
-- 7. PEDIDOS, ABONOS Y CALCULADORA
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cliente_nombre text NOT NULL,
  cliente_telefono text NOT NULL DEFAULT '',
  descripcion text NOT NULL DEFAULT '',
  total numeric(14,2) NOT NULL DEFAULT 0,
  abonos jsonb NOT NULL DEFAULT '[]'::jsonb,
  estado_taller text NOT NULL DEFAULT 'pendiente' CHECK (estado_taller IN ('pendiente', 'en_proceso', 'listo', 'entregado')),
  fecha_entrega date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pedidos_user_created ON public.pedidos (user_id, created_at DESC);

ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pedidos_select_own" ON public.pedidos
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "pedidos_insert_own" ON public.pedidos
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "pedidos_update_own" ON public.pedidos
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "pedidos_delete_own" ON public.pedidos
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.pedidos TO authenticated;

CREATE TABLE IF NOT EXISTS public.calculos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  cantidad_produccion integer NOT NULL DEFAULT 1,
  margen_ganancia numeric(6,2) NOT NULL DEFAULT 50,
  horas_trabajo numeric(8,2) NOT NULL DEFAULT 0,
  precio_hora numeric(10,2) NOT NULL DEFAULT 0,
  costo_empaque_envio numeric(10,2) NOT NULL DEFAULT 0,
  costo_total_unitario numeric(12,2) NOT NULL DEFAULT 0,
  pvp_sugerido_unitario numeric(12,2) NOT NULL DEFAULT 0,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_calculos_user_created ON public.calculos (user_id, created_at DESC);

ALTER TABLE public.calculos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "calculos_select_own" ON public.calculos
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "calculos_insert_own" ON public.calculos
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "calculos_delete_own" ON public.calculos
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, DELETE ON TABLE public.calculos TO authenticated;

-- ============================================================================
-- 8. NOTIFICACIONES IN-APP EN TIEMPO REAL
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notificaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo text NOT NULL DEFAULT 'sistema',
  titulo text NOT NULL,
  mensaje text NOT NULL,
  leida boolean NOT NULL DEFAULT false,
  enlace text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notificaciones_user_leida ON public.notificaciones (user_id, leida, created_at DESC);

ALTER TABLE public.notificaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notificaciones_select_own" ON public.notificaciones
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "notificaciones_insert_own" ON public.notificaciones
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "notificaciones_update_own" ON public.notificaciones
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "notificaciones_delete_own" ON public.notificaciones
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.notificaciones TO authenticated;

-- ============================================================================
-- 9. TRIGGERS EN ESQUEMA PRIVADO (No expuestos por REST API)
-- ============================================================================

-- 9.1 Crear perfil y notificación de bienvenida al registrarse
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfiles (id, email, display_name, business_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'Usuario'),
    COALESCE(NEW.raw_user_meta_data->>'business_name', 'Mi Negocio')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.notificaciones (user_id, tipo, titulo, mensaje, enlace)
  VALUES (
    NEW.id,
    'bienvenida',
    '¡Bienvenido a Wanter!',
    'Tu taller ya está listo. Configura tu primera cuenta en Caja o calcula el costo de tu primer producto.',
    '/dashboard/calculadora'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- 9.2 Actualización atómica de saldo al registrar movimiento de caja
CREATE OR REPLACE FUNCTION private.aplicar_movimiento_caja()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_delta numeric(14,2);
BEGIN
  v_delta := CASE WHEN NEW.tipo = 'ingreso' THEN NEW.monto ELSE -NEW.monto END;

  UPDATE public.cuentas
  SET saldo_actual = saldo_actual + v_delta
  WHERE id = NEW.cuenta_id AND user_id = NEW.user_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_movimiento_caja_insert ON public.movimientos_caja;
CREATE TRIGGER on_movimiento_caja_insert
  AFTER INSERT ON public.movimientos_caja
  FOR EACH ROW EXECUTE FUNCTION private.aplicar_movimiento_caja();

-- 9.3 Notificación automática por stock bajo en inventario
CREATE OR REPLACE FUNCTION private.notificar_stock_bajo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.stock_minimo > 0 AND NEW.cantidad <= NEW.stock_minimo THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.notificaciones
      WHERE user_id = NEW.user_id
        AND tipo = 'stock_bajo'
        AND leida = false
        AND metadata->>'inventario_id' = NEW.id::text
    ) THEN
      INSERT INTO public.notificaciones (user_id, tipo, titulo, mensaje, enlace, metadata)
      VALUES (
        NEW.user_id,
        'stock_bajo',
        'Stock crítico: ' || NEW.nombre,
        format('Quedan %s %s (mínimo sugerido: %s).', NEW.cantidad, NEW.unidad, NEW.stock_minimo),
        '/dashboard/inventario',
        jsonb_build_object('inventario_id', NEW.id::text)
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_inventario_stock_check ON public.inventario;
CREATE TRIGGER on_inventario_stock_check
  AFTER INSERT OR UPDATE ON public.inventario
  FOR EACH ROW EXECUTE FUNCTION private.notificar_stock_bajo();

-- 9.4 Notificación automática cuando un pedido pasa a estado "listo"
CREATE OR REPLACE FUNCTION private.notificar_pedido_listo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.estado_taller = 'listo' AND (OLD.estado_taller IS DISTINCT FROM 'listo') THEN
    INSERT INTO public.notificaciones (user_id, tipo, titulo, mensaje, enlace, metadata)
    VALUES (
      NEW.user_id,
      'pedido_listo',
      'Pedido listo para entregar',
      format('El pedido de %s ya está marcado como listo. Envía su comprobante por WhatsApp.', NEW.cliente_nombre),
      '/dashboard/pedidos',
      jsonb_build_object('pedido_id', NEW.id::text)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_pedido_listo ON public.pedidos;
CREATE TRIGGER on_pedido_listo
  AFTER UPDATE ON public.pedidos
  FOR EACH ROW EXECUTE FUNCTION private.notificar_pedido_listo();

-- ============================================================================
-- 10. REALTIME PUBLICATION
-- ============================================================================
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'notificaciones',
    'pedidos',
    'inventario',
    'cuentas',
    'movimientos_caja',
    'catalogo',
    'clientes',
    'proveedores'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;

-- ============================================================================
-- 11. STORAGE BUCKET PARA FOTOS DE PRODUCTOS Y AVATAR (wanter-media)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('wanter-media', 'wanter-media', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "wanter_media_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'wanter-media');

CREATE POLICY "wanter_media_auth_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'wanter-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

CREATE POLICY "wanter_media_auth_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'wanter-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'wanter-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

CREATE POLICY "wanter_media_auth_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'wanter-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );
