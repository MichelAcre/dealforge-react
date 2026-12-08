import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCsvContent,
  buildCsvFilename,
  escapeCsvCell,
  formatCsvGeneratedAt,
} from "./csvExport.js";

test("células CSV preservam acentos e escapam aspas, delimitadores e quebras de linha", () => {
  assert.equal(escapeCsvCell("Ação"), "Ação");
  assert.equal(escapeCsvCell("Loja; Jogo"), '"Loja; Jogo"');
  assert.equal(escapeCsvCell('Cupom "VIP"'), '"Cupom ""VIP"""');
  assert.equal(escapeCsvCell("Linha 1\nLinha 2"), '"Linha 1\nLinha 2"');
  assert.equal(escapeCsvCell("Sem valor", ";"), "Sem valor");
});

test("células CSV neutralizam fórmulas de planilha", () => {
  assert.equal(escapeCsvCell("=1+1"), "'=1+1");
  assert.equal(escapeCsvCell("+55 11 99999-0000"), "'+55 11 99999-0000");
  assert.equal(escapeCsvCell("-10"), "'-10");
  assert.equal(escapeCsvCell("@usuario"), "'@usuario");
});

test("conteúdo CSV inclui BOM, metadados, cabeçalhos e registros", () => {
  const generatedAt = new Date(2026, 11, 7, 14, 30);
  const content = buildCsvContent({
    reportLabel: "Catálogo de jogos",
    headers: ["Jogo", "Plataformas"],
    rows: [
      ["Ação; Aventura", "PC, PlayStation"],
      ['Jogo "Especial"', "PC"],
    ],
    generatedAt,
  });

  assert.ok(content.startsWith("\uFEFF"));
  assert.ok(content.includes("Relatório;Catálogo de jogos"));
  assert.ok(content.includes("Gerado em;07/12/2026 14:30"));
  assert.ok(content.includes("Registros;2"));
  assert.ok(content.includes("Jogo;Plataformas"));
  assert.ok(content.includes('"Ação; Aventura";PC, PlayStation'));
  assert.ok(content.includes('"Jogo ""Especial""";PC'));
  assert.ok(content.includes("\r\n"));
});

test("CSV vazio mantém cabeçalhos e registros zerados", () => {
  const content = buildCsvContent({
    reportLabel: "Ofertas",
    headers: ["Loja", "Status"],
    rows: [],
    generatedAt: new Date(2026, 0, 2, 9, 5),
  });

  assert.ok(content.includes("Registros;0"));
  assert.ok(content.includes("Loja;Status"));
  assert.ok(!content.includes("undefined"));
  assert.ok(!content.includes("null"));
});

test("nome do arquivo é claro, sem acentos e com data", () => {
  assert.equal(
    buildCsvFilename("catálogo-jogos", new Date(2026, 11, 7)),
    "dealforge-catalogo-jogos-2026-12-07.csv",
  );
  assert.equal(
    buildCsvFilename("", new Date(2026, 0, 2)),
    "dealforge-relatorio-2026-01-02.csv",
  );
});

test("data de geração inválida não quebra a exportação", () => {
  assert.equal(formatCsvGeneratedAt("data-invalida"), "Data inválida");
  assert.match(
    buildCsvContent({
      reportLabel: "Teste",
      headers: ["Coluna"],
      rows: [["Valor"]],
      generatedAt: "data-invalida",
    }),
    /Gerado em;Data inválida/,
  );
});
