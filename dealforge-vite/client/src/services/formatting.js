const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

const DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
});

const NUMBER_FORMATTER = new Intl.NumberFormat("pt-BR");

export const parseDate = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const text = String(value).trim();

  // Datas sem horário (YYYY-MM-DD) são interpretadas no fuso local para não
  // exibir o dia anterior em fusos negativos, como o de Brasília.
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? `${text}T00:00:00`
    : value;

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const formatDate = (value, fallback = "Não informada") => {
  const date = parseDate(value);
  return date ? DATE_FORMATTER.format(date) : fallback;
};

export const formatDateTime = (value, fallback = "Não informado") => {
  const date = parseDate(value);
  return date ? DATE_TIME_FORMATTER.format(date) : fallback;
};

export const formatNumber = (value, fallback = "Não informado") => {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? NUMBER_FORMATTER.format(parsed) : fallback;
};

export const formatPercent = (value, fractionDigits = 1, fallback = "Sem dados") => {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return `${parsed.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  })}%`;
};

export const formatCurrency = (value, currency = "BRL", fallback = "Não informado") => {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;

  const code = String(currency || "BRL").toUpperCase();

  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: code,
    }).format(parsed);
  } catch {
    return `${code} ${parsed.toFixed(2)}`;
  }
};

export const formatRelativeTime = (value, now = Date.now()) => {
  const date = parseDate(value);
  if (!date) return "Data inválida";

  const diff = now - date.getTime();

  if (diff < 0) return formatDateTime(date);

  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `há ${days} ${days === 1 ? "dia" : "dias"}`;

  return formatDate(date);
};

export const formatMonthYear = (value = new Date()) => {
  const date = parseDate(value) ?? new Date();
  return date.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
};
