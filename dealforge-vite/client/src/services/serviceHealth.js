const RAW_SERVICE_URL =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_SOCKET_URL || "";

const SERVICE_URL = String(RAW_SERVICE_URL).replace(/\/+$/, "");

export const isServiceUrlConfigured = Boolean(SERVICE_URL);

export const getClientEnvironment = () => ({
  mode: import.meta.env.MODE || "unknown",
  production: Boolean(import.meta.env.PROD),
  supabaseUrlConfigured: Boolean(import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKeyConfigured: Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY),
  serviceUrlConfigured: isServiceUrlConfigured,
});

export const getServiceHealth = async ({
  fetchImpl = typeof fetch === "function" ? fetch : null,
  timeoutMs = 6000,
} = {}) => {
  const checkedAt = new Date().toISOString();

  if (!SERVICE_URL) {
    return {
      status: "unconfigured",
      message: "URL do serviço auxiliar não configurada.",
      checkedAt,
    };
  }

  if (!fetchImpl) {
    return {
      status: "error",
      message: "Este ambiente não permite verificar o serviço.",
      checkedAt,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(`${SERVICE_URL}/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        status: "error",
        message: `Serviço respondeu HTTP ${response.status}.`,
        checkedAt,
      };
    }

    const payload = await response.json().catch(() => null);

    if (payload?.status !== "ok") {
      return {
        status: "error",
        message: "Resposta inesperada do serviço auxiliar.",
        checkedAt,
      };
    }

    return {
      status: "ok",
      message: "Serviço auxiliar operacional.",
      checkedAt,
    };
  } catch (error) {
    return {
      status: "error",
      message:
        error?.name === "AbortError"
          ? "Tempo esgotado ao consultar o serviço auxiliar."
          : "Não foi possível conectar ao serviço auxiliar.",
      checkedAt,
    };
  } finally {
    clearTimeout(timeout);
  }
};
