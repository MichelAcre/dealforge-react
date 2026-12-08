const express = require("express");

const ALLOWED_ROLES = new Set(["user", "partner", "admin"]);
const PROFILE_FIELDS =
  "id, first_name, last_name, profile_image_url, role, created_at, updated_at";
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MAX_SEARCH_LENGTH = 120;
const MAX_PAGE = 1_000_000;
const MAX_PER_PAGE = 100;
const DEFAULT_PER_PAGE = 10;
const PROFILE_CHUNK_SIZE = 100;
const AUTH_SCAN_PAGE_SIZE = 1000;
const MAX_AUTH_SCAN_PAGES = 20;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isUuid = (value) =>
  typeof value === "string" && UUID_PATTERN.test(value);

const trimmedString = (value) =>
  typeof value === "string" ? value.trim() : null;

const parsePositiveInt = (value, fallback, max) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
};

const parseRoleFilter = (value) => {
  if (value === undefined) return "";
  if (typeof value !== "string") return null;
  const role = value.trim().toLowerCase();
  if (!role) return "";
  return ALLOWED_ROLES.has(role) ? role : null;
};

const normalizeSearch = (value) => {
  if (value === undefined) return "";
  if (typeof value !== "string") return null;
  return value.trim().toLowerCase();
};

const publicProfile = (profile) => ({
  id: profile?.id ?? null,
  first_name: profile?.first_name ?? null,
  last_name: profile?.last_name ?? null,
  role: profile?.role ?? null,
  profile_image_url: profile?.profile_image_url ?? null,
  created_at: profile?.created_at ?? null,
  updated_at: profile?.updated_at ?? null,
});

const publicAuthUser = (user, profile) => ({
  ...publicProfile(profile),
  id: user.id,
  email: user.email ?? null,
  auth_created_at: user.created_at ?? null,
  auth_updated_at: user.updated_at ?? null,
  has_profile: Boolean(profile),
});

const fullName = (user) =>
  [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim();

const matchesSearch = (user, term) => {
  if (!term) return true;

  return [user.id, user.email, user.first_name, user.last_name, fullName(user)]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(term));
};

const isNotFoundAuthError = (error) => {
  const code = String(error?.code || "").toLowerCase();
  return Number(error?.status) === 404 || code.includes("not_found");
};

const isEmailConflict = (error) => {
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();

  return (
    code.includes("email_exists") ||
    code.includes("user_already_exists") ||
    (message.includes("email") &&
      /already|exists|registered|duplicate/.test(message))
  );
};

async function fetchProfilesByIds(supabase, ids) {
  const profilesById = new Map();

  for (let index = 0; index < ids.length; index += PROFILE_CHUNK_SIZE) {
    const chunk = ids.slice(index, index + PROFILE_CHUNK_SIZE);
    const { data, error } = await supabase
      .from("profiles")
      .select(PROFILE_FIELDS)
      .in("id", chunk);

    if (error) {
      return { error };
    }

    for (const profile of data || []) {
      profilesById.set(profile.id, profile);
    }
  }

  return { profilesById };
}

async function listAllAuthUsers(supabase) {
  const users = [];
  let page = 1;

  while (page <= MAX_AUTH_SCAN_PAGES) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: AUTH_SCAN_PAGE_SIZE,
    });

    if (error) {
      return { error };
    }

    const batch = Array.isArray(data?.users) ? data.users : [];
    users.push(...batch);

    const lastPage = Number(data?.lastPage);
    const reachedLastPage = Number.isFinite(lastPage) && page >= lastPage;
    const reachedShortPage = batch.length < AUTH_SCAN_PAGE_SIZE;

    if (reachedLastPage || reachedShortPage) {
      return { users };
    }

    page += 1;
  }

  return { error: new Error("AUTH_SCAN_LIMIT") };
}

function createAdminUsersRouter({ supabase }) {
  const router = express.Router();

  router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  const authenticateAdmin = async (req, res, next) => {
    const header = req.get("authorization") || "";
    const match = /^Bearer\s+(.+)$/i.exec(header);
    const token = match?.[1]?.trim();

    if (!token) {
      return res.status(401).json({ error: "Autenticação necessária." });
    }

    try {
      const { data, error } = await supabase.auth.getUser(token);

      if (error || !data?.user) {
        return res.status(401).json({ error: "Sessão inválida ou expirada." });
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        console.error(
          "Falha ao consultar perfil administrativo:",
          profileError.code || profileError.message,
        );
        return res
          .status(500)
          .json({ error: "Não foi possível validar as permissões." });
      }

      if (!profile) {
        return res.status(403).json({ error: "Perfil não encontrado." });
      }

      if (profile.role !== "admin") {
        return res
          .status(403)
          .json({ error: "Acesso restrito a administradores." });
      }

      req.adminAuth = { user: data.user, profile };
      return next();
    } catch (error) {
      console.error(
        "Falha ao autenticar requisição administrativa:",
        error?.message || error,
      );
      return res
        .status(500)
        .json({ error: "Não foi possível validar a sessão." });
    }
  };

  router.use(authenticateAdmin);

  router.get("/users", async (req, res) => {
    const page = parsePositiveInt(req.query.page, 1, MAX_PAGE);
    const perPage = parsePositiveInt(
      req.query.perPage,
      DEFAULT_PER_PAGE,
      MAX_PER_PAGE,
    );
    const search = normalizeSearch(req.query.search);
    const role = parseRoleFilter(req.query.role);

    if (search === null) {
      return res.status(400).json({ error: "Busca inválida." });
    }

    if (search.length > MAX_SEARCH_LENGTH) {
      return res.status(400).json({
        error: `A busca deve ter no máximo ${MAX_SEARCH_LENGTH} caracteres.`,
      });
    }

    if (role === null) {
      return res.status(400).json({ error: "Papel de filtro inválido." });
    }

    const hasFilters = Boolean(search) || Boolean(role);

    try {
      if (!hasFilters) {
        const { data, error } = await supabase.auth.admin.listUsers({
          page,
          perPage,
        });

        if (error) {
          console.error("Falha ao listar usuários do Auth:", error.message);
          return res
            .status(502)
            .json({ error: "Não foi possível listar as contas." });
        }

        const authUsers = Array.isArray(data?.users) ? data.users : [];
        const ids = authUsers.map((user) => user.id).filter(isUuid);
        const { profilesById, error: profileError } = await fetchProfilesByIds(
          supabase,
          ids,
        );

        if (profileError) {
          console.error(
            "Falha ao combinar usuários com profiles:",
            profileError.code || profileError.message,
          );
          return res
            .status(500)
            .json({ error: "Não foi possível carregar os perfis." });
        }

        return res.json({
          users: authUsers.map((user) =>
            publicAuthUser(user, profilesById.get(user.id)),
          ),
          pagination: {
            page,
            perPage,
            total: Number.isFinite(data?.total) ? data.total : null,
            lastPage: Number.isFinite(data?.lastPage) ? data.lastPage : null,
          },
        });
      }

      const { users: authUsers, error: scanError } =
        await listAllAuthUsers(supabase);

      if (scanError) {
        if (scanError.message === "AUTH_SCAN_LIMIT") {
          return res.status(422).json({
            error:
              "A busca atingiu o limite de contas analisadas. Refine o termo ou o filtro de papel.",
          });
        }

        console.error(
          "Falha ao listar usuários do Auth para busca:",
          scanError.message,
        );
        return res
          .status(502)
          .json({ error: "Não foi possível listar as contas." });
      }

      const ids = authUsers.map((user) => user.id).filter(isUuid);
      const { profilesById, error: profileError } = await fetchProfilesByIds(
        supabase,
        ids,
      );

      if (profileError) {
        console.error(
          "Falha ao carregar perfis para busca:",
          profileError.code || profileError.message,
        );
        return res
          .status(500)
          .json({ error: "Não foi possível carregar os perfis." });
      }

      const filtered = authUsers
        .map((user) => publicAuthUser(user, profilesById.get(user.id)))
        .filter(
          (user) =>
            (!role || user.role === role) && matchesSearch(user, search),
        );

      const total = filtered.length;
      const lastPage = Math.max(1, Math.ceil(total / perPage));
      const start = (page - 1) * perPage;

      return res.json({
        users: filtered.slice(start, start + perPage),
        pagination: { page, perPage, total, lastPage },
      });
    } catch (error) {
      console.error(
        "Falha inesperada ao listar usuários:",
        error?.message || error,
      );
      return res
        .status(500)
        .json({ error: "Não foi possível listar as contas." });
    }
  });

  router.patch("/users/:id", async (req, res) => {
    const { id } = req.params;

    if (!isUuid(id)) {
      return res.status(400).json({ error: "Identificador inválido." });
    }

    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({ error: "Payload inválido." });
    }

    const allowedKeys = new Set(["first_name", "last_name", "email", "role"]);
    const unknownKeys = Object.keys(req.body).filter(
      (key) => !allowedKeys.has(key),
    );

    if (unknownKeys.length > 0) {
      return res.status(400).json({ error: "Campos não permitidos no payload." });
    }

    const profileUpdate = {};
    let email = null;

    if (Object.prototype.hasOwnProperty.call(req.body, "first_name")) {
      const firstName = trimmedString(req.body.first_name);
      if (!firstName || firstName.length > MAX_NAME_LENGTH) {
        return res.status(400).json({ error: "Nome inválido." });
      }
      profileUpdate.first_name = firstName;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "last_name")) {
      const lastName = trimmedString(req.body.last_name);
      if (lastName === null || lastName.length > MAX_NAME_LENGTH) {
        return res.status(400).json({ error: "Sobrenome inválido." });
      }
      profileUpdate.last_name = lastName;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "role")) {
      if (!ALLOWED_ROLES.has(req.body.role)) {
        return res.status(400).json({ error: "Papel inválido." });
      }
      profileUpdate.role = req.body.role;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "email")) {
      email = trimmedString(req.body.email);
      if (
        !email ||
        email.length > MAX_EMAIL_LENGTH ||
        !EMAIL_PATTERN.test(email)
      ) {
        return res.status(400).json({ error: "E-mail inválido." });
      }
    }

    if (Object.keys(profileUpdate).length === 0 && !email) {
      return res.status(400).json({ error: "Nenhum campo para atualizar." });
    }

    try {
      const { data: authData, error: authError } =
        await supabase.auth.admin.getUserById(id);

      if (authError) {
        if (isNotFoundAuthError(authError)) {
          return res.status(404).json({ error: "Usuário não encontrado." });
        }
        console.error("Falha ao consultar usuário do Auth:", authError.message);
        return res
          .status(502)
          .json({ error: "Não foi possível consultar a conta." });
      }

      if (!authData?.user) {
        return res.status(404).json({ error: "Usuário não encontrado." });
      }

      const { data: targetProfile, error: targetError } = await supabase
        .from("profiles")
        .select(PROFILE_FIELDS)
        .eq("id", id)
        .maybeSingle();

      if (targetError) {
        console.error(
          "Falha ao consultar perfil do usuário:",
          targetError.code || targetError.message,
        );
        return res
          .status(500)
          .json({ error: "Não foi possível consultar o perfil." });
      }

      if (!targetProfile) {
        return res.status(409).json({
          error:
            "A conta não possui perfil correspondente. A edição foi bloqueada para evitar inconsistência.",
        });
      }

      if (
        id === req.adminAuth.user.id &&
        profileUpdate.role &&
        profileUpdate.role !== "admin"
      ) {
        return res.status(409).json({
          error: "O administrador atual não pode rebaixar o próprio papel.",
        });
      }

      if (
        targetProfile.role === "admin" &&
        profileUpdate.role &&
        profileUpdate.role !== "admin"
      ) {
        const { count, error: countError } = await supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin");

        if (countError) {
          console.error(
            "Falha ao contar administradores:",
            countError.code || countError.message,
          );
          return res
            .status(500)
            .json({ error: "Não foi possível validar os administradores." });
        }

        if ((count ?? 0) <= 1) {
          return res.status(409).json({
            error: "O último administrador não pode ser rebaixado.",
          });
        }
      }

      const profileChanged = Object.keys(profileUpdate).length > 0;
      let updatedProfile = targetProfile;

      if (profileChanged) {
        const { data: profile, error: updateError } = await supabase
          .from("profiles")
          .update(profileUpdate)
          .eq("id", id)
          .select(PROFILE_FIELDS)
          .single();

        if (updateError) {
          console.error(
            "Falha ao atualizar perfil:",
            updateError.code || updateError.message,
          );
          return res
            .status(500)
            .json({ error: "Não foi possível atualizar o perfil." });
        }

        updatedProfile = profile;
      }

      const currentEmail = (authData.user.email || "").toLowerCase();
      const nextEmail = email ? email.toLowerCase() : currentEmail;
      let emailUpdate = "unchanged";
      let emailConfirmationRequired = false;
      let updatedAuth = null;

      if (email && nextEmail !== currentEmail) {
        const { data: authResult, error: emailError } =
          await supabase.auth.admin.updateUserById(id, { email });

        if (emailError) {
          if (isEmailConflict(emailError)) {
            return res.status(409).json({
              error:
                "Este e-mail já está em uso por outra conta. O e-mail não foi alterado.",
              partial: profileChanged,
              profile: publicProfile(updatedProfile),
            });
          }

          console.error("Falha ao atualizar e-mail:", emailError.message);
          return res.status(502).json({
            error:
              "Os dados do perfil foram atualizados, mas o e-mail não pôde ser alterado. Recarregue os dados e tente novamente.",
            partial: profileChanged,
            profile: publicProfile(updatedProfile),
          });
        }

        updatedAuth = authResult;
        emailUpdate = "requested";
        emailConfirmationRequired = !authResult?.user?.email_confirmed_at;
      }

      return res.json({
        message:
          emailUpdate === "requested"
            ? emailConfirmationRequired
              ? "Perfil atualizado. A alteração de e-mail foi solicitada e só será efetivada após a confirmação."
              : "Perfil atualizado e e-mail alterado."
            : "Perfil atualizado.",
        profile: publicProfile(updatedProfile),
        email:
          emailUpdate === "requested"
            ? (updatedAuth?.user?.email ?? email)
            : authData.user.email,
        email_update: emailUpdate,
        email_confirmation_required: emailConfirmationRequired,
        profile_updated: profileChanged,
      });
    } catch (error) {
      console.error(
        "Falha inesperada ao atualizar usuário:",
        error?.message || error,
      );
      return res
        .status(500)
        .json({ error: "Não foi possível atualizar a conta." });
    }
  });

  router.delete("/users/:id", async (req, res) => {
    const { id } = req.params;

    if (!isUuid(id)) {
      return res.status(400).json({ error: "Identificador inválido." });
    }

    if (id === req.adminAuth.user.id) {
      return res
        .status(409)
        .json({ error: "O administrador atual não pode excluir a própria conta." });
    }

    try {
      const { data: authData, error: authError } =
        await supabase.auth.admin.getUserById(id);

      if (authError) {
        if (isNotFoundAuthError(authError)) {
          return res.status(404).json({ error: "Usuário não encontrado." });
        }
        console.error("Falha ao consultar usuário do Auth:", authError.message);
        return res
          .status(502)
          .json({ error: "Não foi possível consultar a conta." });
      }

      if (!authData?.user) {
        return res.status(404).json({ error: "Usuário não encontrado." });
      }

      const { data: targetProfile, error: targetError } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("id", id)
        .maybeSingle();

      if (targetError) {
        console.error(
          "Falha ao consultar perfil do usuário:",
          targetError.code || targetError.message,
        );
        return res
          .status(500)
          .json({ error: "Não foi possível consultar o perfil." });
      }

      if (!targetProfile) {
        return res.status(409).json({
          error:
            "A conta não possui perfil correspondente. A exclusão foi bloqueada para evitar inconsistência.",
        });
      }

      if (targetProfile.role === "admin") {
        const { count, error: countError } = await supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin");

        if (countError) {
          console.error(
            "Falha ao contar administradores:",
            countError.code || countError.message,
          );
          return res
            .status(500)
            .json({ error: "Não foi possível validar os administradores." });
        }

        if ((count ?? 0) <= 1) {
          return res.status(409).json({
            error: "O último administrador não pode ser excluído.",
          });
        }
      }

      const { error: deleteError } = await supabase.auth.admin.deleteUser(id);

      if (deleteError) {
        console.error("Falha ao excluir usuário do Auth:", deleteError.message);
        return res.status(502).json({
          error:
            "Não foi possível excluir a conta. Verifique se existem dados vinculados ao perfil.",
        });
      }

      const { data: remainingProfile, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", id)
        .maybeSingle();

      if (checkError) {
        console.error(
          "Falha ao verificar perfil após exclusão:",
          checkError.code || checkError.message,
        );
        return res.json({
          ok: true,
          profile_check: "unknown",
          warning:
            "Conta removida do Auth, mas não foi possível verificar se o perfil remanescente foi excluído.",
        });
      }

      return res.json({
        ok: true,
        profile_still_exists: Boolean(remainingProfile),
        warning: remainingProfile
          ? "A conta foi removida do Auth, mas o perfil ainda existe. Verifique a política/trigger de exclusão no banco."
          : null,
      });
    } catch (error) {
      console.error(
        "Falha inesperada ao excluir usuário:",
        error?.message || error,
      );
      return res
        .status(500)
        .json({ error: "Não foi possível excluir a conta." });
    }
  });

  return router;
}

module.exports = { createAdminUsersRouter };
