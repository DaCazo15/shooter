-- ============================================================================
-- Wanter: Comprobantes de pago, datos de cobro y verificación en dos etapas
-- ============================================================================

-- 1. Ampliar proveedores, monedas y estados en pagos_suscripcion y suscripciones
ALTER TABLE public.suscripciones DROP CONSTRAINT IF EXISTS suscripciones_proveedor_actual_check;
ALTER TABLE public.suscripciones
  ADD CONSTRAINT suscripciones_proveedor_actual_check
  CHECK (proveedor_actual IN ('system', 'binance_pay', 'okx_pay', 'stripe', 'pago_movil', 'transferencia'));

ALTER TABLE public.pagos_suscripcion DROP CONSTRAINT IF EXISTS pagos_suscripcion_proveedor_check;
ALTER TABLE public.pagos_suscripcion
  ADD CONSTRAINT pagos_suscripcion_proveedor_check
  CHECK (proveedor IN ('binance_pay', 'okx_pay', 'stripe', 'pago_movil', 'transferencia'));

ALTER TABLE public.pagos_suscripcion DROP CONSTRAINT IF EXISTS pagos_suscripcion_moneda_check;
ALTER TABLE public.pagos_suscripcion
  ADD CONSTRAINT pagos_suscripcion_moneda_check
  CHECK (moneda IN ('USD', 'USDT', 'USDC', 'VES'));

ALTER TABLE public.pagos_suscripcion DROP CONSTRAINT IF EXISTS pagos_suscripcion_estado_check;
ALTER TABLE public.pagos_suscripcion
  ADD CONSTRAINT pagos_suscripcion_estado_check
  CHECK (estado IN ('pendiente', 'en_verificacion', 'pagado', 'rechazado', 'expirado', 'fallido', 'cancelado', 'reembolsado'));

ALTER TABLE public.pagos_suscripcion
  ADD COLUMN IF NOT EXISTS numero_referencia text NULL,
  ADD COLUMN IF NOT EXISTS comprobante_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS datos_verificados_auto boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verificacion_detalle jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS idx_pagos_suscripcion_ref_unica_activa
  ON public.pagos_suscripcion (proveedor, lower(btrim(numero_referencia)))
  WHERE numero_referencia IS NOT NULL
    AND btrim(numero_referencia) <> ''
    AND estado IN ('en_verificacion', 'pagado');

-- 2. Tabla de cuentas receptoras configurables desde Supabase / futuro Admin Panel
CREATE TABLE IF NOT EXISTS public.config_cobro_plataforma (
  proveedor text PRIMARY KEY CHECK (proveedor IN ('pago_movil', 'transferencia', 'binance_pay', 'okx_pay')),
  activo boolean NOT NULL DEFAULT true,
  titulo text NOT NULL,
  titular text NOT NULL DEFAULT '',
  cedula_rif text NOT NULL DEFAULT '',
  telefono text NOT NULL DEFAULT '',
  banco text NOT NULL DEFAULT '',
  numero_cuenta text NOT NULL DEFAULT '',
  identificador_crypto text NOT NULL DEFAULT '',
  red_crypto text NOT NULL DEFAULT '',
  instrucciones text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.config_cobro_plataforma ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "config_cobro_select_auth" ON public.config_cobro_plataforma;
CREATE POLICY "config_cobro_select_auth" ON public.config_cobro_plataforma
  FOR SELECT TO authenticated
  USING (activo = true);

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.config_cobro_plataforma FROM anon, authenticated;
GRANT SELECT ON TABLE public.config_cobro_plataforma TO authenticated;

-- 3. Bucket privado para capturas/comprobantes (solo propietario o service_role)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wanter-comprobantes',
  'wanter-comprobantes',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "comprobantes_select_own" ON storage.objects;
CREATE POLICY "comprobantes_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'wanter-comprobantes'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "comprobantes_insert_own" ON storage.objects;
CREATE POLICY "comprobantes_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'wanter-comprobantes'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );
