BEGIN;

-- DealForge: identifica a plataforma escolhida em cada item do carrinho.
-- A coluna é anulável para preservar os itens já existentes. A ausência de
-- plataforma significa "não informada", nunca uma plataforma presumida.
-- Execute manualmente após revisar o esquema real. Requer public.platforms.

ALTER TABLE public.cart
  ADD COLUMN IF NOT EXISTS platform_id BIGINT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'cart_platform_id_fkey'
      AND conrelid = 'public.cart'::regclass
  ) THEN
    ALTER TABLE public.cart
      ADD CONSTRAINT cart_platform_id_fkey
      FOREIGN KEY (platform_id)
      REFERENCES public.platforms(id)
      ON DELETE SET NULL;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS cart_user_game_platform_idx
  ON public.cart (user_id, game_id, platform_id);

COMMIT;
