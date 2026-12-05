require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const server = http.createServer(app);

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PORT = Number(process.env.PORT) || 3001;
const ROOM_PREFIX = "support:";
const ADMIN_ROOM = `${ROOM_PREFIX}admins`;
const MAX_MESSAGE_LENGTH = 2000;
const MESSAGE_SELECT =
  "id, user_id, sender_id, content, created_at, profiles!support_messages_sender_id_fkey(first_name, last_name, role)";
const CONVERSATION_SELECT =
  "user_id, sender_id, content, created_at, profiles!support_messages_user_id_fkey(first_name, last_name, role)";

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente do servidor.",
  );
  process.exit(1);
}

const describeKey = (key) => {
  if (key.startsWith("sb_publishable_")) return "publishable";
  if (key.startsWith("sb_secret_")) return "secret";
  try {
    const payload = JSON.parse(
      Buffer.from(key.split(".")[1], "base64url").toString(),
    );
    return payload.role || "jwt-sem-role";
  } catch (error) {
    return "formato-desconhecido";
  }
};

const keyKind = describeKey(SERVICE_ROLE_KEY);

if (keyKind === "publishable" || keyKind === "anon") {
  console.error(
    `SUPABASE_SERVICE_ROLE_KEY está configurada como chave ${keyKind}. ` +
      "Ela está sujeita ao RLS e não consegue ler profiles nem gravar mensagens. " +
      "Use a chave secreta do servidor (sb_secret_... ou service_role JWT).",
  );
  process.exit(1);
}

console.log(`Chave do servidor Supabase: ${keyKind}`);

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const io = new Server(server, {
  cors: { origin: allowedOrigins, credentials: true },
});

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );

const roomFor = (userId) => `${ROOM_PREFIX}${userId}`;

const ownerFromRoom = (roomId) =>
  typeof roomId === "string" && roomId.startsWith(ROOM_PREFIX)
    ? roomId.slice(ROOM_PREFIX.length)
    : null;

const displayName = (profile, fallback = "Consumidor") =>
  [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim() ||
  fallback;

const profileFromRow = (row) =>
  Array.isArray(row?.profiles) ? row.profiles[0] : row?.profiles;

const authorName = (row) => {
  const profile = profileFromRow(row);
  if (!row.sender_id || !profile) return "Conta removida";
  return displayName(profile, "Suporte");
};

const formatMessage = (row) => ({
  id: String(row.id),
  roomId: roomFor(row.user_id),
  userId: row.user_id,
  senderId: row.sender_id,
  authorId: row.sender_id,
  author: authorName(row),
  text: row.content,
  receivedAt: row.created_at,
  createdAt: row.created_at,
});

const ack = (callback, payload) => {
  if (typeof callback === "function") callback(payload);
};

const fail = (socket, callback, message) => {
  socket.emit("message_error", { message });
  ack(callback, { ok: false, error: message });
};

const normalizeText = (text) => (typeof text === "string" ? text.trim() : "");

io.use(async (socket, next) => {
  const headerToken = (socket.handshake.headers.authorization || "").replace(
    /^Bearer\s+/i,
    "",
  );
  const token = socket.handshake.auth?.token || headerToken;

  if (!token) {
    return next(new Error("Autenticação necessária para usar o suporte."));
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      console.error("Falha ao validar token:", error?.message || "sem dados de usuário");
      return next(new Error("Sessão inválida ou expirada."));
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Falha ao consultar profiles:", {
        code: profileError.code,
        message: profileError.message,
        userId: data.user.id,
      });
      return next(new Error("Não foi possível consultar o perfil do usuário."));
    }

    if (!profile) {
      console.error("Nenhum perfil retornado para o usuário autenticado:", {
        userId: data.user.id,
        keyKind,
      });
      return next(new Error("Perfil do usuário não encontrado."));
    }

    if (profile.role !== "user" && profile.role !== "admin") {
      return next(new Error("Este perfil não possui acesso ao suporte."));
    }

    socket.data.user = {
      id: data.user.id,
      role: profile.role,
      name: displayName(profile),
    };

    console.log(`Conexão autenticada: ${data.user.id} (${profile.role})`);

    return next();
  } catch (err) {
    console.error("Falha ao autenticar conexão do suporte:", err);
    return next(new Error("Não foi possível validar a sessão."));
  }
});

io.on("connection", (socket) => {
  const { id, role } = socket.data.user;

  if (role === "admin") {
    socket.join(ADMIN_ROOM);
  } else {
    socket.join(roomFor(id));
  }

  socket.on("join_room", async (roomId, callback) => {
    const ownerId = ownerFromRoom(roomId);

    if (!isUuid(ownerId)) {
      return fail(socket, callback, "Sala de conversa inválida.");
    }

    if (role === "user" && ownerId !== id) {
      return fail(socket, callback, "Você só pode entrar na sua conversa.");
    }

    if (role === "admin") {
      const { data: owner, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", ownerId)
        .maybeSingle();

      if (error || !owner) {
        return fail(socket, callback, "Conversa não encontrada.");
      }
    }

    const room = roomFor(ownerId);
    socket.join(room);
    socket.data.roomId = room;
    ack(callback, { ok: true, roomId: room });
  });

  socket.on("leave_room", (roomId, callback) => {
    const ownerId = ownerFromRoom(roomId);

    if (!isUuid(ownerId)) {
      return fail(socket, callback, "Sala de conversa inválida.");
    }

    const room = roomFor(ownerId);
    socket.leave(room);
    if (socket.data.roomId === room) {
      socket.data.roomId = null;
    }
    ack(callback, { ok: true });
  });

  socket.on("get_history", async (payload, callback) => {
    if (typeof payload === "function") {
      callback = payload;
      payload = {};
    }

    const requestedRoom = payload?.roomId;
    let ownerId;

    if (role === "user") {
      ownerId = id;
      if (requestedRoom && ownerFromRoom(requestedRoom) !== id) {
        return fail(socket, callback, "Histórico não autorizado.");
      }
    } else {
      ownerId = ownerFromRoom(requestedRoom);
      if (!isUuid(ownerId)) {
        return fail(socket, callback, "Conversa inválida.");
      }
    }

    const { data, error } = await supabase
      .from("support_messages")
      .select(MESSAGE_SELECT)
      .eq("user_id", ownerId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      console.error("Erro ao buscar histórico:", error);
      return fail(socket, callback, "Não foi possível carregar o histórico.");
    }

    ack(callback, {
      ok: true,
      userId: ownerId,
      messages: (data || []).map(formatMessage),
    });
  });

  socket.on("list_conversations", async (payload, callback) => {
    if (typeof payload === "function") {
      callback = payload;
      payload = {};
    }

    if (role !== "admin") {
      return fail(socket, callback, "Acesso restrito a administradores.");
    }

    const { data, error } = await supabase
      .from("support_messages")
      .select(CONVERSATION_SELECT)
      .order("created_at", { ascending: false })
      .limit(2000);

    if (error) {
      console.error("Erro ao listar conversas:", error);
      return fail(socket, callback, "Não foi possível carregar as conversas.");
    }

    const conversations = new Map();

    for (const row of data || []) {
      if (conversations.has(row.user_id)) continue;

      conversations.set(row.user_id, {
        userId: row.user_id,
        roomId: roomFor(row.user_id),
        author: displayName(profileFromRow(row)),
        role: profileFromRow(row)?.role || "user",
        lastMessage: row.content,
        lastMessageAt: row.created_at,
        lastSenderId: row.sender_id,
      });
    }

    ack(callback, { ok: true, conversations: [...conversations.values()] });
  });

  socket.on("send_message", async (payload, callback) => {
    const content = normalizeText(payload?.text);

    if (!content) {
      return fail(socket, callback, "A mensagem não pode ser vazia.");
    }

    if (content.length > MAX_MESSAGE_LENGTH) {
      return fail(
        socket,
        callback,
        `A mensagem deve ter no máximo ${MAX_MESSAGE_LENGTH} caracteres.`,
      );
    }

    const ownerId = ownerFromRoom(payload?.roomId);
    let userId;

    if (role === "user") {
      userId = id;
      if (payload?.roomId && ownerId !== id) {
        return fail(socket, callback, "Você só pode enviar para a sua conversa.");
      }
    } else {
      if (!isUuid(ownerId)) {
        return fail(socket, callback, "Conversa inválida.");
      }

      const { data: owner, error: ownerError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", ownerId)
        .maybeSingle();

      if (ownerError || !owner) {
        return fail(socket, callback, "Conversa não encontrada.");
      }

      userId = ownerId;
    }

    const { data, error } = await supabase
      .from("support_messages")
      .insert({
        user_id: userId,
        sender_id: id,
        content,
      })
      .select(MESSAGE_SELECT)
      .single();

    if (error) {
      console.error("Erro ao salvar mensagem:", error);
      return fail(socket, callback, "Não foi possível enviar a mensagem.");
    }

    const message = formatMessage(data);

    io.to(roomFor(userId)).emit("receive_message", message);
    io.to(ADMIN_ROOM).emit("admin_room_message", message);

    ack(callback, { ok: true, message });
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

server.listen(PORT, () => {
  console.log(`Servidor de suporte rodando na porta ${PORT}`);
  console.log(`Origens permitidas: ${allowedOrigins.join(", ")}`);
});
