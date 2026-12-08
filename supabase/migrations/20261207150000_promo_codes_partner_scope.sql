BEGIN;

-- DealForge: isolamento de cupons e vínculos por papel/proprietário.
-- Pré-requisito: 20261207120000_admin_game_catalog.sql,
-- que cria public.is_current_user_admin().
-- Esta migration substitui policies permissivas antigas conhecidas no schema
-- atual; não apaga nem altera registros de cupons ou seus vínculos.

CREATE OR REPLACE FUNCTION public.is_current_user_partner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS profile
    WHERE profile.id = auth.uid()
      AND profile.role = 'partner'
  );
$function$;

REVOKE ALL ON FUNCTION public.is_current_user_partner()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_current_user_partner()
  TO authenticated;

ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_code_platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_code_stores ENABLE ROW LEVEL SECURITY;

-- Remove as policies anteriores de promo_codes, inclusive as duas policies
-- Allow * amplas e as policies criadas pela versão preliminar desta migration.
DROP POLICY IF EXISTS "Public can read available promo codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Partners and admins can read manageable promo codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Partners and admins can manage promo codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Allow read promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Allow insert promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_admins_read_promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_authenticated_read_active_promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_anon_read_active_promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_anon_only_active_promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_partners_read_own_promo_codes_permissive" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_partners_read_own_promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_partners_insert_own_promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_promo_codes_public_read" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_promo_codes_admin_read" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_promo_codes_partner_read_own" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_promo_codes_partner_scope" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_promo_codes_insert_admin_or_partner" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_promo_codes_update_admin_or_partner" ON public.promo_codes;
DROP POLICY IF EXISTS "dealforge_promo_codes_delete_admin_or_partner" ON public.promo_codes;

-- Público e usuários comuns consultam somente cupons ativos, não expirados
-- e ainda dentro do limite de usos. max_uses NULL representa limite ilimitado;
-- used_count NULL é tratado como zero.
CREATE POLICY "dealforge_promo_codes_public_read"
  ON public.promo_codes
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active IS TRUE
    AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
    AND (max_uses IS NULL OR COALESCE(used_count, 0) < max_uses)
  );

  -- Administradores consultam todos os cupons, inclusive inativos/expirados.
CREATE POLICY "dealforge_promo_codes_admin_read"
  ON public.promo_codes
  FOR SELECT
  TO authenticated
  USING (public.is_current_user_admin());

-- Parceiros consultam todos os próprios cupons, inclusive inativos/expirados.
CREATE POLICY "dealforge_promo_codes_partner_read_own"
  ON public.promo_codes
  FOR SELECT
  TO authenticated
  USING (
    public.is_current_user_partner()
    AND created_by = auth.uid()
  );

-- Policies permissivas são combinadas por OR. Esta policy restritiva garante
-- que uma conta partner não enxergue cupons de outros proprietários, mesmo que
-- outra policy permissiva de SELECT seja adicionada no futuro. Admin não é
-- restringido; usuários que não são partner continuam sujeitos às policies
-- permissivas normais (público válido).
CREATE POLICY "dealforge_promo_codes_partner_scope"
  ON public.promo_codes
  AS RESTRICTIVE
  FOR SELECT
  TO authenticated
  USING (
    public.is_current_user_admin()
    OR NOT public.is_current_user_partner()
    OR created_by = auth.uid()
  );

  -- Apenas administradores e parceiros podem criar cupons. O parceiro só pode
-- atribuir o próprio auth.uid() em created_by.
CREATE POLICY "dealforge_promo_codes_insert_admin_or_partner"
  ON public.promo_codes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_current_user_admin()
    OR (
      public.is_current_user_partner()
      AND created_by = auth.uid()
    )
  );

CREATE POLICY "dealforge_promo_codes_update_admin_or_partner"
  ON public.promo_codes
  FOR UPDATE
  TO authenticated
  USING (
    public.is_current_user_admin()
    OR (
      public.is_current_user_partner()
      AND created_by = auth.uid()
    )
  )
  WITH CHECK (
    public.is_current_user_admin()
    OR (
      public.is_current_user_partner()
      AND created_by = auth.uid()
    )
  );

CREATE POLICY "dealforge_promo_codes_delete_admin_or_partner"
  ON public.promo_codes
  FOR DELETE
  TO authenticated
  USING (
    public.is_current_user_admin()
    OR (
      public.is_current_user_partner()
      AND created_by = auth.uid()
    )
  );
  
-- Remove policies antigas dos vínculos de plataformas.
DROP POLICY IF EXISTS "Public can read available promo platforms" ON public.promo_code_platforms;
DROP POLICY IF EXISTS "Partners and admins can read manageable promo platforms" ON public.promo_code_platforms;
DROP POLICY IF EXISTS "Partners and admins can manage promo platforms" ON public.promo_code_platforms;
DROP POLICY IF EXISTS "dealforge_promo_platforms_public_read" ON public.promo_code_platforms;
DROP POLICY IF EXISTS "dealforge_promo_platforms_admin_partner_read" ON public.promo_code_platforms;
DROP POLICY IF EXISTS "dealforge_promo_platforms_insert_admin_or_partner" ON public.promo_code_platforms;
DROP POLICY IF EXISTS "dealforge_promo_platforms_update_admin_or_partner" ON public.promo_code_platforms;
DROP POLICY IF EXISTS "dealforge_promo_platforms_delete_admin_or_partner" ON public.promo_code_platforms;

-- Remove policies antigas dos vínculos de lojas, incluindo as permissões
-- irrestritas Allow read/insert identificadas no schema atual.
DROP POLICY IF EXISTS "Public can read available promo stores" ON public.promo_code_stores;
DROP POLICY IF EXISTS "Partners and admins can read manageable promo stores" ON public.promo_code_stores;
DROP POLICY IF EXISTS "Partners and admins can manage promo stores" ON public.promo_code_stores;
DROP POLICY IF EXISTS "Allow read promo_code_stores" ON public.promo_code_stores;
DROP POLICY IF EXISTS "Allow insert promo_code_stores" ON public.promo_code_stores;
DROP POLICY IF EXISTS "dealforge_promo_stores_public_read" ON public.promo_code_stores;
DROP POLICY IF EXISTS "dealforge_promo_stores_admin_partner_read" ON public.promo_code_stores;
DROP POLICY IF EXISTS "dealforge_promo_stores_insert_admin_or_partner" ON public.promo_code_stores;
DROP POLICY IF EXISTS "dealforge_promo_stores_update_admin_or_partner" ON public.promo_code_stores;
DROP POLICY IF EXISTS "dealforge_promo_stores_delete_admin_or_partner" ON public.promo_code_stores;

-- PLATAFORMAS: leitura pública somente quando o cupom pai é válido.
CREATE POLICY "dealforge_promo_platforms_public_read"
  ON public.promo_code_platforms
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_platforms.promo_code_id
        AND promo.is_active IS TRUE
        AND (promo.expires_at IS NULL OR promo.expires_at > CURRENT_TIMESTAMP)
        AND (promo.max_uses IS NULL OR COALESCE(promo.used_count, 0) < promo.max_uses)
    )
  );

-- Admins e parceiros também podem ler os vínculos dos cupons que gerenciam,
-- mesmo quando esses cupons estão inativos ou expirados.
CREATE POLICY "dealforge_promo_platforms_admin_partner_read"
  ON public.promo_code_platforms
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_platforms.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  );

CREATE POLICY "dealforge_promo_platforms_insert_admin_or_partner"
  ON public.promo_code_platforms
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_platforms.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  );

CREATE POLICY "dealforge_promo_platforms_update_admin_or_partner"
  ON public.promo_code_platforms
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_platforms.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_platforms.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  );

CREATE POLICY "dealforge_promo_platforms_delete_admin_or_partner"
  ON public.promo_code_platforms
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_platforms.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  );
  
-- LOJAS: mesmas regras de visibilidade e propriedade dos vínculos de plataforma.
CREATE POLICY "dealforge_promo_stores_public_read"
  ON public.promo_code_stores
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_stores.promo_code_id
        AND promo.is_active IS TRUE
        AND (promo.expires_at IS NULL OR promo.expires_at > CURRENT_TIMESTAMP)
        AND (promo.max_uses IS NULL OR COALESCE(promo.used_count, 0) < promo.max_uses)
    )
  );

CREATE POLICY "dealforge_promo_stores_admin_partner_read"
  ON public.promo_code_stores
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_stores.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  );

CREATE POLICY "dealforge_promo_stores_insert_admin_or_partner"
  ON public.promo_code_stores
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_stores.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  );

CREATE POLICY "dealforge_promo_stores_update_admin_or_partner"
  ON public.promo_code_stores
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_stores.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_stores.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  );

CREATE POLICY "dealforge_promo_stores_delete_admin_or_partner"
  ON public.promo_code_stores
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.promo_codes AS promo
      WHERE promo.id = promo_code_stores.promo_code_id
        AND (
          public.is_current_user_admin()
          OR (
            public.is_current_user_partner()
            AND promo.created_by = auth.uid()
          )
        )
    )
  );

COMMIT;