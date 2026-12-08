import { supabase } from "../lib/supabaseClient";

const SERVER_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_SOCKET_URL ||
  "http://localhost:3001"
).replace(/\/+$/, "");

export class AdminUsersApiError extends Error {
  constructor(message, { status = 0, payload = null } = {}) {
    super(message);
    this.name = "AdminUsersApiError";
    this.status = status;
    this.payload = payload;
  }
}

const request = async (path, options = {}) => {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new AdminUsersApiError(
      "Não foi possível validar sua sessão. Entre novamente.",
      { status: 401 },
    );
  }

  const token = data.session?.access_token;

  if (!token) {
    throw new AdminUsersApiError(
      "Sua sessão expirou. Entre novamente para continuar.",
      { status: 401 },
    );
  }

  let response;

  try {
    response = await fetch(`${SERVER_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (fetchError) {
    if (fetchError?.name === "AbortError") {
      throw fetchError;
    }

    throw new AdminUsersApiError(
      "Não foi possível conectar ao servidor. Verifique se ele está em execução.",
    );
  }

  const text = await response.text();
  let payload = null;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const fallback =
      response.status === 401
        ? "Sua sessão expirou. Entre novamente para continuar."
        : response.status === 403
          ? "Você não tem permissão para gerenciar usuários."
          : "Não foi possível concluir a operação.";

    throw new AdminUsersApiError(payload?.error || fallback, {
      status: response.status,
      payload,
    });
  }

  return payload;
};

export const adminUsersService = {
  list: ({ page = 1, perPage = 10, search = "", role = "", signal } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      perPage: String(perPage),
    });

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (role) {
      params.set("role", role);
    }

    return request(`/api/admin/users?${params.toString()}`, { signal });
  },

  update: (id, data) =>
    request(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  remove: (id) =>
    request(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};
