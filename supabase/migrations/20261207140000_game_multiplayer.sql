BEGIN;

CREATE TABLE public.game_multiplayer (
  game_id bigint PRIMARY KEY,
  supports_online_coop boolean NOT NULL DEFAULT false,
  supports_local_coop boolean NOT NULL DEFAULT false,
  min_players integer NOT NULL,
  max_players integer NOT NULL,
  crossplay_status text NOT NULL DEFAULT 'unknown',
  crossplay_groups jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text NULL,
  source_reference text NULL,
  updated_at timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT game_multiplayer_game_id_fkey
    FOREIGN KEY (game_id) REFERENCES public.games (id) ON DELETE CASCADE,
  CONSTRAINT game_multiplayer_player_range_check
    CHECK (min_players >= 1 AND max_players >= min_players),
  CONSTRAINT game_multiplayer_coop_mode_check
    CHECK (supports_online_coop OR supports_local_coop),
  CONSTRAINT game_multiplayer_crossplay_status_check
    CHECK (crossplay_status IN ('supported', 'not_supported', 'unknown')),
  CONSTRAINT game_multiplayer_crossplay_groups_array_check
    CHECK (jsonb_typeof(crossplay_groups) = 'array'),
  CONSTRAINT game_multiplayer_crossplay_mode_check
    CHECK (
      crossplay_status = 'supported'
      OR jsonb_array_length(crossplay_groups) = 0
    ),
  CONSTRAINT game_multiplayer_crossplay_online_check
    CHECK (supports_online_coop OR jsonb_array_length(crossplay_groups) = 0)
);

ALTER TABLE public.game_multiplayer ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read game multiplayer" ON public.game_multiplayer;
CREATE POLICY "Public can read game multiplayer"
  ON public.game_multiplayer
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- A referência de verificação é administrativa e não é retornada pela consulta pública.
REVOKE ALL ON TABLE public.game_multiplayer FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  game_id,
  supports_online_coop,
  supports_local_coop,
  min_players,
  max_players,
  crossplay_status,
  crossplay_groups,
  notes,
  updated_at
) ON TABLE public.game_multiplayer TO anon, authenticated;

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

CREATE OR REPLACE FUNCTION public.admin_list_game_multiplayer()
RETURNS TABLE (
  game_id bigint,
  supports_online_coop boolean,
  supports_local_coop boolean,
  min_players integer,
  max_players integer,
  crossplay_status text,
  crossplay_groups jsonb,
  notes text,
  source_reference text,
  updated_at timestamp without time zone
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
    multiplayer.game_id,
    multiplayer.supports_online_coop,
    multiplayer.supports_local_coop,
    multiplayer.min_players,
    multiplayer.max_players,
    multiplayer.crossplay_status,
    multiplayer.crossplay_groups,
    multiplayer.notes,
    multiplayer.source_reference,
    multiplayer.updated_at
  FROM public.game_multiplayer AS multiplayer;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_list_game_multiplayer() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_game_multiplayer() TO authenticated;

-- Envolve o CRUD transacional existente de jogos e a linha opcional multiplayer
-- na mesma chamada. SECURITY DEFINER é necessário porque authenticated não tem
-- DML direto; identidade e papel admin são verificados dentro do banco.
CREATE OR REPLACE FUNCTION public.admin_save_game_with_multiplayer(
  p_game_id bigint,
  p_game jsonb,
  p_genre_ids bigint[],
  p_platform_ids bigint[],
  p_system_requirements jsonb,
  p_offers jsonb,
  p_multiplayer jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_result jsonb;
  v_game_id bigint;
  v_supports_online boolean;
  v_supports_local boolean;
  v_min_players integer;
  v_max_players integer;
  v_crossplay_status text;
  v_crossplay_groups jsonb;
  v_notes text;
  v_source_reference text;
  v_group jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores.' USING ERRCODE = '42501';
  END IF;

  v_result := public.admin_save_game(
    p_game_id,
    p_game,
    p_genre_ids,
    p_platform_ids,
    p_system_requirements,
    p_offers
  );
  v_game_id := (v_result->>'game_id')::bigint;

  IF p_multiplayer IS NULL OR jsonb_typeof(p_multiplayer) = 'null' THEN
    DELETE FROM public.game_multiplayer WHERE game_id = v_game_id;
    RETURN v_result || jsonb_build_object('multiplayer', NULL);
  END IF;
  IF jsonb_typeof(p_multiplayer) <> 'object' THEN
    RAISE EXCEPTION 'Metadados multiplayer inválidos.' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(p_multiplayer->'supports_online_coop') IS DISTINCT FROM 'boolean'
     OR jsonb_typeof(p_multiplayer->'supports_local_coop') IS DISTINCT FROM 'boolean'
     OR jsonb_typeof(p_multiplayer->'min_players') IS DISTINCT FROM 'number'
     OR jsonb_typeof(p_multiplayer->'max_players') IS DISTINCT FROM 'number'
     OR COALESCE(p_multiplayer->>'min_players', '') !~ '^[0-9]+$'
     OR COALESCE(p_multiplayer->>'max_players', '') !~ '^[0-9]+$'
     OR jsonb_typeof(p_multiplayer->'crossplay_status') IS DISTINCT FROM 'string'
     OR jsonb_typeof(p_multiplayer->'crossplay_groups') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Campos multiplayer obrigatórios ou tipos inválidos.' USING ERRCODE = '22023';
  END IF;

  BEGIN
    v_supports_online := (p_multiplayer->>'supports_online_coop')::boolean;
    v_supports_local := (p_multiplayer->>'supports_local_coop')::boolean;
    v_min_players := (p_multiplayer->>'min_players')::integer;
    v_max_players := (p_multiplayer->>'max_players')::integer;
  EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range THEN
    RAISE EXCEPTION 'Quantidade mínima/máxima de jogadores inválida.' USING ERRCODE = '22023';
  END;

  v_crossplay_status := p_multiplayer->>'crossplay_status';
  v_crossplay_groups := p_multiplayer->'crossplay_groups';
  v_notes := NULLIF(btrim(p_multiplayer->>'notes'), '');
  v_source_reference := NULLIF(btrim(p_multiplayer->>'source_reference'), '');

  IF NOT v_supports_online AND NOT v_supports_local THEN
    RAISE EXCEPTION 'Cadastre coop online, coop local ou ambos.' USING ERRCODE = '22023';
  END IF;
  IF v_min_players < 1 OR v_max_players < v_min_players THEN
    RAISE EXCEPTION 'A faixa de jogadores é inválida.' USING ERRCODE = '22023';
  END IF;
  IF v_crossplay_status NOT IN ('supported', 'not_supported', 'unknown') THEN
    RAISE EXCEPTION 'Status de crossplay inválido.' USING ERRCODE = '22023';
  END IF;
  IF v_crossplay_status <> 'supported' AND jsonb_array_length(v_crossplay_groups) > 0 THEN
    RAISE EXCEPTION 'Grupos de crossplay exigem status supported.' USING ERRCODE = '22023';
  END IF;
  IF NOT v_supports_online AND jsonb_array_length(v_crossplay_groups) > 0 THEN
    RAISE EXCEPTION 'Grupos de crossplay só se aplicam ao coop online.' USING ERRCODE = '22023';
  END IF;
  IF length(COALESCE(v_notes, '')) > 4000 OR length(COALESCE(v_source_reference, '')) > 2000 THEN
    RAISE EXCEPTION 'Observação ou referência muito longa.' USING ERRCODE = '22023';
  END IF;

  FOR v_group IN SELECT value FROM jsonb_array_elements(v_crossplay_groups)
  LOOP
    IF jsonb_typeof(v_group) <> 'array' OR jsonb_array_length(v_group) = 0 THEN
      RAISE EXCEPTION 'Cada grupo de crossplay precisa conter plataformas.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT 1
      FROM jsonb_array_elements(v_group) AS group_platform(value)
      WHERE jsonb_typeof(group_platform.value) <> 'number'
         OR group_platform.value::text !~ '^[1-9][0-9]*$'
    ) THEN
      RAISE EXCEPTION 'Os grupos de crossplay devem usar IDs inteiros válidos de platforms.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT group_platform.value::text
      FROM jsonb_array_elements(v_group) AS group_platform(value)
      GROUP BY group_platform.value::text
      HAVING count(*) > 1
    ) THEN
      RAISE EXCEPTION 'Um grupo de crossplay não pode repetir plataformas.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT 1
      FROM jsonb_array_elements(v_group) AS group_platform(value)
      WHERE NOT EXISTS (
        SELECT 1 FROM public.platforms AS platform
        WHERE platform.id = group_platform.value::text::bigint
      )
      OR NOT EXISTS (
        SELECT 1 FROM public.game_platforms AS relation
        WHERE relation.game_id = v_game_id
          AND relation.platform_id = group_platform.value::text::bigint
      )
    ) THEN
      RAISE EXCEPTION 'Grupo de crossplay contém plataforma inexistente ou não associada ao jogo.'
        USING ERRCODE = '22023';
    END IF;
  END LOOP;

  INSERT INTO public.game_multiplayer (
    game_id,
    supports_online_coop,
    supports_local_coop,
    min_players,
    max_players,
    crossplay_status,
    crossplay_groups,
    notes,
    source_reference,
    updated_at
  ) VALUES (
    v_game_id,
    v_supports_online,
    v_supports_local,
    v_min_players,
    v_max_players,
    v_crossplay_status,
    v_crossplay_groups,
    v_notes,
    v_source_reference,
    CURRENT_TIMESTAMP
  )
  ON CONFLICT (game_id) DO UPDATE
  SET supports_online_coop = EXCLUDED.supports_online_coop,
      supports_local_coop = EXCLUDED.supports_local_coop,
      min_players = EXCLUDED.min_players,
      max_players = EXCLUDED.max_players,
      crossplay_status = EXCLUDED.crossplay_status,
      crossplay_groups = EXCLUDED.crossplay_groups,
      notes = EXCLUDED.notes,
      source_reference = EXCLUDED.source_reference,
      updated_at = CURRENT_TIMESTAMP;

  RETURN v_result || jsonb_build_object(
    'multiplayer', jsonb_build_object(
      'supports_online_coop', v_supports_online,
      'supports_local_coop', v_supports_local,
      'min_players', v_min_players,
      'max_players', v_max_players,
      'crossplay_status', v_crossplay_status,
      'crossplay_groups', v_crossplay_groups,
      'notes', v_notes
    )
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_save_game_with_multiplayer(bigint, jsonb, bigint[], bigint[], jsonb, jsonb, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_game_with_multiplayer(bigint, jsonb, bigint[], bigint[], jsonb, jsonb, jsonb)
  TO authenticated;

COMMIT;
