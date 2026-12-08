import assert from "node:assert/strict";
import test from "node:test";
import {
  formatCurrency,
  formatDate,
  parseDate,
} from "./formatting.js";

test("datas sem horário são exibidas no mesmo dia informado", () => {
  const parsed = parseDate("2026-12-07");

  assert.ok(parsed instanceof Date);
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 11);
  assert.equal(parsed.getDate(), 7);
  assert.equal(formatDate("2026-12-07"), "07/12/2026");
});

test("datas inválidas usam o texto de fallback", () => {
  assert.equal(formatDate("data-invalida", "Data inválida"), "Data inválida");
  assert.equal(parseDate(""), null);
});

test("moeda é formatada em pt-BR com o código informado", () => {
  const formatted = formatCurrency(1234.5, "BRL");

  assert.match(formatted, /R\$/);
  assert.match(formatted, /1\.234,50/);
});
