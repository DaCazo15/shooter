-- ============================================================================
-- Wanter: POS Barcode/QR, Contabilidad Fina, Agenda Recurrente/Checklists, Docs
-- ============================================================================

-- 1. CATÁLOGO: Código de barras / SKU para lector POS
ALTER TABLE public.catalogo
  ADD COLUMN IF NOT EXISTS codigo_barras text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_catalogo_user_barcode
  ON public.catalogo (user_id, codigo_barras)
  WHERE codigo_barras <> '';

-- 2. MOVIMIENTOS DE CAJA: Campos contables y fiscales
ALTER TABLE public.movimientos_caja
  ADD COLUMN IF NOT EXISTS categoria_tributaria text NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS iva_porcentaje numeric(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS iva_monto numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subtotal numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS comprobante_nro text NOT NULL DEFAULT '';

-- 3. CUENTAS POR PAGAR A PROVEEDORES (Contabilidad Fina)
CREATE TABLE IF NOT EXISTS public.cuentas_por_pagar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  proveedor_id uuid REFERENCES public.proveedores(id) ON DELETE SET NULL,
  proveedor_nombre text NOT NULL,
  concepto text NOT NULL,
  categoria_tributaria text NOT NULL DEFAULT 'gasto_deducible',
  monto_total numeric(14,2) NOT NULL CHECK (monto_total > 0),
  monto_pagado numeric(14,2) NOT NULL DEFAULT 0 CHECK (monto_pagado >= 0),
  moneda text NOT NULL DEFAULT 'USD',
  fecha_vencimiento date,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'parcial', 'pagada')),
  notas text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cxp_user_estado
  ON public.cuentas_por_pagar (user_id, estado, fecha_vencimiento);

ALTER TABLE public.cuentas_por_pagar ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cxp_select_own" ON public.cuentas_por_pagar;
CREATE POLICY "cxp_select_own" ON public.cuentas_por_pagar
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "cxp_insert_own" ON public.cuentas_por_pagar;
CREATE POLICY "cxp_insert_own" ON public.cuentas_por_pagar
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "cxp_update_own" ON public.cuentas_por_pagar;
CREATE POLICY "cxp_update_own" ON public.cuentas_por_pagar
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "cxp_delete_own" ON public.cuentas_por_pagar;
CREATE POLICY "cxp_delete_own" ON public.cuentas_por_pagar
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cuentas_por_pagar TO authenticated;

DROP TRIGGER IF EXISTS trg_cuentas_por_pagar_updated_at ON public.cuentas_por_pagar;
CREATE TRIGGER trg_cuentas_por_pagar_updated_at
  BEFORE UPDATE ON public.cuentas_por_pagar
  FOR EACH ROW EXECUTE FUNCTION private.set_row_updated_at();

-- 4. AGENDA: Eventos recurrentes (Google Calendar) y checklists múltiples (Trello)
ALTER TABLE public.tareas_agenda
  ADD COLUMN IF NOT EXISTS recurrencia text NOT NULL DEFAULT 'ninguna'
    CHECK (recurrencia IN ('ninguna', 'diaria', 'semanal', 'mensual')),
  ADD COLUMN IF NOT EXISTS recurrencia_fin date,
  ADD COLUMN IF NOT EXISTS checklists jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 5. DOCUMENTOS / NOTAS POR BLOQUES CON RELACIONES (Notion)
CREATE TABLE IF NOT EXISTS public.documentos_notas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  tipo text NOT NULL DEFAULT 'nota' CHECK (tipo IN ('nota', 'sop', 'recetario', 'acuerdo')),
  icono text NOT NULL DEFAULT 'bi-journal-text',
  bloques jsonb NOT NULL DEFAULT '[]'::jsonb,
  pedido_id uuid REFERENCES public.pedidos(id) ON DELETE SET NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  favorito boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documentos_notas_user_updated
  ON public.documentos_notas (user_id, updated_at DESC);

ALTER TABLE public.documentos_notas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "docs_select_own" ON public.documentos_notas;
CREATE POLICY "docs_select_own" ON public.documentos_notas
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "docs_insert_own" ON public.documentos_notas;
CREATE POLICY "docs_insert_own" ON public.documentos_notas
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "docs_update_own" ON public.documentos_notas;
CREATE POLICY "docs_update_own" ON public.documentos_notas
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "docs_delete_own" ON public.documentos_notas;
CREATE POLICY "docs_delete_own" ON public.documentos_notas
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.documentos_notas TO authenticated;

DROP TRIGGER IF EXISTS trg_documentos_notas_updated_at ON public.documentos_notas;
CREATE TRIGGER trg_documentos_notas_updated_at
  BEFORE UPDATE ON public.documentos_notas
  FOR EACH ROW EXECUTE FUNCTION private.set_row_updated_at();

-- 6. REALTIME PUBLICATION
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['cuentas_por_pagar', 'documentos_notas']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
