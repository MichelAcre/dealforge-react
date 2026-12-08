const DEFAULT_DELIMITER = ";";

const pad = (value) => String(value).padStart(2, "0");

const neutralizeFormula = (text) =>
  /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;

export const escapeCsvCell = (value, delimiter = DEFAULT_DELIMITER) => {
  const text = value === null || value === undefined ? "" : String(value);
  const safeText = neutralizeFormula(text);
  const mustQuote =
    safeText.includes('"') ||
    safeText.includes(delimiter) ||
    /[\r\n]/.test(safeText);

  return mustQuote ? `"${safeText.replace(/"/g, '""')}"` : safeText;
};

export const formatCsvGeneratedAt = (value = new Date()) => {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "Data inválida";

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

export const buildCsvContent = ({
  reportLabel,
  headers,
  rows,
  generatedAt = new Date(),
  delimiter = DEFAULT_DELIMITER,
}) => {
  const safeHeaders = Array.isArray(headers) ? headers : [];
  const safeRows = Array.isArray(rows) ? rows : [];

  const metadataRows = [
    ["Relatório", reportLabel ?? "Relatório"],
    ["Gerado em", formatCsvGeneratedAt(generatedAt)],
    ["Registros", String(safeRows.length)],
    [],
  ];

  const lines = [...metadataRows, safeHeaders, ...safeRows].map((row) =>
    row.map((cell) => escapeCsvCell(cell, delimiter)).join(delimiter),
  );

  return `\uFEFF${lines.join("\r\n")}`;
};

export const buildCsvFilename = (slug, date = new Date()) => {
  const parsedDate = date instanceof Date ? date : new Date(date);
  const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  const safeSlug =
    String(slug || "relatorio")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "relatorio";

  return `dealforge-${safeSlug}-${safeDate.getFullYear()}-${pad(
    safeDate.getMonth() + 1,
  )}-${pad(safeDate.getDate())}.csv`;
};

export const downloadCsv = (content, filename) => {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return false;
  }

  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(objectUrl);
  return true;
};
