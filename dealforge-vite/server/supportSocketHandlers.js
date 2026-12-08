const {
  getHistoryPage,
  isUuid,
  listConversationsPage,
  ownerFromRoom,
  resolveHistoryOwner,
  formatSupportMessage,
} = require("./supportChat");

const ROOM_PREFIX = "support:";
const ADMIN_ROOM = `${ROOM_PREFIX}admins`;
const MAX_MESSAGE_LENGTH = 2000;
const MESSAGE_SELECT =
  "id, user_id, sender_id, content, created_at, profiles!support_messages_sender_id_fkey(first_name, last_name, role)";

const roomFor = (userId) => `${ROOM_PREFIX}${userId}`;
const displayName = (profile, fallback = "Consumidor") =>
  [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim() || fallback;
const ack = (callback, payload) => {
  if (typeof callback === "function") callback(payload);
};
const fail = (socket, callback, message) => {
  socket.emit("message_error", { message });
  ack(callback, { ok: false, error: message });
};
const normalizeText = (text) => (typeof text === "string" ? text.trim() : "");

function registerSupportHandlers({ socket, io, supabase }) {
  const { id, role } = socket.data.user;
  const hasSupportRole = role === "user" || role === "admin";

  socket.on("join_room", async (roomId, callback) => {
    if (!hasSupportRole) return fail(socket, callback, "Acesso restrito ao suporte.");
    const ownerId = ownerFromRoom(roomId);
    if (!isUuid(ownerId)) return fail(socket, callback, "Sala de conversa inválida.");
    if (role === "user" && ownerId !== id) {
      return fail(socket, callback, "Você só pode entrar na sua conversa.");
    }

    if (role === "admin") {
      const { data: owner, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", ownerId)
        .maybeSingle();
      if (error || !owner) return fail(socket, callback, "Conversa não encontrada.");
    }

    const room = roomFor(ownerId);
    socket.join(room);
    socket.data.roomId = room;
    ack(callback, { ok: true, roomId: room });
  });

  socket.on("leave_room", (roomId, callback) => {
    if (!hasSupportRole) return fail(socket, callback, "Acesso restrito ao suporte.");
    const ownerId = ownerFromRoom(roomId);
    if (!isUuid(ownerId)) return fail(socket, callback, "Sala de conversa inválida.");

    const room = roomFor(ownerId);
    socket.leave(room);
    if (socket.data.roomId === room) socket.data.roomId = null;
    ack(callback, { ok: true });
  });

  socket.on("get_history", async (payload, callback) => {
    if (typeof payload === "function") {
      callback = payload;
      payload = {};
    }
    if (!hasSupportRole) return fail(socket, callback, "Acesso restrito ao suporte.");

    try {
      const ownerId = resolveHistoryOwner({ role, userId: id, roomId: payload?.roomId });
      if (role === "admin") {
        const { data: owner, error: ownerError } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", ownerId)
          .maybeSingle();
        if (ownerError || !owner) return fail(socket, callback, "Conversa não encontrada.");
      }

      const page = await getHistoryPage(supabase, {
        userId: ownerId,
        limit: payload?.limit,
        cursor: payload?.cursor,
      });
      return ack(callback, { ok: true, ...page });
    } catch (error) {
      if (error?.code) console.error("Falha ao carregar página do histórico:", error.code);
      return fail(socket, callback, error?.message || "Não foi possível carregar o histórico.");
    }
  });

  socket.on("list_conversations", async (payload, callback) => {
    if (typeof payload === "function") {
      callback = payload;
      payload = {};
    }
    if (role !== "admin") return fail(socket, callback, "Acesso restrito a administradores.");

    try {
      const page = await listConversationsPage(supabase, {
        limit: payload?.limit,
        cursor: payload?.cursor,
        search: payload?.search,
      });
      return ack(callback, { ok: true, ...page });
    } catch (error) {
      if (error?.code) console.error("Falha ao listar conversas:", error.code);
      return fail(socket, callback, error?.message || "Não foi possível carregar as conversas.");
    }
  });

  socket.on("send_message", async (payload, callback) => {
    if (!hasSupportRole) return fail(socket, callback, "Acesso restrito ao suporte.");
    const content = normalizeText(payload?.text);
    if (!content) return fail(socket, callback, "A mensagem não pode ser vazia.");
    if (content.length > MAX_MESSAGE_LENGTH) {
      return fail(socket, callback, `A mensagem deve ter no máximo ${MAX_MESSAGE_LENGTH} caracteres.`);
    }

    const ownerId = ownerFromRoom(payload?.roomId);
    let userId;
    let conversationAuthor;
    let conversationRole;

    if (role === "user") {
      userId = id;
      if (payload?.roomId && ownerId !== id) {
        return fail(socket, callback, "Você só pode enviar para a sua conversa.");
      }
      conversationAuthor = socket.data.user.name;
      conversationRole = role;
    } else {
      if (!isUuid(ownerId)) return fail(socket, callback, "Conversa inválida.");
      const { data: owner, error: ownerError } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, role")
        .eq("id", ownerId)
        .maybeSingle();
      if (ownerError || !owner) return fail(socket, callback, "Conversa não encontrada.");

      userId = ownerId;
      conversationAuthor = displayName(owner, "Conta removida");
      conversationRole = owner.role || null;
    }

    const { data, error } = await supabase
      .from("support_messages")
      .insert({ user_id: userId, sender_id: id, content })
      .select(MESSAGE_SELECT)
      .single();
    if (error) {
      console.error("Erro ao salvar mensagem:", error.code || error.message);
      return fail(socket, callback, "Não foi possível enviar a mensagem.");
    }

    const message = formatSupportMessage(data);
    io.to(roomFor(userId)).emit("receive_message", message);
    io.to(ADMIN_ROOM).emit("admin_room_message", {
      ...message,
      conversationAuthor,
      conversationRole,
    });
    ack(callback, { ok: true, message });
  });
}

module.exports = {
  ROOM_PREFIX,
  ADMIN_ROOM,
  MESSAGE_SELECT,
  registerSupportHandlers,
};
