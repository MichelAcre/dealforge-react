BEGIN;

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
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
      AND profile.role = 'admin'
  );
$function$;

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;

-- Impede slug duplicado sem remover/alterar registros. Se já houver colisões,
-- a migration falha e exige resolução manual antes de criar o índice.
DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.stores
    GROUP BY slug
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Há slugs duplicados em stores. Resolva-os manualmente antes de aplicar esta migration.';
  END IF;

  CREATE UNIQUE INDEX IF NOT EXISTS stores_slug_unique_admin_idx
    ON public.stores (slug);
END;
$migration$;

-- O navegador não grava stores diretamente. Escrita apenas pelas RPCs abaixo,
-- que validam o usuário e a role no banco.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.stores FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_stores()
RETURNS TABLE (
  id bigint,
  name text,
  slug text,
  logo_url text,
  website_url text,
  created_at timestamp without time zone,
  updated_at timestamp without time zone,
  total_offers bigint,
  active_offers bigint,
  distinct_games bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores.' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    store.id,
    store.name::text,
    store.slug::text,
    store.logo_url::text,
    store.website_url::text,
    store.created_at,
    store.updated_at,
    count(offer.id) AS total_offers,
    count(offer.id) FILTER (WHERE offer.is_active IS TRUE) AS active_offers,
    count(DISTINCT offer.game_id) AS distinct_games
  FROM public.stores AS store
  LEFT JOIN public.offers AS offer ON offer.store_id = store.id
  GROUP BY store.id
  ORDER BY lower(store.name), store.id;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_list_stores() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_stores() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_store_stats(p_store_id bigint)
RETURNS TABLE (
  total_offers bigint,
  active_offers bigint,
  distinct_games bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores.' USING ERRCODE = '42501';
  END IF;
  IF p_store_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.stores AS store WHERE store.id = p_store_id
  ) THEN
    RAISE EXCEPTION 'Loja não encontrada.' USING ERRCODE = 'P0002';
  END IF;

  RETURN QUERY
  SELECT
    count(offer.id),
    count(offer.id) FILTER (WHERE offer.is_active IS TRUE),
    count(DISTINCT offer.game_id)
  FROM public.offers AS offer
  WHERE offer.store_id = p_store_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_store_stats(bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_store_stats(bigint) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_save_store(
  p_store_id bigint,
  p_name text,
  p_slug text,
  p_logo_url text,
  p_website_url text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_name text := NULLIF(btrim(p_name), '');
  v_slug text := NULLIF(btrim(p_slug), '');
  v_logo_url text := NULLIF(btrim(p_logo_url), '');
  v_website_url text := NULLIF(btrim(p_website_url), '');
  v_store_id bigint;
  v_created_at timestamp without time zone;
  v_updated_at timestamp without time zone;
  v_identity text;
  v_sequence text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores.' USING ERRCODE = '42501';
  END IF;

  IF v_name IS NULL OR length(v_name) > 255
     OR v_slug IS NULL OR length(v_slug) > 255
     OR v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     OR v_logo_url IS NULL OR lower(v_logo_url) !~ '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
     OR v_website_url IS NULL OR lower(v_website_url) !~ '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$' THEN
    RAISE EXCEPTION 'Nome, slug ou URLs da loja inválidos.' USING ERRCODE = '22023';
  END IF;

  IF p_store_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.stores AS store WHERE store.id = p_store_id
  ) THEN
    RAISE EXCEPTION 'Loja não encontrada.' USING ERRCODE = 'P0002';
  END IF;

  -- Serializa gravações administrativas; o índice único também protege o schema.
  PERFORM pg_advisory_xact_lock(hashtext('dealforge:stores:slug')::bigint);
  IF EXISTS (
    SELECT 1
    FROM public.stores AS store
    WHERE store.slug = v_slug
      AND (p_store_id IS NULL OR store.id <> p_store_id)
  ) THEN
    RAISE EXCEPTION 'Este slug já está sendo usado por outra loja.' USING ERRCODE = '23505';
  END IF;

  IF p_store_id IS NOT NULL THEN
    UPDATE public.stores
    SET name = v_name,
        slug = v_slug,
        logo_url = v_logo_url,
        website_url = v_website_url,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_store_id
    RETURNING id, created_at, updated_at
    INTO v_store_id, v_created_at, v_updated_at;
  ELSE
    SELECT attribute.attidentity::text
    INTO v_identity
    FROM pg_catalog.pg_attribute AS attribute
    WHERE attribute.attrelid = 'public.stores'::regclass
      AND attribute.attname = 'id'
      AND NOT attribute.attisdropped;

    IF COALESCE(v_identity, '') <> '' THEN
      INSERT INTO public.stores (name, slug, logo_url, website_url)
      VALUES (v_name, v_slug, v_logo_url, v_website_url)
      RETURNING id, created_at, updated_at
      INTO v_store_id, v_created_at, v_updated_at;
    ELSE
      v_sequence := pg_get_serial_sequence('public.stores', 'id');
      IF v_sequence IS NOT NULL THEN
        v_store_id := nextval(v_sequence::regclass);
      ELSE
        LOCK TABLE public.stores IN SHARE ROW EXCLUSIVE MODE;
        SELECT COALESCE(max(store.id), 0) + 1
        INTO v_store_id
        FROM public.stores AS store;
      END IF;

      INSERT INTO public.stores (id, name, slug, logo_url, website_url)
      VALUES (v_store_id, v_name, v_slug, v_logo_url, v_website_url)
      RETURNING created_at, updated_at
      INTO v_created_at, v_updated_at;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'id', v_store_id,
    'name', v_name,
    'slug', v_slug,
    'logo_url', v_logo_url,
    'website_url', v_website_url,
    'created_at', v_created_at,
    'updated_at', v_updated_at
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_save_store(bigint, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_store(bigint, text, text, text, text)
  TO authenticated;

COMMIT;
