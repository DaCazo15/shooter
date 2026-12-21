-- Hardening de seguridad: límites de Storage, validaciones CHECK en servidor, revocación trigger público y auditoría

UPDATE storage.buckets
SET
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'wanter-media';

REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
DROP FUNCTION IF EXISTS public.obtener_catalogo_publico(uuid);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalogo_valores_validos_check') THEN
    ALTER TABLE public.catalogo
      ADD CONSTRAINT catalogo_valores_validos_check
      CHECK (precio >= 0 AND costo >= 0 AND stock >= 0 AND char_length(btrim(titulo)) BETWEEN 1 AND 180);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventario_valores_validos_check') THEN
    ALTER TABLE public.inventario
      ADD CONSTRAINT inventario_valores_validos_check
      CHECK (cantidad >= 0 AND costo_unitario >= 0 AND stock_minimo >= 0 AND char_length(btrim(nombre)) BETWEEN 1 AND 160);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pedidos_valores_validos_check') THEN
    ALTER TABLE public.pedidos
      ADD CONSTRAINT pedidos_valores_validos_check
      CHECK (
        total >= 0
        AND estado_taller IN ('pendiente', 'en_proceso', 'listo', 'entregado')
        AND char_length(cliente_nombre) <= 150
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'movimientos_caja_valores_validos_check') THEN
    ALTER TABLE public.movimientos_caja
      ADD CONSTRAINT movimientos_caja_valores_validos_check
      CHECK (monto > 0 AND tipo IN ('ingreso', 'egreso') AND char_length(concepto) <= 240);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cxp_valores_validos_check') THEN
    ALTER TABLE public.cuentas_por_pagar
      ADD CONSTRAINT cxp_valores_validos_check
      CHECK (monto_total >= 0 AND monto_pagado >= 0 AND monto_pagado <= monto_total AND estado IN ('pendiente', 'parcial', 'pagada'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clientes_valores_validos_check') THEN
    ALTER TABLE public.clientes
      ADD CONSTRAINT clientes_valores_validos_check
      CHECK (cantidad_pedidos >= 0 AND char_length(btrim(nombre)) BETWEEN 1 AND 140 AND char_length(correo) <= 180);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tareas_agenda_valores_validos_check') THEN
    ALTER TABLE public.tareas_agenda
      ADD CONSTRAINT tareas_agenda_valores_validos_check
      CHECK (
        estado IN ('pendiente', 'en_curso', 'completada', 'cancelada')
        AND prioridad IN ('baja', 'media', 'alta')
        AND char_length(btrim(titulo)) BETWEEN 1 AND 160
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'perfiles_valores_validos_check') THEN
    ALTER TABLE public.perfiles
      ADD CONSTRAINT perfiles_valores_validos_check
      CHECK (
        document_type IN ('V', 'J', 'E')
        AND char_length(business_name) <= 120
        AND char_length(phone) <= 30
      );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.security_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (char_length(event_type) BETWEEN 2 AND 80),
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_audit_logs_user_created
  ON public.security_audit_logs (user_id, created_at DESC);

ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "security_audit_logs_select_own" ON public.security_audit_logs;
CREATE POLICY "security_audit_logs_select_own" ON public.security_audit_logs
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE ON TABLE public.security_audit_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.security_audit_logs TO authenticated;

CREATE OR REPLACE FUNCTION public.registrar_evento_seguridad(
  p_event_type text,
  p_severity text DEFAULT 'info',
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_allowed_events text[] := ARRAY[
    'login_failed',
    'login_success',
    'password_reset_requested',
    'password_updated',
    'upload_rejected',
    'subdomain_changed'
  ];
  v_sev text;
BEGIN
  IF p_event_type IS NULL OR NOT (p_event_type = ANY(v_allowed_events)) THEN
    RETURN;
  END IF;

  v_sev := CASE WHEN p_severity IN ('info', 'warning', 'critical') THEN p_severity ELSE 'info' END;

  INSERT INTO public.security_audit_logs (user_id, event_type, severity, metadata)
  VALUES (
    (select auth.uid()),
    p_event_type,
    v_sev,
    coalesce(p_metadata, '{}'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_evento_seguridad(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_evento_seguridad(text, text, jsonb) TO anon, authenticated;

CREATE OR REPLACE FUNCTION private.auditar_cambios_criticos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_TABLE_NAME = 'sitios_cmd' AND TG_OP = 'UPDATE' AND OLD.subdominio IS DISTINCT FROM NEW.subdominio THEN
    INSERT INTO public.security_audit_logs (user_id, event_type, severity, metadata)
    VALUES (NEW.user_id, 'subdomain_changed', 'info', jsonb_build_object('old', OLD.subdominio, 'new', NEW.subdominio));
  ELSIF TG_TABLE_NAME = 'pedidos' AND TG_OP = 'DELETE' THEN
    INSERT INTO public.security_audit_logs (user_id, event_type, severity, metadata)
    VALUES (OLD.user_id, 'pedido_deleted', 'warning', jsonb_build_object('pedido_id', OLD.id, 'total', OLD.total));
  ELSIF TG_TABLE_NAME = 'movimientos_caja' AND TG_OP = 'DELETE' THEN
    INSERT INTO public.security_audit_logs (user_id, event_type, severity, metadata)
    VALUES (OLD.user_id, 'movimiento_deleted', 'warning', jsonb_build_object('movimiento_id', OLD.id, 'monto', OLD.monto));
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS on_sitios_cmd_audit ON public.sitios_cmd;
CREATE TRIGGER on_sitios_cmd_audit
  AFTER UPDATE ON public.sitios_cmd
  FOR EACH ROW EXECUTE FUNCTION private.auditar_cambios_criticos();

DROP TRIGGER IF EXISTS on_pedidos_delete_audit ON public.pedidos;
CREATE TRIGGER on_pedidos_delete_audit
  AFTER DELETE ON public.pedidos
  FOR EACH ROW EXECUTE FUNCTION private.auditar_cambios_criticos();

DROP TRIGGER IF EXISTS on_movimientos_delete_audit ON public.movimientos_caja;
CREATE TRIGGER on_movimientos_delete_audit
  AFTER DELETE ON public.movimientos_caja
  FOR EACH ROW EXECUTE FUNCTION private.auditar_cambios_criticos();
