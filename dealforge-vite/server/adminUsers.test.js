const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const test = require("node:test");
const express = require("express");
const { createAdminUsersRouter } = require("./adminUsers");

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const PARTNER_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";
const SECOND_ADMIN_ID = "44444444-4444-4444-8444-444444444444";
const ORPHAN_ID = "55555555-5555-4555-8555-555555555555";

const NOW = "2026-01-01T12:00:00.000Z";

const baseAuthUsers = () => [
  {
    id: ADMIN_ID,
    email: "admin@example.com",
    created_at: NOW,
    updated_at: NOW,
    email_confirmed_at: NOW,
  },
  {
    id: PARTNER_ID,
    email: "parceiro@example.com",
    created_at: NOW,
    updated_at: NOW,
    email_confirmed_at: NOW,
  },
  {
    id: USER_ID,
    email: "alice@example.com",
    created_at: NOW,
    updated_at: NOW,
    email_confirmed_at: NOW,
  },
  {
    id: SECOND_ADMIN_ID,
    email: "bruno@example.com",
    created_at: NOW,
    updated_at: NOW,
    email_confirmed_at: NOW,
  },
  {
    id: ORPHAN_ID,
    email: "semperfil@example.com",
    created_at: NOW,
    updated_at: NOW,
    email_confirmed_at: NOW,
  },
];

const baseProfiles = () => [
  {
    id: ADMIN_ID,
    first_name: "Ana",
    last_name: "Admin",
    profile_image_url: null,
    role: "admin",
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: PARTNER_ID,
    first_name: "Paulo",
    last_name: "Parceiro",
    profile_image_url: null,
    role: "partner",
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: USER_ID,
    first_name: "Alice",
    last_name: "Usuária",
    profile_image_url: null,
    role: "user",
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: SECOND_ADMIN_ID,
    first_name: "Bruno",
    last_name: "Admin",
    profile_image_url: null,
    role: "admin",
    created_at: NOW,
    updated_at: NOW,
  },
];

const tokens = {
  "admin-token": ADMIN_ID,
  "partner-token": PARTNER_ID,
  "user-token": USER_ID,
};

function createProfileQuery(state) {
  const query = {
    action: null,
    filters: [],
    updatePayload: null,
    mode: null,
    count: null,
    head: false,
  };

  const applyFilters = (row) =>
    query.filters.every((filter) => {
      if (filter.type === "eq") {
        return row[filter.column] === filter.value;
      }

      if (filter.type === "in") {
        return filter.values.includes(row[filter.column]);
      }

      return true;
    });

  const execute = () => {
    const matching = state.profiles.filter(applyFilters);

    if (query.action === "update") {
      const updated = [];

      state.profiles = state.profiles.map((profile) => {
        if (!applyFilters(profile)) return profile;

        const next = {
          ...profile,
          ...query.updatePayload,
          updated_at: new Date().toISOString(),
        };
        updated.push(next);
        return next;
      });

      if (query.mode === "single") {
        return {
          data: updated[0] ?? null,
          error: updated[0]
            ? null
            : { code: "PGRST116", message: "not found" },
        };
      }

      return { data: updated, error: null };
    }

    if (query.head && query.count) {
      let count = matching.length;

      if (
        state.adminCountOverride !== null &&
        query.filters.some(
          (filter) => filter.column === "role" && filter.value === "admin",
        )
      ) {
        count = state.adminCountOverride;
      }

      return { data: null, count, error: null };
    }

    if (query.mode === "maybeSingle" || query.mode === "single") {
      return { data: matching[0] ?? null, error: null };
    }

    return { data: matching, error: null };
  };

  const builder = {
    select(_fields, options = {}) {
      if (query.action !== "update") {
        query.action = "select";
        query.count = options.count ?? null;
        query.head = Boolean(options.head);
      }
      return builder;
    },
    update(payload) {
      query.action = "update";
      query.updatePayload = payload;
      return builder;
    },
    eq(column, value) {
      query.filters.push({ type: "eq", column, value });
      return builder;
    },
    in(column, values) {
      query.filters.push({ type: "in", column, values });
      return builder;
    },
    maybeSingle() {
      query.mode = "maybeSingle";
      return builder;
    },
    single() {
      query.mode = "single";
      return builder;
    },
    then(resolve, reject) {
      try {
        resolve(execute());
      } catch (error) {
        reject(error);
      }
    },
  };

  return builder;
}

function createMockSupabase(options = {}) {
  const state = {
    authUsers: baseAuthUsers(),
    profiles: baseProfiles(),
    listCalls: [],
    adminCountOverride: options.adminCountOverride ?? null,
    cascadeProfiles: options.cascadeProfiles ?? true,
    emailUpdateError: options.emailUpdateError ?? null,
    deleteError: options.deleteError ?? null,
  };

  const getUser = async (token) => {
    const userId = tokens[token];
    const user = state.authUsers.find((entry) => entry.id === userId);

    if (!user) {
      return {
        data: { user: null },
        error: { status: 401, message: "invalid token" },
      };
    }

    return { data: { user }, error: null };
  };

  const admin = {
    async listUsers({ page = 1, perPage = 50 } = {}) {
      state.listCalls.push({ page, perPage });

      const total = state.authUsers.length;
      const lastPage = Math.max(1, Math.ceil(total / perPage));
      const start = (page - 1) * perPage;

      return {
        data: {
          users: state.authUsers.slice(start, start + perPage),
          total,
          lastPage,
        },
        error: null,
      };
    },

    async getUserById(id) {
      const user = state.authUsers.find((entry) => entry.id === id);

      if (!user) {
        return {
          data: { user: null },
          error: {
            status: 404,
            code: "user_not_found",
            message: "User not found",
          },
        };
      }

      return { data: { user }, error: null };
    },

    async updateUserById(id, attributes) {
      if (state.emailUpdateError) {
        return { data: { user: null }, error: state.emailUpdateError };
      }

      const index = state.authUsers.findIndex((entry) => entry.id === id);

      if (index === -1) {
        return {
          data: { user: null },
          error: { status: 404, message: "not found" },
        };
      }

      const current = state.authUsers[index];
      const next = {
        ...current,
        ...attributes,
        updated_at: new Date().toISOString(),
      };

      if (attributes.email && attributes.email !== current.email) {
        next.email_confirmed_at = null;
      }

      state.authUsers[index] = next;
      return { data: { user: next }, error: null };
    },

    async deleteUser(id) {
      if (state.deleteError) {
        return { error: state.deleteError };
      }

      state.authUsers = state.authUsers.filter((entry) => entry.id !== id);

      if (state.cascadeProfiles) {
        state.profiles = state.profiles.filter((entry) => entry.id !== id);
      }

      return { error: null };
    },
  };

  return {
    state,
    supabase: {
      auth: { getUser, admin },
      from(table) {
        assert.equal(table, "profiles");
        return createProfileQuery(state);
      },
    },
  };
}

async function startApi(supabase) {
  const app = express();
  app.use(express.json());
  app.use("/api/admin", createAdminUsersRouter({ supabase }));
  app.use((error, _req, res, _next) => {
    res.status(400).json({ error: "JSON inválido." });
  });

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();

  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

async function apiRequest(api, path, { method = "GET", token, body } = {}) {
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${api.url}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();

  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  };
}

const withApi = async (options, run) => {
  const mock = createMockSupabase(options);
  const api = await startApi(mock.supabase);

  try {
    await run({ api, state: mock.state });
  } finally {
    await api.close();
  }
};

test("GET /users sem token responde 401", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(api, "/api/admin/users");
    assert.equal(response.status, 401);
  });
});

test("GET /users com token de usuário comum responde 403", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(api, "/api/admin/users", {
      token: "user-token",
    });
    assert.equal(response.status, 403);
  });
});

test("GET /users com token de parceiro responde 403", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(api, "/api/admin/users", {
      token: "partner-token",
    });
    assert.equal(response.status, 403);
  });
});

test("GET /users pagina contas do Auth e combina profiles", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(
      api,
      "/api/admin/users?page=1&perPage=2",
      { token: "admin-token" },
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.users.length, 2);
    assert.equal(response.body.pagination.total, 5);
    assert.equal(response.body.pagination.lastPage, 3);
    assert.equal(response.body.users[0].has_profile, true);
  });
});

test("GET /users retorna a última página", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(
      api,
      "/api/admin/users?page=3&perPage=2",
      { token: "admin-token" },
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.users.length, 1);
    assert.equal(response.body.users[0].id, ORPHAN_ID);
    assert.equal(response.body.users[0].has_profile, false);
  });
});

test("GET /users busca por nome, e-mail e UUID", async () => {
  await withApi({}, async ({ api }) => {
    const byName = await apiRequest(
      api,
      "/api/admin/users?search=alice",
      { token: "admin-token" },
    );
    assert.equal(byName.status, 200);
    assert.equal(byName.body.users.length, 1);
    assert.equal(byName.body.users[0].id, USER_ID);

    const byEmail = await apiRequest(
      api,
      "/api/admin/users?search=bruno%40example.com",
      { token: "admin-token" },
    );
    assert.equal(byEmail.body.users.length, 1);
    assert.equal(byEmail.body.users[0].id, SECOND_ADMIN_ID);

    const byUuid = await apiRequest(
      api,
      "/api/admin/users?search=5555",
      { token: "admin-token" },
    );
    assert.equal(byUuid.body.users.length, 1);
    assert.equal(byUuid.body.users[0].id, ORPHAN_ID);
  });
});

test("GET /users busca em todas as páginas do Auth", async () => {
  await withApi({}, async ({ api, state }) => {
    for (let index = 0; index < 1000; index += 1) {
      const id = randomUUID();

      state.authUsers.push({
        id,
        email: `extra-${index}@example.com`,
        created_at: NOW,
        updated_at: NOW,
        email_confirmed_at: NOW,
      });
      state.profiles.push({
        id,
        first_name: "Extra",
        last_name: `Conta ${index}`,
        profile_image_url: null,
        role: "user",
        created_at: NOW,
        updated_at: NOW,
      });
    }

    const targetId = randomUUID();

    state.authUsers.push({
      id: targetId,
      email: "alvo@example.com",
      created_at: NOW,
      updated_at: NOW,
      email_confirmed_at: NOW,
    });
    state.profiles.push({
      id: targetId,
      first_name: "Alvo",
      last_name: "Encontrado",
      profile_image_url: null,
      role: "user",
      created_at: NOW,
      updated_at: NOW,
    });

    const response = await apiRequest(
      api,
      "/api/admin/users?search=alvo",
      { token: "admin-token" },
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.users.length, 1);
    assert.equal(response.body.users[0].id, targetId);
  });
});

test("GET /users filtra por papel e rejeita papel inválido", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(
      api,
      "/api/admin/users?role=partner",
      { token: "admin-token" },
    );
    assert.equal(response.status, 200);
    assert.equal(response.body.users.length, 1);
    assert.equal(response.body.users[0].role, "partner");

    const invalid = await apiRequest(
      api,
      "/api/admin/users?role=owner",
      { token: "admin-token" },
    );
    assert.equal(invalid.status, 400);
  });
});

test("GET /users rejeita busca excessivamente longa", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(
      api,
      `/api/admin/users?search=${"a".repeat(121)}`,
      { token: "admin-token" },
    );
    assert.equal(response.status, 400);
  });
});

test("PATCH /users rejeita UUID, campos, e-mail e papel inválidos", async () => {
  await withApi({}, async ({ api }) => {
    const invalidId = await apiRequest(api, "/api/admin/users/abc", {
      method: "PATCH",
      token: "admin-token",
      body: { first_name: "Teste" },
    });
    assert.equal(invalidId.status, 400);

    const unknownField = await apiRequest(
      api,
      `/api/admin/users/${USER_ID}`,
      {
        method: "PATCH",
        token: "admin-token",
        body: { password: "segredo" },
      },
    );
    assert.equal(unknownField.status, 400);

    const invalidEmail = await apiRequest(
      api,
      `/api/admin/users/${USER_ID}`,
      {
        method: "PATCH",
        token: "admin-token",
        body: { email: "sem-arroba" },
      },
    );
    assert.equal(invalidEmail.status, 400);

    const invalidRole = await apiRequest(
      api,
      `/api/admin/users/${USER_ID}`,
      {
        method: "PATCH",
        token: "admin-token",
        body: { role: "owner" },
      },
    );
    assert.equal(invalidRole.status, 400);
  });
});

test("PATCH /users impede o admin de rebaixar o próprio papel", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(
      api,
      `/api/admin/users/${ADMIN_ID}`,
      {
        method: "PATCH",
        token: "admin-token",
        body: { role: "user" },
      },
    );

    assert.equal(response.status, 409);
  });
});

test("PATCH /users impede rebaixar o último administrador", async () => {
  await withApi({ adminCountOverride: 1 }, async ({ api }) => {
    const response = await apiRequest(
      api,
      `/api/admin/users/${SECOND_ADMIN_ID}`,
      {
        method: "PATCH",
        token: "admin-token",
        body: { role: "user" },
      },
    );

    assert.equal(response.status, 409);
  });
});

test("PATCH /users atualiza nome e papel e recusa conta sem perfil", async () => {
  await withApi({}, async ({ api, state }) => {
    const response = await apiRequest(
      api,
      `/api/admin/users/${USER_ID}`,
      {
        method: "PATCH",
        token: "admin-token",
        body: { first_name: "Alicia", last_name: "Souza", role: "partner" },
      },
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.profile.first_name, "Alicia");
    assert.equal(response.body.profile.role, "partner");
    assert.equal(
      state.profiles.find((profile) => profile.id === USER_ID).role,
      "partner",
    );

    const orphan = await apiRequest(
      api,
      `/api/admin/users/${ORPHAN_ID}`,
      {
        method: "PATCH",
        token: "admin-token",
        body: { first_name: "Sem Perfil" },
      },
    );
    assert.equal(orphan.status, 409);
  });
});

test("PATCH /users informa falha parcial quando o e-mail já está em uso", async () => {
  await withApi(
    {
      emailUpdateError: {
        status: 422,
        code: "email_exists",
        message: "A user with this email address has already been registered",
      },
    },
    async ({ api, state }) => {
      const response = await apiRequest(
        api,
        `/api/admin/users/${USER_ID}`,
        {
          method: "PATCH",
          token: "admin-token",
          body: { first_name: "Alicia", email: "admin@example.com" },
        },
      );

      assert.equal(response.status, 409);
      assert.equal(response.body.partial, true);
      assert.equal(
        state.profiles.find((profile) => profile.id === USER_ID).first_name,
        "Alicia",
      );
    },
  );
});

test("PATCH /users reporta quando o e-mail aguarda confirmação", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(
      api,
      `/api/admin/users/${USER_ID}`,
      {
        method: "PATCH",
        token: "admin-token",
        body: { email: "alice.nova@example.com" },
      },
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.email_update, "requested");
    assert.equal(response.body.email_confirmation_required, true);
    assert.match(response.body.message, /confirma/i);
  });
});

test("PATCH /users responde 404 para conta inexistente", async () => {
  await withApi({}, async ({ api }) => {
    const response = await apiRequest(
      api,
      "/api/admin/users/99999999-9999-4999-8999-999999999999",
      {
        method: "PATCH",
        token: "admin-token",
        body: { first_name: "Fantasma" },
      },
    );

    assert.equal(response.status, 404);
  });
});

test("DELETE /users impede autoexclusão e exclusão do último admin", async () => {
  await withApi({}, async ({ api }) => {
    const self = await apiRequest(api, `/api/admin/users/${ADMIN_ID}`, {
      method: "DELETE",
      token: "admin-token",
    });
    assert.equal(self.status, 409);
  });

  await withApi({ adminCountOverride: 1 }, async ({ api }) => {
    const lastAdmin = await apiRequest(
      api,
      `/api/admin/users/${SECOND_ADMIN_ID}`,
      { method: "DELETE", token: "admin-token" },
    );
    assert.equal(lastAdmin.status, 409);
  });
});

test("DELETE /users remove a conta e informa se o perfil permaneceu", async () => {
  await withApi({}, async ({ api, state }) => {
    const response = await apiRequest(api, `/api/admin/users/${USER_ID}`, {
      method: "DELETE",
      token: "admin-token",
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.profile_still_exists, false);
    assert.equal(
      state.authUsers.some((entry) => entry.id === USER_ID),
      false,
    );
  });

  await withApi({ cascadeProfiles: false }, async ({ api, state }) => {
    const response = await apiRequest(api, `/api/admin/users/${USER_ID}`, {
      method: "DELETE",
      token: "admin-token",
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.profile_still_exists, true);
    assert.match(response.body.warning, /perfil ainda existe/i);
    assert.equal(
      state.profiles.some((profile) => profile.id === USER_ID),
      true,
    );
  });
});

test("DELETE /users bloqueia conta sem perfil e retorna 404 para desconhecida", async () => {
  await withApi({}, async ({ api }) => {
    const orphan = await apiRequest(api, `/api/admin/users/${ORPHAN_ID}`, {
      method: "DELETE",
      token: "admin-token",
    });
    assert.equal(orphan.status, 409);

    const missing = await apiRequest(
      api,
      "/api/admin/users/99999999-9999-4999-8999-999999999999",
      { method: "DELETE", token: "admin-token" },
    );
    assert.equal(missing.status, 404);
  });
});
