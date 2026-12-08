import assert from "node:assert/strict";
import test from "node:test";
import {
  aggregatePlatformDistribution,
  aggregateTopStores,
  averageDiscount,
  buildRecentActivity,
  getOfferStatus,
  summarizeGames,
  summarizeOffers,
} from "./dashboardMetrics.js";
import {
  buildAdminDashboard,
  flattenGamePlatforms,
  summarizeProfiles,
} from "./adminDashboard.js";

const NOW = new Date("2026-12-07T12:00:00.000Z").getTime();

const platform = (id, name) => ({ id, name });

const game = (id, { active = true, platforms = [], createdAt = null } = {}) => ({
  id,
  title: `Jogo ${id}`,
  is_active: active,
  created_at: createdAt ?? `2026-12-0${id}T10:00:00.000Z`,
  game_platforms: platforms.map((item) => ({
    platform_id: item.id,
    platforms: item,
  })),
});

const store = (id, name) => ({ id, name });

const offer = (
  id,
  {
    active = true,
    expiresAt = null,
    discount = 10,
    storeInfo = store(1, "Loja A"),
    gameId = 1,
    gameTitle = "Jogo 1",
    createdAt = `2026-12-0${id}T11:00:00.000Z`,
  } = {},
) => ({
  id,
  game_id: gameId,
  store_id: storeInfo.id,
  is_active: active,
  expires_at: expiresAt,
  discount_percentage: discount,
  currency: "BRL",
  created_at: createdAt,
  games: { id: gameId, title: gameTitle },
  stores: storeInfo,
});

const promo = (id, overrides = {}) => ({
  id,
  code: `PROMO${id}`,
  is_active: true,
  expires_at: null,
  used_count: 0,
  max_uses: 10,
  discount_percentage: 10,
  created_at: `2026-12-0${id}T12:00:00.000Z`,
  games: { id: 1, title: "Jogo 1" },
  ...overrides,
});

test("status de oferta considera is_active, expires_at e datas inválidas", () => {
  assert.equal(getOfferStatus(offer(1), NOW), "active");
  assert.equal(
    getOfferStatus(offer(1, { expiresAt: "2026-12-01T00:00:00.000Z" }), NOW),
    "expired",
  );
  assert.equal(getOfferStatus(offer(1, { active: false }), NOW), "inactive");
  assert.equal(
    getOfferStatus(offer(1, { expiresAt: "invalida" }), NOW),
    "invalid_date",
  );
  assert.equal(getOfferStatus(offer(1, { active: null }), NOW), "unknown");
});

test("resumo do catálogo separa jogos ativos, inativos e sem status", () => {
  assert.deepEqual(
    summarizeGames([
      game(1),
      game(2, { active: false }),
      game(3),
      game(4, { active: null }),
    ]),
    { total: 4, active: 2, inactive: 1, unknown: 1 },
  );
});

test("resumo de ofertas e desconto médio ignoram expiradas e valores inválidos", () => {
  const offers = [
    offer(1, { discount: 20 }),
    offer(2, { discount: 40 }),
    offer(3, { discount: 80, expiresAt: "2026-12-01T00:00:00.000Z" }),
    offer(4, { discount: 200, expiresAt: "invalida" }),
    offer(5, { discount: null }),
    offer(6, { active: false, discount: 30 }),
    offer(7, { active: null, discount: 50 }),
  ];

  const summary = summarizeOffers(offers, NOW);
  assert.equal(summary.total, 7);
  assert.equal(summary.active, 3);
  assert.equal(summary.expired, 1);
  assert.equal(summary.inactive, 1);
  assert.equal(summary.invalidDate, 1);
  assert.equal(summary.unknown, 1);

  const average = averageDiscount(offers, NOW);
  assert.equal(average.sampleSize, 2);
  assert.equal(average.average, 30);
});

test("ranking de lojas usa somente ofertas ativas e conta jogos distintos", () => {
  const stores = aggregateTopStores(
    [
      offer(1, { storeInfo: store(1, "Loja A"), gameId: 10 }),
      offer(2, { storeInfo: store(1, "Loja A"), gameId: 11 }),
      offer(3, { storeInfo: store(2, "Loja B"), gameId: 10 }),
      offer(4, {
        storeInfo: store(2, "Loja B"),
        gameId: 12,
        expiresAt: "2026-12-01T00:00:00.000Z",
      }),
      offer(5, { storeInfo: store(3, "Loja C"), gameId: 13, active: false }),
    ],
    NOW,
  );

  assert.deepEqual(
    stores.map((item) => ({
      name: item.storeName,
      active: item.activeOffers,
      games: item.distinctGames,
    })),
    [
      { name: "Loja A", active: 2, games: 2 },
      { name: "Loja B", active: 1, games: 1 },
    ],
  );
});

test("distribuição por plataforma usa somente jogos ativos", () => {
  const games = [
    game(1, { platforms: [platform(1, "PC"), platform(2, "PlayStation")] }),
    game(2, { platforms: [platform(1, "PC")] }),
    game(3, { active: false, platforms: [platform(1, "PC")] }),
  ];

  const distribution = aggregatePlatformDistribution(
    flattenGamePlatforms(games),
  );

  assert.deepEqual(
    distribution.map((item) => ({
      name: item.platformName,
      games: item.gameCount,
      percentage: item.percentage,
    })),
    [
      { name: "PC", games: 2, percentage: 100 },
      { name: "PlayStation", games: 1, percentage: 50 },
    ],
  );
});

test("atividade recente combina fontes reais e ordena por data", () => {
  const activity = buildRecentActivity(
    {
      games: [
        game(1, { createdAt: "2026-12-01T10:00:00.000Z" }),
        game(2, { createdAt: "2026-12-05T10:00:00.000Z" }),
      ],
      offers: [
        offer(1, { createdAt: "2026-12-04T10:00:00.000Z" }),
      ],
      promos: [
        promo(1, { created_at: "2026-12-03T10:00:00.000Z" }),
      ],
      profiles: [
        {
          id: "p1",
          first_name: "Ana",
          last_name: "Silva",
          created_at: "2026-12-02T10:00:00.000Z",
        },
      ],
    },
    3,
  );

  assert.equal(activity.length, 3);
  assert.equal(activity[0].title, "Jogo cadastrado: Jogo 2");
  assert.equal(activity[1].title, "Oferta cadastrada: Jogo 1");
  assert.equal(activity[2].title, "Cupom criado: PROMO1");
});

test("perfis são classificados por papel", () => {
  assert.deepEqual(
    summarizeProfiles([
      { role: "user" },
      { role: "user" },
      { role: "partner" },
      { role: "admin" },
      { role: null },
    ]),
    { total: 5, users: 2, partners: 1, admins: 1, unknown: 1 },
  );
});

test("dashboard separa consultas indisponíveis de resultados vazios", () => {
  const empty = buildAdminDashboard(
    {
      games: [],
      offers: [],
      profiles: [],
      promoCodes: [],
      stores: [],
    },
    NOW,
  );

  assert.deepEqual(empty.games, {
    total: 0,
    active: 0,
    inactive: 0,
    unknown: 0,
  });
  assert.equal(empty.offers.unknown, 0);
  assert.equal(empty.promoCodes.unknown, 0);
  assert.equal(empty.averageDiscount.sampleSize, 0);
  assert.deepEqual(empty.platformDistribution, []);
  assert.deepEqual(empty.recentActivity, []);
  assert.equal(empty.recentActivityPartial, false);

  const unavailable = buildAdminDashboard(
    {
      games: null,
      offers: null,
      profiles: null,
      promoCodes: null,
      stores: null,
    },
    NOW,
  );

  assert.equal(unavailable.games, null);
  assert.equal(unavailable.offers, null);
  assert.equal(unavailable.profiles, null);
  assert.equal(unavailable.promoCodes, null);
  assert.equal(unavailable.stores, null);
  assert.equal(unavailable.averageDiscount, null);
  assert.equal(unavailable.topStores, null);
  assert.equal(unavailable.platformDistribution, null);
  assert.equal(unavailable.recentActivity, null);

  const partial = buildAdminDashboard({ games: [game(1)] }, NOW);
  assert.equal(partial.recentActivityPartial, true);
  assert.equal(partial.offers, null);
});
