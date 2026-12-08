import assert from "node:assert/strict";
import test from "node:test";
import {
  chooseComparableOffer,
  estimateGroupCosts,
  evaluateCooperativeGame,
} from "./friendGameCompatibility.js";

const platforms = [
  { id: 1, name: "PC" },
  { id: 2, name: "PlayStation" },
  { id: 3, name: "Xbox" },
  { id: 4, name: "Nintendo" },
];

const participant = (platformIds, extra = {}) => ({
  name: "Participante",
  platformIds,
  budget: "",
  ...extra,
});

const game = (overrides = {}) => ({
  id: 100,
  title: "Jogo fictício de teste",
  platformIds: [1, 2, 3],
  multiplayer: {
    supportsOnlineCoop: true,
    supportsLocalCoop: false,
    minPlayers: 2,
    maxPlayers: 4,
    crossplayStatus: "unknown",
    crossplayGroups: [],
    notes: null,
  },
  offers: [],
  ...overrides,
});

const offer = (overrides = {}) => ({
  id: 1,
  isActive: true,
  originalPrice: 20,
  discountedPrice: 10,
  discountPercentage: 50,
  currency: "BRL",
  offerUrl: "https://loja.invalid/jogo",
  affiliateUrl: null,
  expiresAt: null,
  store: { id: 1, name: "Loja de teste" },
  ...overrides,
});

const evaluate = (gameData, group, options = {}) =>
  evaluateCooperativeGame(gameData, group, {
    mode: options.mode ?? "online",
    playerCount: options.playerCount ?? group.length,
    platforms,
  });

test("online aceita participantes que compartilham uma plataforma sem exigir crossplay", () => {
  const result = evaluate(
    game({ multiplayer: { ...game().multiplayer, crossplayStatus: "not_supported" } }),
    [participant([1]), participant([1, 2])],
  );
  assert.equal(result.status, "compatible");
  assert.equal(result.matches[0].compatibilityType, "same_platform");
  assert.deepEqual(result.matches[0].selectedPlatformIds, ["1", "1"]);
});

test("online aceita duas plataformas somente com crossplay explícito no mesmo grupo", () => {
  const result = evaluate(game({ multiplayer: {
    ...game().multiplayer,
    crossplayStatus: "supported",
    crossplayGroups: [[1, 2]],
  } }), [participant([1]), participant([2])]);
  assert.equal(result.status, "compatible");
  assert.equal(result.matches[0].compatibilityType, "registered_crossplay");
  assert.match(result.matches[0].reason, /Crossplay cadastrado/);
});

test("crossplay unknown, not_supported e grupos separados não autorizam combinação", () => {
  const group = [participant([1]), participant([2])];
  const unknown = evaluate(game(), group);
  const unsupported = evaluate(game({ multiplayer: {
    ...game().multiplayer,
    crossplayStatus: "not_supported",
  } }), group);
  const dividedGroups = evaluate(game({ multiplayer: {
    ...game().multiplayer,
    crossplayStatus: "supported",
    crossplayGroups: [[1, 3], [2]],
  } }), group);

  assert.equal(unknown.status, "unknown");
  assert.equal(unknown.eligible, false);
  assert.equal(unsupported.status, "incompatible");
  assert.equal(dividedGroups.status, "incompatible");
  assert.equal(dividedGroups.eligible, false);
});

test("sem metadados ou relação de plataforma não há recomendação positiva", () => {
  const missingMetadata = evaluate(game({ multiplayer: null }), [participant([1]), participant([1])]);
  const missingGamePlatforms = evaluate(game({ platformIds: [] }), [participant([1]), participant([1])]);
  const unavailablePlatform = evaluate(game(), [participant([4]), participant([4])]);

  assert.equal(missingMetadata.status, "unknown");
  assert.equal(missingGamePlatforms.eligible, false);
  assert.equal(unavailablePlatform.eligible, false);
});

test("limites mínimo/máximo de jogadores são respeitados", () => {
  const data = game({ multiplayer: { ...game().multiplayer, minPlayers: 3, maxPlayers: 4 } });
  const twoPlayers = evaluate(data, [participant([1]), participant([1])]);
  const fivePlayers = evaluate(data, Array.from({ length: 5 }, () => participant([1])));
  const mismatchedSession = evaluate(data, [participant([1]), participant([1])], { playerCount: 3 });

  assert.equal(twoPlayers.eligible, false);
  assert.equal(fivePlayers.eligible, false);
  assert.equal(mismatchedSession.eligible, false);
});

test("modos online, local e ambos aplicam suas próprias regras", () => {
  const bothGame = game({ multiplayer: {
    ...game().multiplayer,
    supportsLocalCoop: true,
  } });
  const group = [participant([1]), participant([1, 2])];
  const both = evaluate(bothGame, group, { mode: "both" });
  const local = evaluate(bothGame, group, { mode: "local" });
  const noLocalDevice = evaluate(bothGame, [participant([1]), participant([2])], { mode: "local" });

  assert.deepEqual(both.matches.map((match) => match.mode), ["online", "local"]);
  assert.equal(local.matches[0].compatibilityType, "local_shared_device");
  assert.equal(noLocalDevice.eligible, false);
});

test("coop local-only é aceito, e grupo de crossplay com IDs não cadastrados não confirma compatibilidade", () => {
  const localOnly = game({ multiplayer: {
    ...game().multiplayer,
    supportsOnlineCoop: false,
    supportsLocalCoop: true,
  } });
  const local = evaluate(localOnly, [participant([3]), participant([3])], { mode: "local" });
  const invalidGroup = evaluate(game({ multiplayer: {
    ...game().multiplayer,
    crossplayStatus: "supported",
    crossplayGroups: [[1, 999]],
  } }), [participant([1]), participant([2])]);

  assert.equal(local.eligible, true);
  assert.equal(local.matches[0].mode, "local");
  assert.equal(invalidGroup.eligible, false);
  assert.equal(invalidGroup.status, "unknown");
});

test("participante sem plataforma ou com IDs inválidos não é tratado como compatível", () => {
  const noPlatform = evaluate(game(), [participant([]), participant([1])]);
  const invalidParticipantId = evaluate(game(), [participant(["x", -1]), participant([1])]);
  const invalidGameIds = evaluate(game({ platformIds: [NaN, -4, "bad"] }), [participant([1]), participant([1])]);

  assert.equal(noPlatform.eligible, false);
  assert.equal(invalidParticipantId.eligible, false);
  assert.equal(invalidGameIds.status, "unknown");
});

test("estima cópias online por participante e uma cópia local", () => {
  const group = [participant([1]), participant([1]), participant([1])];
  const matches = [{ mode: "online" }, { mode: "local" }];
  const estimate = estimateGroupCosts({ offers: [offer()], matches, participants: group });

  assert.equal(estimate.offer.price, 10);
  assert.deepEqual(estimate.estimates.map(({ mode, copies, total }) => ({ mode, copies, total })), [
    { mode: "online", copies: 3, total: 30 },
    { mode: "local", copies: 1, total: 10 },
  ]);
  assert.equal(estimate.estimates[1].perParticipant, 10 / 3);
});

test("orçamento individual e total são comparados em BRL e marcados acima do limite", () => {
  const participants = [participant([1], { budget: 8 }), participant([1], { budget: 12 })];
  const estimate = estimateGroupCosts({
    offers: [offer()],
    matches: [{ mode: "online" }, { mode: "local" }],
    participants,
    totalBudget: 15,
  });

  assert.equal(estimate.estimates[0].total, 20);
  assert.equal(estimate.estimates[0].budgetStatus, "over_budget");
  assert.deepEqual(estimate.estimates[0].individualExceeded, [0]);
  assert.equal(estimate.estimates[1].budgetStatus, "within_budget");
});

test("ofertas ausentes, inativas e expiradas são indisponíveis; moedas não são somadas", () => {
  const now = Date.parse("2026-05-01T00:00:00.000Z");
  assert.equal(chooseComparableOffer([], { now }).offer, null);
  assert.equal(chooseComparableOffer([offer({ isActive: false })], { now }).offer, null);
  assert.equal(chooseComparableOffer([offer({ expiresAt: "2026-04-30T23:59:59.000Z" })], { now }).offer, null);

  const noMix = chooseComparableOffer([
    offer({ id: 2, currency: "USD", price: 5 }),
    offer({ id: 3, currency: "EUR", price: 4 }),
  ], { now });
  assert.equal(noMix.offer, null);
  assert.match(noMix.reason, /moedas diferentes/);

  const brlPreferred = chooseComparableOffer([
    offer({ id: 4, currency: "USD", price: 1 }),
    offer({ id: 5, currency: "BRL", price: 30, discountedPrice: null }),
  ], { now });
  assert.equal(brlPreferred.offer.currency, "BRL");
});

test("sem taxa de câmbio não compara oferta estrangeira com orçamento BRL", () => {
  const estimate = estimateGroupCosts({
    offers: [offer({ currency: "USD", originalPrice: 10, discountedPrice: 8 })],
    matches: [{ mode: "online" }],
    participants: [participant([1], { budget: 100 }), participant([1])],
    totalBudget: 200,
  });
  assert.equal(estimate.estimates[0].budgetStatus, "not_comparable");
});
