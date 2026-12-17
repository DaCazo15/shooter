-- ============================================================================
-- Wanter: Despacho automático de Push FCM al insertar en public.notificaciones
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION private.dispatch_push_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, vault
AS $$
DECLARE
  webhook_secret text;
BEGIN
  SELECT decrypted_secret
  INTO webhook_secret
  FROM vault.decrypted_secrets
  WHERE name = 'push_webhook_secret'
  LIMIT 1;

  IF webhook_secret IS NULL OR webhook_secret = '' THEN
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://onrpcqrnxtflbbsfxkne.supabase.co/functions/v1/send-push-notification',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', webhook_secret
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', 'notificaciones',
      'record', to_jsonb(NEW)
    )
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- No bloquear inserciones de negocio si falla la cola HTTP asíncrona
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_notificacion_push ON public.notificaciones;
CREATE TRIGGER on_notificacion_push
  AFTER INSERT ON public.notificaciones
  FOR EACH ROW EXECUTE FUNCTION private.dispatch_push_notification();
