-- Agregar tipo/número de documento (V, J, E) y rubro del negocio en perfiles
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS document_type text NOT NULL DEFAULT 'V',
  ADD COLUMN IF NOT EXISTS document_number text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS business_niche text NOT NULL DEFAULT '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'perfiles_document_type_check'
  ) THEN
    ALTER TABLE public.perfiles
      ADD CONSTRAINT perfiles_document_type_check
      CHECK (document_type IN ('V', 'J', 'E'));
  END IF;
END $$;
