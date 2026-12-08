BEGIN;

-- DealForge: cada oferta passa a apontar para uma plataforma do próprio jogo.
-- A coluna é anulável para preservar ofertas legadas e a FK usa SET NULL para
-- não invalidar o histórico caso uma plataforma seja removida do cadastro.
-- Execute manualmente após revisar o esquema real. Requer public.platforms.

ALTER TABLE public.offers
  ADD COLUMN IF NOT EXISTS platform_id BIGINT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'offers_platform_id_fkey'
      AND conrelid = 'public.offers'::regclass
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT offers_platform_id_fkey
      FOREIGN KEY (platform_id)
      REFERENCES public.platforms(id)
      ON DELETE SET NULL;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS offers_platform_id_idx
  ON public.offers (platform_id);

COMMENT ON COLUMN public.offers.platform_id IS
  'Plataforma da oferta. Pode ser nula em ofertas legadas sem associação conhecida ou quando a plataforma vinculada é removida.';

-- Correção pontual do vínculo Risk of Rain 2 x PC. A plataforma PC continua
-- existindo globalmente e os demais vínculos (Minecraft/Terraria x PC) são preservados.
-- Exigimos exatamente uma relação removida para evitar uma correção silenciosamente incompleta.
DO $migration$
DECLARE
  v_deleted_count integer;
BEGIN
  DELETE FROM public.game_platforms AS relation
  USING public.games AS game, public.platforms AS platform
  WHERE relation.game_id = game.id
    AND relation.platform_id = platform.id
    AND (lower(btrim(game.slug)) = 'risk-of-rain-2'
         OR lower(btrim(game.title)) = 'risk of rain 2')
    AND lower(btrim(platform.name)) = 'pc';

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  IF v_deleted_count <> 1 THEN
    RAISE EXCEPTION
      'Esperada exatamente uma associação Risk of Rain 2 x PC para remover; encontradas: %.',
      v_deleted_count;
  END IF;
END;
$migration$;

-- Associa somente a oferta Steam identificada por jogo, loja, valores e moeda.
-- A migration falha se não encontrar exatamente uma oferta/plataforma Steam, em vez
-- de concluir com zero atualizações ou escolher um registro arbitrariamente.
DO $migration$
DECLARE
  v_steam_count integer;
  v_steam_id bigint;
  v_offer_count integer;
  v_offer_id bigint;
  v_game_id bigint;
  v_updated_count integer;
BEGIN
  SELECT count(*), min(platform.id)
  INTO v_steam_count, v_steam_id
  FROM public.platforms AS platform
  WHERE lower(btrim(platform.name)) = 'steam';

  IF v_steam_count <> 1 THEN
    RAISE EXCEPTION
      'Esperada exatamente uma plataforma chamada Steam; encontradas: %.',
      v_steam_count;
  END IF;

  SELECT count(*), min(offer.id), min(offer.game_id)
  INTO v_offer_count, v_offer_id, v_game_id
  FROM public.offers AS offer
  JOIN public.games AS game ON game.id = offer.game_id
  JOIN public.stores AS store ON store.id = offer.store_id
  WHERE (lower(btrim(game.slug)) = 'risk-of-rain-2'
         OR lower(btrim(game.title)) = 'risk of rain 2')
    AND (lower(btrim(store.name)) = 'steam'
         OR lower(btrim(store.slug)) = 'steam')
    AND offer.original_price = 25.00
    AND offer.discounted_price = 18.30
    AND upper(btrim(offer.currency)) = 'BRL';

  IF v_offer_count <> 1 THEN
    RAISE EXCEPTION
      'Esperada exatamente uma oferta Steam de Risk of Rain 2 (R$ 25,00 / R$ 18,30); encontradas: %.',
      v_offer_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.game_platforms AS relation
    WHERE relation.game_id = v_game_id
      AND relation.platform_id = v_steam_id
  ) THEN
    RAISE EXCEPTION
      'A plataforma Steam não está associada ao jogo Risk of Rain 2 (game_id=%).',
      v_game_id;
  END IF;

  UPDATE public.offers
  SET platform_id = v_steam_id,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = v_offer_id;

  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  IF v_updated_count <> 1 THEN
    RAISE EXCEPTION
      'Não foi possível atualizar exatamente uma oferta Steam de Risk of Rain 2.';
  END IF;
END;
$migration$;

-- Substitui a RPC vigente preservando assinatura, permissões e demais regras.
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
  v_platform_id bigint;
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
       OR (NULLIF(entry.value->>'id', '') IS NULL
           AND NULLIF(btrim(COALESCE(entry.value->>'platform_id', '')), '') IS NULL)
       OR (NULLIF(btrim(COALESCE(entry.value->>'platform_id', '')), '') IS NOT NULL
           AND btrim(entry.value->>'platform_id') !~ '^[1-9][0-9]*$')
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

  -- Toda plataforma informada precisa existir e estar associada ao jogo.
  -- Ofertas legadas (id existente e platform_id nulo) continuam válidas.
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_offers) AS entry(value)
    WHERE NULLIF(btrim(COALESCE(entry.value->>'platform_id', '')), '') IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM public.game_platforms AS relation
        WHERE relation.game_id = v_game_id
          AND relation.platform_id = btrim(entry.value->>'platform_id')::bigint
      )
  ) THEN
    RAISE EXCEPTION 'Uma ou mais ofertas usam plataforma inexistente ou não associada ao jogo.'
      USING ERRCODE = '22023';
  END IF;

  -- Uma oferta já associada não pode perder sua plataforma por um null acidental
  -- enviado pelo formulário. Ofertas antigas que já eram null continuam preservadas.
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_offers) AS entry(value)
    JOIN public.offers AS existing_offer
      ON existing_offer.id = NULLIF(entry.value->>'id', '')::bigint
     AND existing_offer.game_id = v_game_id
    WHERE NULLIF(btrim(COALESCE(entry.value->>'platform_id', '')), '') IS NULL
      AND existing_offer.platform_id IS NOT NULL
  ) THEN
    RAISE EXCEPTION
      'Uma oferta já associada a uma plataforma não pode ser salva sem plataforma. Selecione novamente a plataforma.'
      USING ERRCODE = '22023';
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
    v_platform_id := NULLIF(v_item->>'platform_id', '')::bigint;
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
        game_id, store_id, platform_id, original_price, discounted_price,
        discount_percentage, currency, offer_url, affiliate_url,
        is_active, expires_at
      ) VALUES (
        v_game_id, v_store_id, v_platform_id, v_original_price, v_discounted_price,
        v_discount_percentage, v_currency, v_offer_url, v_affiliate_url,
        v_is_active, v_expires_at
      );
    ELSE
      UPDATE public.offers
      SET store_id = v_store_id,
          platform_id = v_platform_id,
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

COMMIT;
