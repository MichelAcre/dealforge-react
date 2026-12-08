require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { createClient } = require("@supabase/supabase-js");
const { createAdminUsersRouter } = require("./adminUsers");
const {
  ROOM_PREFIX,
  ADMIN_ROOM,
  registerSupportHandlers,
} = require("./supportSocketHandlers");

const app = express();
const server = http.createServer(app);

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PORT = Number(process.env.PORT) || 3001;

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

app.disable("x-powered-by");

const applyHttpCors = (req, res, next) => {
  const origin = req.get("origin");

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
  }

  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Max-Age", "600");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  return next();
};

app.use(applyHttpCors);
app.use(express.json({ limit: "32kb" }));
app.use("/api/admin", createAdminUsersRouter({ supabase }));

const io = new Server(server, {
  cors: { origin: allowedOrigins, credentials: true },
});

const roomFor = (userId) => `${ROOM_PREFIX}${userId}`;

const displayName = (profile, fallback = "Consumidor") =>
  [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim() ||
  fallback;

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

  if (role === "admin") socket.join(ADMIN_ROOM);
  else socket.join(roomFor(id));

  registerSupportHandlers({ socket, io, supabase });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Rota não encontrada." });
});

app.use((error, _req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({ error: "JSON inválido." });
  }

  if (error?.type === "entity.too.large") {
    return res.status(413).json({ error: "Payload muito grande." });
  }

  console.error("Erro HTTP não tratado:", error?.message || error);
  return res.status(500).json({ error: "Erro interno do servidor." });
});

server.listen(PORT, () => {
  console.log(`Servidor de suporte rodando na porta ${PORT}`);
  console.log(`Origens permitidas: ${allowedOrigins.join(", ")}`);
});
