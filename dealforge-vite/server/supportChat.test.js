const assert = require("node:assert/strict");
const test = require("node:test");
const {
  getHistoryPage,
  listConversationsPage,
  parseCursor,
  parsePageSize,
  resolveHistoryOwner,
} = require("./supportChat");
const { registerSupportHandlers } = require("./supportSocketHandlers");

const uuidFor = (number) =>
  `00000000-0000-4000-8000-${Number(number).toString(16).padStart(12, "0")}`;

const compareTupleDesc = (left, right) => {
  const leftTime = left.created_at ?? left.last_message_at;
  const rightTime = right.created_at ?? right.last_message_at;
  const timeDelta = Date.parse(rightTime) - Date.parse(leftTime);
  const leftId = left.id ?? left.last_message_id;
  const rightId = right.id ?? right.last_message_id;
  return timeDelta || Number(rightId) - Number(leftId);
};

function mockRpcFromMessages(messages) {
  const latestByUser = new Map();
  for (const row of messages) {
    const current = latestByUser.get(row.user_id);
    if (!current || compareTupleDesc(row, current) < 0) latestByUser.set(row.user_id, row);
  }
  const summaries = [...latestByUser.values()].sort(compareTupleDesc).map((row) => ({
    user_id: row.user_id,
    last_message_id: row.id,
    last_message: row.content,
    last_message_at: row.created_at,
    last_sender_id: row.sender_id,
    profile_first_name: row.profile_first_name ?? null,
    profile_last_name: row.profile_last_name ?? null,
    profile_role: row.profile_role ?? null,
  }));

  const rpcCalls = [];
  return {
    rpcCalls,
    supabase: {
      async rpc(name, args) {
        rpcCalls.push({ name, args });
        if (name === "admin_list_support_conversations") {
          const afterCursor = summaries.filter((row) => {
            if (!args.p_before_created_at) return true;
            return compareTupleDesc(row, {
              created_at: args.p_before_created_at,
              id: args.p_before_id,
            }) > 0;
          });
          const term = args.p_search?.toLowerCase();
          const filtered = term
            ? afterCursor.filter((row) =>
                `${row.profile_first_name ?? ""} ${row.profile_last_name ?? ""} ${row.last_message}`
                  .toLowerCase()
                  .includes(term),
              )
            : afterCursor;
          return { data: filtered.slice(0, args.p_limit), error: null };
        }

        if (name === "support_get_history_page") {
          const rows = messages
            .filter((row) => row.user_id === args.p_user_id)
            .filter((row) => !args.p_before_created_at || compareTupleDesc(row, {
              created_at: args.p_before_created_at,
              id: args.p_before_id,
            }) > 0)
            .sort(compareTupleDesc)
            .slice(0, args.p_limit);
          return { data: rows, error: null };
        }

        return { data: null, error: { code: "PGRST202", message: "function not found" } };
      },
    },
  };
}

test("a listagem pagina 2.105 conversas agrupadas de 4.210 mensagens sem truncar em 2.000", async () => {
  const messages = [];
  const baseTime = Date.parse("2026-01-01T00:00:00.000Z");
  for (let index = 1; index <= 2105; index += 1) {
    const userId = uuidFor(index);
    const oldTime = new Date(baseTime + index * 2000).toISOString();
    const lastTime = new Date(baseTime + index * 2000 + 1000).toISOString();
    messages.push({
      id: String(index * 2 - 1),
      user_id: userId,
      sender_id: userId,
      content: `antiga-${index}`,
      created_at: oldTime,
      profile_first_name: `Pessoa${index}`,
      profile_role: "user",
    });
    messages.push({
      id: String(index * 2),
      user_id: userId,
      sender_id: userId,
      content: `ultima-${index}`,
      created_at: lastTime,
      profile_first_name: `Pessoa${index}`,
      profile_role: "user",
    });
  }

  const mock = mockRpcFromMessages(messages);
  const collected = [];
  let cursor = null;
  let hasMore = true;
  while (hasMore) {
    const page = await listConversationsPage(mock.supabase, { limit: 50, cursor });
    collected.push(...page.conversations);
    cursor = page.nextCursor;
    hasMore = page.hasMore;
  }

  assert.equal(collected.length, 2105);
  assert.equal(new Set(collected.map((item) => item.userId)).size, 2105);
  assert.ok(collected.every((item) => item.lastMessage.startsWith("ultima-")));
  assert.equal(collected[0].userId, uuidFor(2105));
  assert.ok(mock.rpcCalls.every((call) => call.name === "admin_list_support_conversations"));
});

test("lista trata perfil ausente sem falhar e aceita busca com página/cursor", async () => {
  const row = {
    id: "9",
    user_id: uuidFor(9),
    sender_id: null,
    content: "Mensagem sem perfil",
    created_at: "2026-04-01T12:00:00.123456Z",
  };
  const mock = mockRpcFromMessages([row]);
  const page = await listConversationsPage(mock.supabase, { limit: 1, search: "Mensagem" });

  assert.equal(page.conversations[0].author, "Conta removida");
  assert.equal(page.conversations[0].role, null);
  assert.equal(mock.rpcCalls[0].args.p_search, "Mensagem");
  assert.equal(page.hasMore, false);
});

test("histórico usa keyset estável e não duplica mensagens entre páginas", async () => {
  const userId = uuidFor(42);
  const messages = [1, 2, 3, 4, 5].map((id) => ({
    id: String(id),
    user_id: userId,
    sender_id: id % 2 ? userId : uuidFor(99),
    content: `mensagem-${id}`,
    created_at: `2026-02-01T00:00:0${id}.123456Z`,
    sender_first_name: id % 2 ? "Usuário" : "Admin",
  }));
  const mock = mockRpcFromMessages(messages);
  const first = await getHistoryPage(mock.supabase, { userId, limit: 2 });
  const second = await getHistoryPage(mock.supabase, {
    userId,
    limit: 2,
    cursor: first.nextCursor,
  });

  assert.deepEqual(first.messages.map((item) => item.id), ["4", "5"]);
  assert.deepEqual(second.messages.map((item) => item.id), ["2", "3"]);
  assert.equal(first.hasMore, true);
  assert.equal(second.hasMore, true);
  assert.deepEqual(first.messages.concat(second.messages).map((item) => item.id), ["4", "5", "2", "3"]);
  assert.equal(mock.rpcCalls[1].args.p_before_id, "4");
});

test("limites/cursor são validados e chamadas sem migration têm erro orientativo", async () => {
  assert.throws(() => parsePageSize(0), /limite/i);
  assert.throws(() => parsePageSize(101), /limite/i);
  assert.throws(() => parseCursor({ createdAt: "2026-01-01T00:00:00Z", id: "0" }), /cursor/i);
  assert.throws(() => parseCursor({ createdAt: "inválido", id: "1" }), /cursor/i);

  const missingRpc = { rpc: async () => ({ data: null, error: { code: "PGRST202" } }) };
  await assert.rejects(
    listConversationsPage(missingRpc),
    /002_support_chat_pagination\.sql/,
  );
});

test("resumo em tempo real atualiza conversa, inclui nova e não duplica evento/ack", async () => {
  const { upsertConversationMessage } = await import(
    "../client/src/pages/admin/supportConversationUtils.js"
  );
  const userA = uuidFor(10);
  const userB = uuidFor(11);
  const initial = [{
    userId: userA,
    roomId: `support:${userA}`,
    author: "Pessoa A",
    role: "user",
    lastMessage: "mensagem anterior",
    lastMessageAt: "2026-01-01T10:00:00.000Z",
    lastMessageId: "10",
  }];
  const incoming = {
    id: "12",
    userId: userA,
    roomId: `support:${userA}`,
    author: "Admin",
    conversationAuthor: "Pessoa A",
    conversationRole: "user",
    text: "resposta nova",
    receivedAt: "2026-01-01T10:02:00.000Z",
    senderId: uuidFor(99),
  };

  const firstDelivery = upsertConversationMessage(initial, incoming);
  const duplicateDelivery = upsertConversationMessage(firstDelivery, incoming);
  const withNewConversation = upsertConversationMessage(duplicateDelivery, {
    ...incoming,
    id: "14",
    userId: userB,
    roomId: `support:${userB}`,
    conversationAuthor: "Pessoa B",
    text: "nova conversa",
    receivedAt: "2026-01-01T10:03:00.000Z",
  });

  assert.equal(firstDelivery.length, 1);
  assert.equal(duplicateDelivery.length, 1);
  assert.equal(duplicateDelivery[0].lastMessage, "resposta nova");
  assert.equal(duplicateDelivery[0].author, "Pessoa A");
  assert.equal(withNewConversation.length, 2);
  assert.equal(withNewConversation[0].userId, userB);
});

test("merge do histórico deduplica ack/broadcast por id e mantém ordem cronológica", async () => {
  const { mergeMessages } = await import("../client/src/components/Chat/messageUtils.js");
  const oldMessage = {
    id: "8",
    roomId: `support:${uuidFor(1)}`,
    createdAt: "2026-01-01T10:00:00.000Z",
  };
  const newMessage = {
    id: "9",
    roomId: oldMessage.roomId,
    createdAt: "2026-01-01T10:01:00.000Z",
    text: "enviada",
  };
  const merged = mergeMessages([oldMessage, newMessage], [{ ...newMessage, author: "Servidor" }]);

  assert.deepEqual(merged.map((message) => message.id), ["8", "9"]);
  assert.equal(merged[1].author, "Servidor");
});

function makeSocketHarness(user) {
  const handlers = new Map();
  const outgoing = [];
  const joined = new Set();
  const socket = {
    data: { user },
    on(event, handler) { handlers.set(event, handler); },
    emit(event, payload) { outgoing.push({ event, payload }); },
    join(room) { joined.add(room); },
    leave(room) { joined.delete(room); },
  };
  return { socket, handlers, outgoing, joined };
}

function makeSupportSupabase({ profiles = [], rpcRows = {}, messageId = "900" } = {}) {
  const rpcCalls = [];
  const inserts = [];
  const supabase = {
    rpc: async (name, args) => {
      rpcCalls.push({ name, args });
      return { data: rpcRows[name] ?? [], error: null };
    },
    from(table) {
      if (table === "profiles") {
        let requestedId = null;
        const builder = {
          select() { return builder; },
          eq(column, value) { assert.equal(column, "id"); requestedId = value; return builder; },
          maybeSingle: async () => ({ data: profiles.find((profile) => profile.id === requestedId) ?? null, error: null }),
        };
        return builder;
      }
      if (table === "support_messages") {
        let payload = null;
        const builder = {
          insert(value) { payload = value; inserts.push(value); return builder; },
          select() { return builder; },
          single: async () => ({
            data: {
              ...payload,
              id: messageId,
              created_at: "2026-01-01T10:00:00.123456Z",
              profiles: profiles.find((profile) => profile.id === payload.sender_id) ?? null,
            },
            error: null,
          }),
        };
        return builder;
      }
      throw new Error(`Unexpected table ${table}`);
    },
  };
  return { supabase, rpcCalls, inserts };
}

const runSocketEvent = async (harness, event, payload) => {
  let response;
  await harness.handlers.get(event)(payload, (result) => { response = result; });
  return response;
};

test("Socket handlers mantêm admin, usuário próprio e partner sem acesso administrativo", async () => {
  const adminId = uuidFor(100);
  const userA = uuidFor(1);
  const userB = uuidFor(2);
  const profiles = [
    { id: adminId, first_name: "Admin", role: "admin" },
    { id: userA, first_name: "Pessoa A", role: "user" },
    { id: userB, first_name: "Pessoa B", role: "user" },
  ];
  const rpcRows = {
    admin_list_support_conversations: [{
      user_id: userB,
      last_message_id: "8",
      last_message: "última mensagem",
      last_message_at: "2026-01-01T10:00:00.123456Z",
      last_sender_id: userB,
      profile_first_name: "Pessoa B",
      profile_last_name: null,
      profile_role: "user",
    }],
    support_get_history_page: [{
      id: "8",
      user_id: userB,
      sender_id: userB,
      content: "última mensagem",
      created_at: "2026-01-01T10:00:00.123456Z",
      sender_first_name: "Pessoa B",
      sender_last_name: null,
      sender_role: "user",
    }],
  };
  const database = makeSupportSupabase({ profiles, rpcRows });
  const emitted = [];
  const io = { to: (room) => ({ emit: (event, payload) => emitted.push({ room, event, payload }) }) };

  const admin = makeSocketHarness({ id: adminId, role: "admin", name: "Admin" });
  registerSupportHandlers({ socket: admin.socket, io, supabase: database.supabase });
  const list = await runSocketEvent(admin, "list_conversations", { limit: 10 });
  assert.equal(list.ok, true);
  assert.equal(list.conversations[0].author, "Pessoa B");
  const history = await runSocketEvent(admin, "get_history", { roomId: `support:${userB}` });
  assert.equal(history.ok, true);
  assert.equal(history.messages[0].userId, userB);

  const user = makeSocketHarness({ id: userA, role: "user", name: "Pessoa A" });
  registerSupportHandlers({ socket: user.socket, io, supabase: database.supabase });
  const forbiddenHistory = await runSocketEvent(user, "get_history", { roomId: `support:${userB}` });
  const forbiddenSend = await runSocketEvent(user, "send_message", { roomId: `support:${userB}`, text: "não autorizado" });
  assert.equal(forbiddenHistory.ok, false);
  assert.equal(forbiddenSend.ok, false);
  assert.equal(database.inserts.length, 0);

  const partner = makeSocketHarness({ id: userB, role: "partner", name: "Parceiro" });
  registerSupportHandlers({ socket: partner.socket, io, supabase: database.supabase });
  const forbiddenList = await runSocketEvent(partner, "list_conversations", {});
  assert.equal(forbiddenList.ok, false);
  assert.equal(database.rpcCalls.length, 2);
});

test("mensagem válida mantém ack/broadcast e atualiza resumo do dono da conversa", async () => {
  const adminId = uuidFor(100);
  const userId = uuidFor(20);
  const profiles = [
    { id: adminId, first_name: "Admin", last_name: "Suporte", role: "admin" },
    { id: userId, first_name: "Pessoa", last_name: "Usuária", role: "user" },
  ];
  const database = makeSupportSupabase({ profiles, messageId: "901" });
  const emitted = [];
  const io = { to: (room) => ({ emit: (event, payload) => emitted.push({ room, event, payload }) }) };
  const admin = makeSocketHarness({ id: adminId, role: "admin", name: "Admin Suporte" });
  registerSupportHandlers({ socket: admin.socket, io, supabase: database.supabase });

  const response = await runSocketEvent(admin, "send_message", {
    roomId: `support:${userId}`,
    text: "Resposta de suporte",
  });

  assert.equal(response.ok, true);
  assert.equal(response.message.author, "Admin Suporte");
  assert.equal(database.inserts[0].user_id, userId);
  assert.equal(emitted.find((item) => item.event === "admin_room_message").payload.conversationAuthor, "Pessoa Usuária");
  assert.equal(emitted.some((item) => item.event === "receive_message" && item.room === `support:${userId}`), true);
});

test("autorização de histórico impede que usuário leia sala alheia e bloqueia partner", () => {
  const userA = uuidFor(1);
  const userB = uuidFor(2);
  assert.equal(resolveHistoryOwner({ role: "user", userId: userA, roomId: `support:${userA}` }), userA);
  assert.throws(
    () => resolveHistoryOwner({ role: "user", userId: userA, roomId: `support:${userB}` }),
    /não autorizado/i,
  );
  assert.throws(
    () => resolveHistoryOwner({ role: "partner", userId: userB, roomId: `support:${userA}` }),
    /administradores/i,
  );
  assert.equal(resolveHistoryOwner({ role: "admin", userId: uuidFor(3), roomId: `support:${userB}` }), userB);
});
