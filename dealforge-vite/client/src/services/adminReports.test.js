import assert from "node:assert/strict";
import test from "node:test";
import {
  REPORT_DEFINITIONS,
  buildGamesReport,
  buildOffersReport,
  buildPlatformReport,
  buildPromoCodesReport,
  buildReport,
  buildStoreRankingReport,
  getMissingReportDatasets,
  getReportDefinition,
} from "./adminReports.js";

const NOW = new Date("2026-12-07T12:00:00.000Z").getTime();

const platform = (id, name) => ({ id, name });

const game = (id, { active = true, platforms = [], title = null } = {}) => ({
  id,
  title: title ?? `Jogo ${id}`,
  is_active: active,
  created_at: "2026-12-01T10:00:00.000Z",
  game_platforms: platforms.map((item) => ({
    platform_id: item.id,
    platforms: item,
  })),
});

const offer = (
  id,
  {
    active = true,
    expiresAt = null,
    discount = 20,
    store = { id: 1, name: "Loja A" },
    gameTitle = "Jogo 1",
  } = {},
) => ({
  id,
  game_id: 1,
  store_id: store.id,
  is_active: active,
  expires_at: expiresAt,
  discount_percentage: discount,
  original_price: 199.9,
  discounted_price: 159.92,
  currency: "BRL",
  games: { id: 1, title: gameTitle },
  stores: store,
});

const promo = (overrides = {}) => ({
  id: 1,
  code: "TESTE20",
  discount_percentage: 20,
  used_count: 5,
  max_uses: 10,
  is_active: true,
  expires_at: null,
  games: { id: 1, title: "Jogo 1" },
  ...overrides,
});

test("relatório de jogos lista plataformas e não presume status ausente", () => {
  const report = buildGamesReport([
    game(2, {
      title: "Zeta",
      active: false,
      platforms: [platform(1, "PC")],
    }),
    game(1, {
      title: "Alfa",
      platforms: [platform(1, "PC"), platform(2, "PlayStation")],
    }),
    { id: 3, title: "Sem status", is_active: null, game_platforms: [] },
  ]);

  assert.equal(report.id, "games");
  assert.deepEqual(
    report.rows.map((row) => ({ title: row.title, status: row.status })),
    [
      { title: "Alfa", status: "Ativo" },
      { title: "Sem status", status: "Não informado" },
      { title: "Zeta", status: "Inativo" },
    ],
  );
  assert.equal(report.rows[0].platforms, "PC, PlayStation");
  assert.equal(report.rows[2].platforms, "PC");
});

test("relatório de ofertas usa loja, jogo, preço e status calculado", () => {
  const report = buildOffersReport(
    [
      offer(1, { discount: 25 }),
      offer(2, {
        active: false,
        discount: 10,
        store: { id: 2, name: "Loja B" },
      }),
      offer(3, {
        expiresAt: "2026-12-01T00:00:00.000Z",
        store: { id: 3, name: "Loja C" },
      }),
    ],
    NOW,
  );

  assert.deepEqual(
    report.rows.map((row) => ({
      store: row.store,
      status: row.status,
      discount: row.discount,
    })),
    [
      { store: "Loja A", status: "Ativa", discount: "25%" },
      { store: "Loja B", status: "Inativa", discount: "10%" },
      { store: "Loja C", status: "Expirada", discount: "20%" },
    ],
  );
  assert.equal(report.rows[0].originalPrice, "R$\u00A0199,90");
  assert.equal(report.rows[0].discountedPrice, "R$\u00A0159,92");
  assert.equal(report.rows[0].currency, "BRL");
});

test("relatório de cupons calcula taxa de uso e trata valores ausentes", () => {
  const report = buildPromoCodesReport(
    [
      promo(),
      promo({ id: 2, code: "SEMUSO", used_count: null, max_uses: null }),
      promo({ id: 3, code: "INVALIDO", used_count: "x", max_uses: 0 }),
    ],
    NOW,
  );

  assert.equal(report.rows[0].usageRate, "50%");
  assert.equal(report.rows[1].uses, "Não informado");
  assert.equal(report.rows[1].limit, "Não informado");
  assert.equal(report.rows[1].usageRate, "—");
  assert.equal(report.rows[2].usageRate, "—");
});

test("ranking de lojas inclui lojas sem ofertas e não representa vendas", () => {
  const report = buildStoreRankingReport(
    [
      { id: 1, name: "Loja A" },
      { id: 2, name: "Loja B" },
      { id: 3, name: "Loja Sem Ofertas" },
    ],
    [
      offer(1, { store: { id: 1, name: "Loja A" } }),
      offer(2, { store: { id: 1, name: "Loja A" }, gameTitle: "Jogo 2" }),
      offer(3, { store: { id: 2, name: "Loja B" }, active: false }),
    ],
    NOW,
  );

  assert.deepEqual(
    report.rows.map((row) => ({
      store: row.store,
      active: row.activeOffers,
      total: row.totalOffers,
      games: row.distinctGames,
    })),
    [
      { store: "Loja A", active: "2", total: "2", games: "1" },
      { store: "Loja B", active: "0", total: "1", games: "1" },
      { store: "Loja Sem Ofertas", active: "0", total: "0", games: "0" },
    ],
  );
  assert.match(report.note, /não representa vendas/i);
});

test("relatório de plataformas usa apenas jogos ativos", () => {
  const report = buildPlatformReport([
    game(1, {
      platforms: [platform(1, "PC"), platform(2, "PlayStation")],
    }),
    game(2, { platforms: [platform(1, "PC")] }),
    game(3, { active: false, platforms: [platform(1, "PC")] }),
  ]);

  assert.deepEqual(
    report.rows.map((row) => ({
      platform: row.platform,
      games: row.activeGames,
      percentage: row.percentage,
    })),
    [
      { platform: "PC", games: "2", percentage: "100%" },
      { platform: "PlayStation", games: "1", percentage: "50%" },
    ],
  );
});

test("seleção de relatório tem fallback e datasets obrigatórios", () => {
  assert.equal(getReportDefinition("inexistente").id, REPORT_DEFINITIONS[0].id);
  assert.deepEqual(getMissingReportDatasets("stores", { offers: "erro" }), [
    "offers",
  ]);
  assert.deepEqual(getMissingReportDatasets("games", {}), []);
  assert.equal(buildReport("games", { games: [] }).rows.length, 0);
});

test("relatórios vazios informam ausência de registros sem inventar linhas", () => {
  assert.equal(buildGamesReport([]).rows.length, 0);
  assert.equal(buildOffersReport([], NOW).rows.length, 0);
  assert.equal(buildPromoCodesReport([], NOW).rows.length, 0);
  assert.equal(buildStoreRankingReport([], [], NOW).rows.length, 0);
  assert.equal(buildPlatformReport([]).rows.length, 0);
  assert.match(buildOffersReport([], NOW).emptyMessage, /Nenhuma oferta/);
});
