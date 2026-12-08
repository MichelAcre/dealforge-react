const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROOM_PREFIX = "support:";
const MIGRATION_PATH = "dealforge-vite/server/migrations/002_support_chat_pagination.sql";

const isUuid = (value) =>
  typeof value === "string" && UUID_PATTERN.test(value);

const ownerFromRoom = (roomId) =>
  typeof roomId === "string" && roomId.startsWith(ROOM_PREFIX)
    ? roomId.slice(ROOM_PREFIX.length)
    : null;

function parsePageSize(value, fallback = DEFAULT_PAGE_SIZE) {
  if (value === undefined || value === null || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_PAGE_SIZE) {
    throw new Error(`O limite deve ser um inteiro entre 1 e ${MAX_PAGE_SIZE}.`);
  }
  return parsed;
}

function parseCursor(cursor) {
  if (cursor === undefined || cursor === null) return null;
  if (!cursor || typeof cursor !== "object" || Array.isArray(cursor)) {
    throw new Error("Cursor inválido.");
  }

  const createdAt = cursor.createdAt ?? cursor.created_at;
  const id = String(cursor.id ?? "");
  let numericId;
  try {
    numericId = BigInt(id);
  } catch {
    throw new Error("Cursor inválido.");
  }
  if (
    typeof createdAt !== "string" ||
    createdAt.length > 64 ||
    !Number.isFinite(Date.parse(createdAt)) ||
    numericId < 1n ||
    numericId > 9223372036854775807n
  ) {
    throw new Error("Cursor inválido.");
  }

  // Preserve a precisão de timestamp enviada pelo PostgreSQL (incluindo microssegundos).
  return { createdAt, id };
}

function migrationAwareError(error) {
  if (["PGRST202", "42883"].includes(error?.code)) {
    const unavailable = new Error(
      `Paginação do suporte indisponível: aplique manualmente a migration ${MIGRATION_PATH}.`,
    );
    unavailable.code = error.code;
    return unavailable;
  }
  return error || new Error("Não foi possível consultar o suporte.");
}

const cursorForRow = (row) => ({
  createdAt: row.last_message_at ?? row.created_at,
  id: String(row.last_message_id ?? row.id),
});

const displayName = (firstName, lastName, fallback = "Conta removida") =>
  [firstName, lastName].filter(Boolean).join(" ").trim() || fallback;

function formatSupportMessage(row) {
  const joinedProfile = Array.isArray(row?.profiles) ? row.profiles[0] : row?.profiles;
  const firstName = row.sender_first_name ?? joinedProfile?.first_name;
  const lastName = row.sender_last_name ?? joinedProfile?.last_name;
  const author = row.sender_id
    ? displayName(firstName, lastName)
    : "Conta removida";

  return {
    id: String(row.id),
    roomId: `${ROOM_PREFIX}${row.user_id}`,
    userId: row.user_id,
    senderId: row.sender_id,
    authorId: row.sender_id,
    author,
    text: row.content,
    receivedAt: row.created_at,
    createdAt: row.created_at,
  };
}

async function listConversationsPage(supabase, { limit, cursor, search } = {}) {
  const pageSize = parsePageSize(limit);
  const before = parseCursor(cursor);
  if (search !== undefined && search !== null && typeof search !== "string") {
    throw new Error("Busca inválida.");
  }
  const searchTerm = typeof search === "string" ? search.trim() : "";
  if (searchTerm.length > 200) throw new Error("A busca pode ter até 200 caracteres.");

  const { data, error } = await supabase.rpc("admin_list_support_conversations", {
    p_limit: pageSize + 1,
    p_before_created_at: before?.createdAt ?? null,
    p_before_id: before?.id ?? null,
    p_search: searchTerm || null,
  });
  if (error) throw migrationAwareError(error);

  const rows = Array.isArray(data) ? data : [];
  const hasMore = rows.length > pageSize;
  const page = rows.slice(0, pageSize);
  return {
    conversations: page.map((row) => ({
      userId: row.user_id,
      roomId: `${ROOM_PREFIX}${row.user_id}`,
      author: displayName(row.profile_first_name, row.profile_last_name),
      role: row.profile_role || null,
      lastMessage: row.last_message,
      lastMessageAt: row.last_message_at,
      lastMessageId: String(row.last_message_id),
      lastSenderId: row.last_sender_id,
    })),
    hasMore,
    nextCursor: hasMore && page.length > 0 ? cursorForRow(page[page.length - 1]) : null,
  };
}

async function getHistoryPage(supabase, { userId, limit, cursor } = {}) {
  if (!isUuid(userId)) throw new Error("Identificador de conversa inválido.");
  const pageSize = parsePageSize(limit);
  const before = parseCursor(cursor);

  const { data, error } = await supabase.rpc("support_get_history_page", {
    p_user_id: userId,
    p_limit: pageSize + 1,
    p_before_created_at: before?.createdAt ?? null,
    p_before_id: before?.id ?? null,
  });
  if (error) throw migrationAwareError(error);

  const rows = Array.isArray(data) ? data : [];
  const hasMore = rows.length > pageSize;
  const page = rows.slice(0, pageSize);
  return {
    userId,
    messages: page.slice().reverse().map(formatSupportMessage),
    hasMore,
    nextCursor: hasMore && page.length > 0 ? cursorForRow(page[page.length - 1]) : null,
  };
}

function resolveHistoryOwner({ role, userId, roomId }) {
  const requestedOwner = ownerFromRoom(roomId);
  if (role === "user") {
    if (roomId && requestedOwner !== userId) {
      throw new Error("Histórico não autorizado.");
    }
    return userId;
  }
  if (role === "admin" && isUuid(requestedOwner)) return requestedOwner;
  throw new Error("Conversa inválida ou acesso restrito a administradores.");
}

module.exports = {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  isUuid,
  ownerFromRoom,
  parsePageSize,
  parseCursor,
  listConversationsPage,
  getHistoryPage,
  resolveHistoryOwner,
  formatSupportMessage,
};
