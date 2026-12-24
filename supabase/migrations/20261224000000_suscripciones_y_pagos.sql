-- ============================================================================
-- Wanter: Suscripciones y Pasarela de Pago (Binance Pay, OKX Pay y Stripe Visa)
-- ============================================================================

-- 1. Columnas informativas en perfiles (fuente autoritativa: public.suscripciones)
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS plan_id text NOT NULL DEFAULT 'basico',
  ADD COLUMN IF NOT EXISTS plan_expires_at timestamptz NULL;

ALTER TABLE public.perfiles DROP CONSTRAINT IF EXISTS perfiles_plan_id_check;
ALTER TABLE public.perfiles
  ADD CONSTRAINT perfiles_plan_id_check
  CHECK (plan_id IN ('basico', 'medio', 'personalizado'));

-- 2. Tabla de estado actual de suscripción por usuario (escritura exclusiva de service_role)
CREATE TABLE IF NOT EXISTS public.suscripciones (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id text NOT NULL DEFAULT 'basico' CHECK (plan_id IN ('basico', 'medio', 'personalizado')),
  ciclo text NOT NULL DEFAULT 'mensual' CHECK (ciclo IN ('mensual', 'anual')),
  estado text NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'pendiente', 'vencida', 'cancelada')),
  proveedor_actual text NOT NULL DEFAULT 'system' CHECK (proveedor_actual IN ('system', 'binance_pay', 'okx_pay', 'stripe')),
  inicia_at timestamptz NOT NULL DEFAULT now(),
  vence_at timestamptz NULL,
  renovacion_automatica boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_suscripciones_estado_vence
  ON public.suscripciones (estado, vence_at);

ALTER TABLE public.suscripciones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "suscripciones_select_own" ON public.suscripciones;
CREATE POLICY "suscripciones_select_own" ON public.suscripciones
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.suscripciones FROM anon, authenticated;
GRANT SELECT ON TABLE public.suscripciones TO authenticated;

-- 3. Libro mayor de órdenes y pagos de suscripción (escritura exclusiva del backend)
CREATE TABLE IF NOT EXISTS public.pagos_suscripcion (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id text NOT NULL CHECK (plan_id IN ('medio', 'personalizado')),
  ciclo text NOT NULL CHECK (ciclo IN ('mensual', 'anual')),
  proveedor text NOT NULL CHECK (proveedor IN ('binance_pay', 'okx_pay', 'stripe')),
  monto_usd numeric(10, 2) NOT NULL CHECK (monto_usd > 0),
  moneda text NOT NULL CHECK (moneda IN ('USD', 'USDT', 'USDC')),
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'pagado', 'expirado', 'fallido', 'cancelado', 'reembolsado')),
  referencia_externa text NOT NULL UNIQUE,
  checkout_url text NOT NULL DEFAULT '',
  qr_url text NOT NULL DEFAULT '',
  webhook_event_id text NULL UNIQUE,
  payload_resumen jsonb NOT NULL DEFAULT '{}'::jsonb,
  pagado_at timestamptz NULL,
  expira_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pagos_suscripcion_user_created
  ON public.pagos_suscripcion (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pagos_suscripcion_estado
  ON public.pagos_suscripcion (estado, created_at DESC);

ALTER TABLE public.pagos_suscripcion ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pagos_suscripcion_select_own" ON public.pagos_suscripcion;
CREATE POLICY "pagos_suscripcion_select_own" ON public.pagos_suscripcion
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.pagos_suscripcion FROM anon, authenticated;
GRANT SELECT ON TABLE public.pagos_suscripcion TO authenticated;

-- 4. Activación atómica e idempotente (solo llamada por Edge Functions vía service_role)
CREATE OR REPLACE FUNCTION private.activar_pago_suscripcion(
  p_referencia_externa text,
  p_webhook_event_id text DEFAULT NULL,
  p_payload_resumen jsonb DEFAULT '{}'::jsonb
)
RETURNS TABLE (
  pago_id uuid,
  user_id uuid,
  plan_id text,
  ciclo text,
  estado text,
  vence_at timestamptz,
  already_processed boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_pago public.pagos_suscripcion%ROWTYPE;
  v_prev_vence timestamptz;
  v_new_vence timestamptz;
BEGIN
  SELECT *
  INTO v_pago
  FROM public.pagos_suscripcion
  WHERE referencia_externa = p_referencia_externa
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAGO_NO_ENCONTRADO';
  END IF;

  IF v_pago.estado = 'pagado' THEN
    SELECT s.vence_at INTO v_prev_vence
    FROM public.suscripciones s
    WHERE s.user_id = v_pago.user_id;

    RETURN QUERY SELECT
      v_pago.id,
      v_pago.user_id,
      v_pago.plan_id,
      v_pago.ciclo,
      v_pago.estado,
      v_prev_vence,
      true;
    RETURN;
  END IF;

  UPDATE public.pagos_suscripcion
  SET
    estado = 'pagado',
    pagado_at = now(),
    webhook_event_id = COALESCE(NULLIF(p_webhook_event_id, ''), webhook_event_id),
    payload_resumen = COALESCE(payload_resumen, '{}'::jsonb) || COALESCE(p_payload_resumen, '{}'::jsonb),
    updated_at = now()
  WHERE id = v_pago.id;

  SELECT s.vence_at INTO v_prev_vence
  FROM public.suscripciones s
  WHERE s.user_id = v_pago.user_id;

  v_new_vence := GREATEST(COALESCE(v_prev_vence, now()), now()) +
    CASE WHEN v_pago.ciclo = 'anual' THEN interval '365 days' ELSE interval '30 days' END;

  INSERT INTO public.suscripciones (
    user_id,
    plan_id,
    ciclo,
    estado,
    proveedor_actual,
    inicia_at,
    vence_at,
    renovacion_automatica,
    metadata,
    updated_at
  ) VALUES (
    v_pago.user_id,
    v_pago.plan_id,
    v_pago.ciclo,
    'activa',
    v_pago.proveedor,
    now(),
    v_new_vence,
    false,
    jsonb_build_object('ultimo_pago_id', v_pago.id, 'referencia', v_pago.referencia_externa),
    now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    plan_id = EXCLUDED.plan_id,
    ciclo = EXCLUDED.ciclo,
    estado = 'activa',
    proveedor_actual = EXCLUDED.proveedor_actual,
    vence_at = v_new_vence,
    metadata = EXCLUDED.metadata,
    updated_at = now();

  UPDATE public.perfiles
  SET
    plan_id = v_pago.plan_id,
    plan_expires_at = v_new_vence,
    updated_at = now()
  WHERE id = v_pago.user_id;

  RETURN QUERY SELECT
    v_pago.id,
    v_pago.user_id,
    v_pago.plan_id,
    v_pago.ciclo,
    'pagado'::text,
    v_new_vence,
    false;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.billing_activar_pago(
  p_referencia_externa text,
  p_webhook_event_id text DEFAULT NULL,
  p_payload_resumen jsonb DEFAULT '{}'::jsonb
)
RETURNS TABLE (
  pago_id uuid,
  user_id uuid,
  plan_id text,
  ciclo text,
  estado text,
  vence_at timestamptz,
  already_processed boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_jwt_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF COALESCE(v_jwt_role, '') <> 'service_role' AND current_user NOT IN ('postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'FORBIDDEN_BILLING_RPC' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT * FROM private.activar_pago_suscripcion(p_referencia_externa, p_webhook_event_id, p_payload_resumen);
END;
$fn$;

REVOKE ALL ON FUNCTION public.billing_activar_pago(text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.billing_activar_pago(text, text, jsonb) TO service_role;
