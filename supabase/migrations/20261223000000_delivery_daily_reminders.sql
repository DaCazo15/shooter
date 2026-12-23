CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE INDEX IF NOT EXISTS idx_pedidos_entrega_pendiente
  ON public.pedidos (fecha_entrega, user_id)
  WHERE estado_taller <> 'entregado' AND fecha_entrega IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tareas_agenda_recordatorio_pendiente
  ON public.tareas_agenda (recordatorio_at, user_id)
  WHERE notificado = false AND recordatorio_at IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_notificaciones_entrega_diaria_unica
  ON public.notificaciones (
    user_id,
    tipo,
    ((metadata->>'pedido_id')),
    ((metadata->>'fecha_entrega'))
  )
  WHERE tipo = 'entrega_hoy' AND (metadata ? 'pedido_id') AND (metadata ? 'fecha_entrega');

CREATE UNIQUE INDEX IF NOT EXISTS idx_notificaciones_agenda_unica
  ON public.notificaciones (
    user_id,
    tipo,
    ((metadata->>'tarea_id')),
    ((metadata->>'recordatorio_at'))
  )
  WHERE tipo = 'recordatorio_agenda' AND (metadata ? 'tarea_id') AND (metadata ? 'recordatorio_at');

CREATE OR REPLACE FUNCTION private.despachar_recordatorios_hoy(
  p_user_id uuid DEFAULT NULL,
  p_fecha_local date DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_fecha date := COALESCE(p_fecha_local, (now() AT TIME ZONE 'America/Caracas')::date);
  v_ped_count integer := 0;
  v_tar_count integer := 0;
BEGIN
  WITH inserted_pedidos AS (
    INSERT INTO public.notificaciones (user_id, tipo, titulo, mensaje, enlace, metadata)
    SELECT
      p.user_id,
      'entrega_hoy',
      'Entrega hoy: ' || COALESCE(NULLIF(btrim(p.cliente_nombre), ''), 'Cliente'),
      COALESCE(NULLIF(btrim(p.descripcion), ''), 'Tienes un pedido pendiente por entregar hoy.'),
      '/dashboard/pedidos',
      jsonb_build_object(
        'pedido_id', p.id::text,
        'fecha_entrega', to_char(p.fecha_entrega, 'YYYY-MM-DD')
      )
    FROM public.pedidos p
    WHERE (p_user_id IS NULL OR p.user_id = p_user_id)
      AND p.estado_taller <> 'entregado'
      AND p.fecha_entrega = v_fecha
    ON CONFLICT DO NOTHING
    RETURNING 1
  )
  SELECT count(*)::integer INTO v_ped_count FROM inserted_pedidos;

  WITH tareas_vencidas AS (
    UPDATE public.tareas_agenda t
    SET notificado = true,
        updated_at = now()
    WHERE (p_user_id IS NULL OR t.user_id = p_user_id)
      AND t.notificado = false
      AND t.recordatorio_at IS NOT NULL
      AND t.recordatorio_at <= now()
      AND t.estado NOT IN ('completada', 'cancelada')
    RETURNING t.id, t.user_id, t.titulo, t.descripcion, t.fecha, t.hora, t.recordatorio_at
  ),
  inserted_tareas AS (
    INSERT INTO public.notificaciones (user_id, tipo, titulo, mensaje, enlace, metadata)
    SELECT
      tv.user_id,
      'recordatorio_agenda',
      'Recordatorio: ' || COALESCE(NULLIF(btrim(tv.titulo), ''), 'Tarea pendiente'),
      COALESCE(
        NULLIF(btrim(tv.descripcion), ''),
        'Programado para ' || COALESCE(to_char(tv.fecha, 'YYYY-MM-DD'), to_char(v_fecha, 'YYYY-MM-DD')) ||
          CASE WHEN NULLIF(btrim(tv.hora), '') IS NOT NULL THEN ' · ' || btrim(tv.hora) ELSE '' END
      ),
      '/dashboard/agenda',
      jsonb_build_object(
        'tarea_id', tv.id::text,
        'recordatorio_at', to_char(tv.recordatorio_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
      )
    FROM tareas_vencidas tv
    ON CONFLICT DO NOTHING
    RETURNING 1
  )
  SELECT count(*)::integer INTO v_tar_count FROM inserted_tareas;

  RETURN COALESCE(v_ped_count, 0) + COALESCE(v_tar_count, 0);
END;
$$;

REVOKE ALL ON FUNCTION private.despachar_recordatorios_hoy(uuid, date) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.verificar_recordatorios_hoy(
  p_fecha_local date DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN
    RETURN 0;
  END IF;
  RETURN private.despachar_recordatorios_hoy(
    v_uid,
    COALESCE(p_fecha_local, (now() AT TIME ZONE 'America/Caracas')::date)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.verificar_recordatorios_hoy(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verificar_recordatorios_hoy(date) TO authenticated;

DO $$
BEGIN
  PERFORM cron.unschedule(jobid)
  FROM cron.job
  WHERE jobname = 'wanter_recordatorios_diarios';

  PERFORM cron.schedule(
    'wanter_recordatorios_diarios',
    '*/15 * * * *',
    $job$SELECT private.despachar_recordatorios_hoy(NULL, NULL);$job$
  );
END $$;
