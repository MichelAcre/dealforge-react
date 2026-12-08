BEGIN;

-- Escrita administrativa do catálogo é feita somente pelas RPCs abaixo.
-- A role é derivada de auth.uid() + profiles, nunca do payload do navegador.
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

-- Jogos desativados deixam de ser legíveis pelo público; admins continuam
-- podendo consultar o catálogo completo para editar/reativar.
DROP POLICY IF EXISTS "Anyone can view games" ON public.games;
DROP POLICY IF EXISTS "Public can view active games" ON public.games;
CREATE POLICY "Public can view active games"
  ON public.games
  FOR SELECT
  TO public
  USING (is_active IS TRUE);
DROP POLICY IF EXISTS "Admins can read all games" ON public.games;
CREATE POLICY "Admins can read all games"
  ON public.games
  FOR SELECT
  TO authenticated
  USING (public.is_current_user_admin());

-- Corrige o INSERT amplo anterior, que aceitava qualquer usuário autenticado.
DROP POLICY IF EXISTS "Authenticated users can insert games" ON public.games;

-- O cliente não escreve diretamente nestas tabelas. A RPC SECURITY DEFINER
-- valida o usuário e executa todas as alterações na transação da chamada.
REVOKE INSERT, UPDATE, DELETE ON TABLE
  public.games,
  public.game_genres,
  public.game_platforms,
  public.system_requirements,
  public.offers
FROM PUBLIC, anon, authenticated;

-- O público só lê requisitos de jogos ativos; admins também leem os inativos.
DROP POLICY IF EXISTS "Public read system requirements" ON public.system_requirements;
CREATE POLICY "Public read system requirements"
  ON public.system_requirements
  FOR SELECT
  TO anon, authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.games AS game
    WHERE game.id = system_requirements.game_id
      AND game.is_active IS TRUE
  ));
DROP POLICY IF EXISTS "Admins can read all system requirements" ON public.system_requirements;
CREATE POLICY "Admins can read all system requirements"
  ON public.system_requirements
  FOR SELECT
  TO authenticated
  USING (public.is_current_user_admin());

-- Admins podem carregar ofertas inativas para edição. O público só lê ofertas
-- ativas e não expiradas; nenhuma comparação entre moedas é feita no banco.
DROP POLICY IF EXISTS "Public can read active offers" ON public.offers;
CREATE POLICY "Public can read active offers"
  ON public.offers
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active IS TRUE
    AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
  );
DROP POLICY IF EXISTS "Admins can read all offers" ON public.offers;
CREATE POLICY "Admins can read all offers"
  ON public.offers
  FOR SELECT
  TO authenticated
  USING (public.is_current_user_admin());

CREATE OR REPLACE FUNCTION public.admin_save_game(
  p_game_id bigint,
  p_game jsonb,
  p_genre_ids bigint[],
  p_platform_ids bigint[],
  p_system_requirements jsonb,
  p_offers jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_game_id bigint;
  v_game_active boolean;
  v_metacritic numeric;
  v_release_date timestamp without time zone;
  v_title text;
  v_slug text;
  v_description text;
  v_developer text;
  v_publisher text;
  v_cover_image_url text;
  v_banner_image_url text;
  v_age_rating text;
  v_trailer_url text;
  v_genre_ids bigint[];
  v_platform_ids bigint[];
  v_req_ids bigint[];
  v_offer_ids bigint[];
  v_item jsonb;
  v_id bigint;
  v_os integer;
  v_requirement_type integer;
  v_store_id bigint;
  v_original_price numeric;
  v_discounted_price numeric;
  v_discount_percentage numeric;
  v_currency text;
  v_offer_url text;
  v_affiliate_url text;
  v_is_active boolean;
  v_expires_at timestamp without time zone;
  v_best_price numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores.' USING ERRCODE = '42501';
  END IF;

  IF p_game IS NULL OR jsonb_typeof(p_game) <> 'object' THEN
    RAISE EXCEPTION 'Dados do jogo inválidos.' USING ERRCODE = '22023';
  END IF;
  IF p_system_requirements IS NULL OR jsonb_typeof(p_system_requirements) <> 'array' THEN
    RAISE EXCEPTION 'Lista de requisitos inválida.' USING ERRCODE = '22023';
  END IF;
  IF p_offers IS NULL OR jsonb_typeof(p_offers) <> 'array' THEN
    RAISE EXCEPTION 'Lista de ofertas inválida.' USING ERRCODE = '22023';
  END IF;

  v_title := NULLIF(btrim(p_game->>'title'), '');
  v_slug := NULLIF(btrim(p_game->>'slug'), '');
  v_description := COALESCE(p_game->>'description', '');
  v_developer := NULLIF(btrim(p_game->>'developer'), '');
  v_publisher := NULLIF(btrim(p_game->>'publisher'), '');
  v_cover_image_url := NULLIF(btrim(p_game->>'cover_image_url'), '');
  v_banner_image_url := NULLIF(btrim(p_game->>'banner_image_url'), '');
  v_age_rating := NULLIF(btrim(p_game->>'age_rating'), '');
  v_trailer_url := NULLIF(btrim(p_game->>'trailer_url'), '');

  IF v_title IS NULL OR length(v_title) > 255 OR v_slug IS NULL OR length(v_slug) > 255
     OR v_developer IS NULL OR length(v_developer) > 255
     OR v_publisher IS NULL OR length(v_publisher) > 255
     OR v_cover_image_url IS NULL OR v_banner_image_url IS NULL
     OR lower(v_cover_image_url) !~ '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
     OR lower(v_banner_image_url) !~ '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
     OR (v_trailer_url IS NOT NULL AND lower(v_trailer_url) !~ '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$')
     OR NULLIF(btrim(p_game->>'release_date'), '') IS NULL THEN
    RAISE EXCEPTION 'Dados básicos, data ou URLs do jogo são inválidos.'
      USING ERRCODE = '22023';
  END IF;
  IF v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN
    RAISE EXCEPTION 'Slug inválido.' USING ERRCODE = '22023';
  END IF;

  BEGIN
    v_release_date := (p_game->>'release_date')::timestamp without time zone;
    v_metacritic := NULLIF(btrim(COALESCE(p_game->>'metacritic_score', '')), '')::numeric;
    v_game_active := COALESCE(NULLIF(p_game->>'is_active', '')::boolean, true);
  EXCEPTION WHEN invalid_text_representation OR datetime_field_overflow THEN
    RAISE EXCEPTION 'Data, nota ou estado do jogo inválido.' USING ERRCODE = '22023';
  END;

  IF v_metacritic IS NOT NULL AND (v_metacritic < 0 OR v_metacritic > 100) THEN
    RAISE EXCEPTION 'A nota Metacritic deve estar entre 0 e 100.' USING ERRCODE = '22023';
  END IF;

  IF p_game_id IS NULL THEN
    INSERT INTO public.games (
      title, slug, description, developer, publisher, release_date,
      cover_image_url, banner_image_url, metacritic_score, age_rating,
      trailer_url, is_active, best_price
    ) VALUES (
      v_title, v_slug, v_description, v_developer, v_publisher, v_release_date,
      v_cover_image_url, v_banner_image_url, v_metacritic, v_age_rating,
      v_trailer_url, v_game_active, NULL
    )
    RETURNING id INTO v_game_id;
  ELSE
    UPDATE public.games
    SET title = v_title,
        slug = v_slug,
        description = v_description,
        developer = v_developer,
        publisher = v_publisher,
        release_date = v_release_date,
        cover_image_url = v_cover_image_url,
        banner_image_url = v_banner_image_url,
        metacritic_score = v_metacritic,
        age_rating = v_age_rating,
        trailer_url = v_trailer_url,
        is_active = v_game_active,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_game_id
    RETURNING id INTO v_game_id;

    IF v_game_id IS NULL THEN
      RAISE EXCEPTION 'Jogo não encontrado.' USING ERRCODE = 'P0002';
    END IF;
  END IF;

  v_genre_ids := ARRAY(
    SELECT DISTINCT genre_id
    FROM unnest(COALESCE(p_genre_ids, ARRAY[]::bigint[])) AS genre_id
    WHERE genre_id IS NOT NULL
  );
  v_platform_ids := ARRAY(
    SELECT DISTINCT platform_id
    FROM unnest(COALESCE(p_platform_ids, ARRAY[]::bigint[])) AS platform_id
    WHERE platform_id IS NOT NULL
  );

  IF cardinality(v_genre_ids) > 0 AND EXISTS (
    SELECT 1 FROM unnest(v_genre_ids) AS requested(id)
    WHERE NOT EXISTS (SELECT 1 FROM public.genres AS genre WHERE genre.id = requested.id)
  ) THEN
    RAISE EXCEPTION 'Um ou mais gêneros não existem.' USING ERRCODE = '22023';
  END IF;
  IF cardinality(v_platform_ids) > 0 AND EXISTS (
    SELECT 1 FROM unnest(v_platform_ids) AS requested(id)
    WHERE NOT EXISTS (SELECT 1 FROM public.platforms AS platform WHERE platform.id = requested.id)
  ) THEN
    RAISE EXCEPTION 'Uma ou mais plataformas não existem.' USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.game_genres AS relation
  WHERE relation.game_id = v_game_id
    AND NOT (relation.genre_id = ANY(v_genre_ids));
  INSERT INTO public.game_genres (game_id, genre_id)
  SELECT v_game_id, requested.id
  FROM unnest(v_genre_ids) AS requested(id)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.game_genres AS current_relation
    WHERE current_relation.game_id = v_game_id
      AND current_relation.genre_id = requested.id
  );

  DELETE FROM public.game_platforms AS relation
  WHERE relation.game_id = v_game_id
    AND NOT (relation.platform_id = ANY(v_platform_ids));
  INSERT INTO public.game_platforms (game_id, platform_id)
  SELECT v_game_id, requested.id
  FROM unnest(v_platform_ids) AS requested(id)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.game_platforms AS current_relation
    WHERE current_relation.game_id = v_game_id
      AND current_relation.platform_id = requested.id
  );

  -- A tabela usa integer. Mantemos os códigos já consumidos pelo normalizador:
  -- SO 1..4 e tipo 1 (mínimo) / 2 (recomendado).
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_system_requirements) AS entry(value)
    WHERE COALESCE(NULLIF(entry.value->>'os', '')::integer, 0) NOT BETWEEN 1 AND 4
       OR COALESCE(NULLIF(entry.value->>'requirement_type', '')::integer, 0) NOT BETWEEN 1 AND 2
       OR NOT (
         NULLIF(btrim(COALESCE(entry.value->>'os_version', '')), '') IS NOT NULL
         OR NULLIF(btrim(COALESCE(entry.value->>'processor', '')), '') IS NOT NULL
         OR NULLIF(btrim(COALESCE(entry.value->>'memory', '')), '') IS NOT NULL
         OR NULLIF(btrim(COALESCE(entry.value->>'graphics_card', '')), '') IS NOT NULL
         OR NULLIF(btrim(COALESCE(entry.value->>'storage', '')), '') IS NOT NULL
         OR NULLIF(btrim(COALESCE(entry.value->>'additional_information', '')), '') IS NOT NULL
       )
  ) THEN
    RAISE EXCEPTION 'Requisito de sistema inválido ou vazio.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_system_requirements) AS entry(value)
    GROUP BY (entry.value->>'os')::integer, (entry.value->>'requirement_type')::integer
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Há requisitos duplicados para o mesmo sistema e tipo.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_system_requirements) AS entry(value)
    WHERE NULLIF(entry.value->>'id', '') IS NOT NULL
    GROUP BY (entry.value->>'id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Há requisitos duplicados no formulário.' USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT NULLIF(entry.value->>'id', '')::bigint)
                  FILTER (WHERE NULLIF(entry.value->>'id', '') IS NOT NULL), ARRAY[]::bigint[])
  INTO v_req_ids
  FROM jsonb_array_elements(p_system_requirements) AS entry(value);

  DELETE FROM public.system_requirements AS requirement
  WHERE requirement.game_id = v_game_id
    AND NOT (requirement.id = ANY(v_req_ids));

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_system_requirements)
  LOOP
    v_id := NULLIF(v_item->>'id', '')::bigint;
    v_os := (v_item->>'os')::integer;
    v_requirement_type := (v_item->>'requirement_type')::integer;

    IF v_id IS NULL THEN
      INSERT INTO public.system_requirements (
        game_id, os, requirement_type, os_version, processor, memory,
        graphics_card, storage, additional_information
      ) VALUES (
        v_game_id, v_os, v_requirement_type,
        COALESCE(btrim(v_item->>'os_version'), ''),
        COALESCE(btrim(v_item->>'processor'), ''),
        COALESCE(btrim(v_item->>'memory'), ''),
        COALESCE(btrim(v_item->>'graphics_card'), ''),
        COALESCE(btrim(v_item->>'storage'), ''),
        NULLIF(btrim(v_item->>'additional_information'), '')
      );
    ELSE
      UPDATE public.system_requirements
      SET os = v_os,
          requirement_type = v_requirement_type,
          os_version = COALESCE(btrim(v_item->>'os_version'), ''),
          processor = COALESCE(btrim(v_item->>'processor'), ''),
          memory = COALESCE(btrim(v_item->>'memory'), ''),
          graphics_card = COALESCE(btrim(v_item->>'graphics_card'), ''),
          storage = COALESCE(btrim(v_item->>'storage'), ''),
          additional_information = NULLIF(btrim(v_item->>'additional_information'), ''),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = v_id AND game_id = v_game_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Requisito não pertence a este jogo.' USING ERRCODE = '22023';
      END IF;
    END IF;
  END LOOP;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_offers) AS entry(value)
    WHERE NULLIF(entry.value->>'store_id', '') IS NULL
       OR NULLIF(entry.value->>'original_price', '') IS NULL
       OR (entry.value->>'original_price')::numeric < 0
       OR lower(entry.value->>'original_price') IN ('nan', 'infinity', '-infinity')
       OR NULLIF(btrim(COALESCE(entry.value->>'currency', '')), '') IS NULL
       OR upper(btrim(COALESCE(entry.value->>'currency', ''))) !~ '^[A-Z]{3}$'
       OR NULLIF(btrim(COALESCE(entry.value->>'offer_url', '')), '') IS NULL
       OR lower(btrim(COALESCE(entry.value->>'offer_url', ''))) !~ '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
       OR (NULLIF(btrim(COALESCE(entry.value->>'affiliate_url', '')), '') IS NOT NULL
           AND lower(btrim(entry.value->>'affiliate_url')) !~ '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$')
       OR (NULLIF(entry.value->>'discounted_price', '') IS NOT NULL
           AND ((entry.value->>'discounted_price')::numeric < 0
             OR (entry.value->>'discounted_price')::numeric > (entry.value->>'original_price')::numeric
             OR lower(entry.value->>'discounted_price') IN ('nan', 'infinity', '-infinity')))
  ) THEN
    RAISE EXCEPTION 'Uma ou mais ofertas possuem dados inválidos.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_offers) AS entry(value)
    WHERE NULLIF(entry.value->>'id', '') IS NOT NULL
    GROUP BY (entry.value->>'id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Há ofertas duplicadas no formulário.' USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT NULLIF(entry.value->>'id', '')::bigint)
                  FILTER (WHERE NULLIF(entry.value->>'id', '') IS NOT NULL), ARRAY[]::bigint[])
  INTO v_offer_ids
  FROM jsonb_array_elements(p_offers) AS entry(value);

  DELETE FROM public.offers AS offer
  WHERE offer.game_id = v_game_id
    AND NOT (offer.id = ANY(v_offer_ids));

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_offers)
  LOOP
    v_id := NULLIF(v_item->>'id', '')::bigint;
    v_store_id := (v_item->>'store_id')::bigint;
    v_original_price := (v_item->>'original_price')::numeric;
    v_discounted_price := NULLIF(v_item->>'discounted_price', '')::numeric;
    v_currency := upper(btrim(v_item->>'currency'));
    v_offer_url := btrim(v_item->>'offer_url');
    v_affiliate_url := NULLIF(btrim(v_item->>'affiliate_url'), '');
    v_is_active := COALESCE(NULLIF(v_item->>'is_active', '')::boolean, true);
    v_expires_at := NULLIF(v_item->>'expires_at', '')::timestamp without time zone;

    IF v_discounted_price IS NULL THEN
      v_discount_percentage := NULL;
    ELSIF v_original_price = 0 THEN
      v_discount_percentage := 0;
    ELSE
      v_discount_percentage := round(((v_original_price - v_discounted_price) / v_original_price) * 100, 2);
    END IF;

    IF v_id IS NULL THEN
      INSERT INTO public.offers (
        game_id, store_id, original_price, discounted_price,
        discount_percentage, currency, offer_url, affiliate_url,
        is_active, expires_at
      ) VALUES (
        v_game_id, v_store_id, v_original_price, v_discounted_price,
        v_discount_percentage, v_currency, v_offer_url, v_affiliate_url,
        v_is_active, v_expires_at
      );
    ELSE
      UPDATE public.offers
      SET store_id = v_store_id,
          original_price = v_original_price,
          discounted_price = v_discounted_price,
          discount_percentage = v_discount_percentage,
          currency = v_currency,
          offer_url = v_offer_url,
          affiliate_url = v_affiliate_url,
          is_active = v_is_active,
          expires_at = v_expires_at,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = v_id AND game_id = v_game_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Oferta não pertence a este jogo.' USING ERRCODE = '22023';
      END IF;
    END IF;
  END LOOP;

  -- best_price legado é sempre BRL; não compara nem converte moedas distintas.
  SELECT min(COALESCE(offer.discounted_price, offer.original_price))
  INTO v_best_price
  FROM public.offers AS offer
  WHERE offer.game_id = v_game_id
    AND offer.is_active IS TRUE
    AND (offer.expires_at IS NULL OR offer.expires_at > CURRENT_TIMESTAMP)
    AND upper(offer.currency) = 'BRL';

  UPDATE public.games
  SET best_price = v_best_price,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = v_game_id;

  RETURN jsonb_build_object('game_id', v_game_id, 'best_price', v_best_price);
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_save_game(bigint, jsonb, bigint[], bigint[], jsonb, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_game(bigint, jsonb, bigint[], bigint[], jsonb, jsonb)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_game_active(
  p_game_id bigint,
  p_is_active boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores.' USING ERRCODE = '42501';
  END IF;
  IF p_game_id IS NULL OR p_is_active IS NULL THEN
    RAISE EXCEPTION 'Jogo ou estado inválido.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.games
  SET is_active = p_is_active,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = p_game_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Jogo não encontrado.' USING ERRCODE = 'P0002';
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_set_game_active(bigint, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_game_active(bigint, boolean) TO authenticated;

COMMIT;
