-- Guardar historial JSON del chat de cálculo vinculado a un producto del catálogo
ALTER TABLE public.catalogo
  ADD COLUMN IF NOT EXISTS calculo_chat jsonb;
