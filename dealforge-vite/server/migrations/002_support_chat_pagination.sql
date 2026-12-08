BEGIN;

-- Conversas: primeiro escolhe a última mensagem de cada user_id no banco,
-- depois aplica o cursor/página. Não pagina mensagens brutas antes do GROUP.
CREATE OR REPLACE FUNCTION public.admin_list_support_conversations(
  p_limit integer DEFAULT 50,
  p_before_created_at timestamptz DEFAULT NULL,
  p_before_id bigint DEFAULT NULL,
  p_search text DEFAULT NULL
)
RETURNS TABLE (
  user_id uuid,
  last_message_id bigint,
  last_message text,
  last_message_at timestamptz,
  last_sender_id uuid,
  profile_first_name text,
  profile_last_name text,
  profile_role text
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 101 THEN
    RAISE EXCEPTION 'Limite de conversas inválido.' USING ERRCODE = '22023';
  END IF;
  IF (p_before_created_at IS NULL) <> (p_before_id IS NULL)
     OR (p_before_id IS NOT NULL AND p_before_id < 1) THEN
    RAISE EXCEPTION 'Cursor de conversas inválido.' USING ERRCODE = '22023';
  END IF;
  IF p_search IS NOT NULL AND length(btrim(p_search)) > 200 THEN
    RAISE EXCEPTION 'Busca muito longa.' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH latest AS (
    SELECT DISTINCT ON (message.user_id)
      message.user_id,
      message.id,
      message.content,
      message.created_at,
      message.sender_id
    FROM public.support_messages AS message
    ORDER BY message.user_id, message.created_at DESC, message.id DESC
  )
  SELECT
    latest.user_id,
    latest.id,
    latest.content,
    latest.created_at,
    latest.sender_id,
    profile.first_name::text,
    profile.last_name::text,
    profile.role::text
  FROM latest
  LEFT JOIN public.profiles AS profile ON profile.id = latest.user_id
  WHERE (
      p_before_created_at IS NULL
      OR (latest.created_at, latest.id) < (p_before_created_at, p_before_id)
    )
    AND (
      NULLIF(btrim(COALESCE(p_search, '')), '') IS NULL
      OR strpos(lower(concat_ws(' ', profile.first_name, profile.last_name)), lower(btrim(p_search))) > 0
      OR strpos(lower(latest.content), lower(btrim(p_search))) > 0
    )
  ORDER BY latest.created_at DESC, latest.id DESC
  LIMIT p_limit;
END;
$function$;

-- Histórico por sala: busca a página mais recente (ou a página mais antiga
-- que antecede o cursor), retorna DESC para calcular hasMore sem perder linhas.
CREATE OR REPLACE FUNCTION public.support_get_history_page(
  p_user_id uuid,
  p_limit integer DEFAULT 51,
  p_before_created_at timestamptz DEFAULT NULL,
  p_before_id bigint DEFAULT NULL
)
RETURNS TABLE (
  id bigint,
  user_id uuid,
  sender_id uuid,
  content text,
  created_at timestamptz,
  sender_first_name text,
  sender_last_name text,
  sender_role text
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Identificador de conversa inválido.' USING ERRCODE = '22023';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 101 THEN
    RAISE EXCEPTION 'Limite de mensagens inválido.' USING ERRCODE = '22023';
  END IF;
  IF (p_before_created_at IS NULL) <> (p_before_id IS NULL)
     OR (p_before_id IS NOT NULL AND p_before_id < 1) THEN
    RAISE EXCEPTION 'Cursor de mensagens inválido.' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT
    message.id,
    message.user_id,
    message.sender_id,
    message.content,
    message.created_at,
    profile.first_name::text,
    profile.last_name::text,
    profile.role::text
  FROM public.support_messages AS message
  LEFT JOIN public.profiles AS profile ON profile.id = message.sender_id
  WHERE message.user_id = p_user_id
    AND (
      p_before_created_at IS NULL
      OR (message.created_at, message.id) < (p_before_created_at, p_before_id)
    )
  ORDER BY message.created_at DESC, message.id DESC
  LIMIT p_limit;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_list_support_conversations(integer, timestamptz, bigint, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_support_conversations(integer, timestamptz, bigint, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.support_get_history_page(uuid, integer, timestamptz, bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.support_get_history_page(uuid, integer, timestamptz, bigint)
  TO service_role;

COMMIT;
