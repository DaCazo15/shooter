-- ============================================================================
-- Wanter: Módulo Agenda (To-Do + Calendario + Recordatorios) y Taller (Editor)
-- ============================================================================

-- 1. TABLA AGENDA / TO-DO / CALENDARIO
CREATE TABLE IF NOT EXISTS public.tareas_agenda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  descripcion text NOT NULL DEFAULT '',
  fecha date,
  hora text NOT NULL DEFAULT '',
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'en_curso', 'completada')),
  prioridad text NOT NULL DEFAULT 'media' CHECK (prioridad IN ('baja', 'media', 'alta')),
  etiqueta text NOT NULL DEFAULT 'general',
  recordatorio_minutos integer,
  recordatorio_at timestamptz,
  notificado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tareas_agenda_user_fecha
  ON public.tareas_agenda (user_id, fecha);

CREATE INDEX IF NOT EXISTS idx_tareas_agenda_user_estado
  ON public.tareas_agenda (user_id, estado, created_at DESC);

ALTER TABLE public.tareas_agenda ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tareas_agenda_select_own" ON public.tareas_agenda;
CREATE POLICY "tareas_agenda_select_own" ON public.tareas_agenda
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "tareas_agenda_insert_own" ON public.tareas_agenda;
CREATE POLICY "tareas_agenda_insert_own" ON public.tareas_agenda
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "tareas_agenda_update_own" ON public.tareas_agenda;
CREATE POLICY "tareas_agenda_update_own" ON public.tareas_agenda
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "tareas_agenda_delete_own" ON public.tareas_agenda;
CREATE POLICY "tareas_agenda_delete_own" ON public.tareas_agenda
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tareas_agenda TO authenticated;

-- 2. TABLA TALLER (DISEÑOS DE TARJETAS TIPO CANVA)
CREATE TABLE IF NOT EXISTS public.disenos_taller (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  formato text NOT NULL DEFAULT 'post' CHECK (formato IN ('post', 'story', 'tarjeta', 'etiqueta')),
  fondo_color text NOT NULL DEFAULT '#F9F9F6',
  fondo_gradiente text NOT NULL DEFAULT '',
  elementos jsonb NOT NULL DEFAULT '[]'::jsonb,
  miniatura_url text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_disenos_taller_user_updated
  ON public.disenos_taller (user_id, updated_at DESC);

ALTER TABLE public.disenos_taller ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "disenos_taller_select_own" ON public.disenos_taller;
CREATE POLICY "disenos_taller_select_own" ON public.disenos_taller
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "disenos_taller_insert_own" ON public.disenos_taller;
CREATE POLICY "disenos_taller_insert_own" ON public.disenos_taller
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "disenos_taller_update_own" ON public.disenos_taller;
CREATE POLICY "disenos_taller_update_own" ON public.disenos_taller
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "disenos_taller_delete_own" ON public.disenos_taller;
CREATE POLICY "disenos_taller_delete_own" ON public.disenos_taller
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.disenos_taller TO authenticated;

-- 3. TRIGGERS UPDATED_AT EN ESQUEMA PRIVADO
CREATE OR REPLACE FUNCTION private.set_row_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tareas_agenda_updated_at ON public.tareas_agenda;
CREATE TRIGGER trg_tareas_agenda_updated_at
  BEFORE UPDATE ON public.tareas_agenda
  FOR EACH ROW EXECUTE FUNCTION private.set_row_updated_at();

DROP TRIGGER IF EXISTS trg_disenos_taller_updated_at ON public.disenos_taller;
CREATE TRIGGER trg_disenos_taller_updated_at
  BEFORE UPDATE ON public.disenos_taller
  FOR EACH ROW EXECUTE FUNCTION private.set_row_updated_at();

-- 4. PUBLICACIÓN REALTIME
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['tareas_agenda', 'disenos_taller']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
