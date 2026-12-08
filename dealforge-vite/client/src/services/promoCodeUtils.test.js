import assert from "node:assert/strict";
import test from "node:test";
import {
  canManagePromo,
  filterPromoCodesByCreator,
  getPromoStatus,
  getPromoStatusLabel,
  isGlobalPromo,
  summarizePromoCodes,
} from "./promoCodeUtils.js";

const NOW = new Date("2026-12-07T12:00:00.000Z").getTime();

const promo = (overrides = {}) => ({
  id: 1,
  code: "TESTE10",
  isActive: true,
  expiresAt: null,
  uses: 0,
  maxUses: 10,
  createdBy: "user-a",
  ...overrides,
});

test("status de cupom considera is_active e expires_at", () => {
  assert.equal(getPromoStatus(promo(), NOW), "active");
  assert.equal(
    getPromoStatus(promo({ expiresAt: "2026-12-06T00:00:00.000Z" }), NOW),
    "expired",
  );
  assert.equal(getPromoStatus(promo({ isActive: false }), NOW), "inactive");
  assert.equal(
    getPromoStatus(promo({ expiresAt: "data-invalida" }), NOW),
    "invalid_date",
  );
  assert.equal(getPromoStatus(promo({ isActive: null }), NOW), "unknown");
  assert.equal(getPromoStatusLabel("expired"), "Expirado");
  assert.equal(getPromoStatusLabel("unknown"), "Status desconhecido");
});

test("resumo de cupons soma usos e limites apenas quando numéricos", () => {
  const summary = summarizePromoCodes(
    [
      promo({ id: 1, uses: 3, maxUses: 10 }),
      promo({
        id: 2,
        uses: null,
        maxUses: null,
        expiresAt: "2026-12-01T00:00:00.000Z",
      }),
      promo({ id: 3, uses: "4", maxUses: "20", isActive: false }),
      promo({ id: 4, uses: "invalido", maxUses: 0, expiresAt: "data-invalida" }),
      promo({ id: 5, uses: null, maxUses: null, isActive: null }),
    ],
    NOW,
  );

  assert.equal(summary.total, 5);
  assert.equal(summary.active, 1);
  assert.equal(summary.expired, 1);
  assert.equal(summary.inactive, 1);
  assert.equal(summary.invalidDate, 1);
  assert.equal(summary.unknown, 1);
  assert.equal(summary.totalUses, 7);
  assert.equal(summary.usesReported, 2);
  assert.equal(summary.totalLimit, 30);
  assert.equal(summary.limitsReported, 2);
  assert.equal(summary.usageRate, 7 / 30);
});

test("taxa de uso é nula quando não há limite numérico positivo", () => {
  const summary = summarizePromoCodes(
    [promo({ uses: 2, maxUses: null }), promo({ uses: null, maxUses: 0 })],
    NOW,
  );

  assert.equal(summary.totalLimit, 0);
  assert.equal(summary.usageRate, null);
});

test("taxa de uso considera apenas usos de cupons com limite positivo", () => {
  const summary = summarizePromoCodes(
    [
      promo({ id: 1, uses: 5, maxUses: 10 }),
      promo({ id: 2, uses: 100, maxUses: null }),
    ],
    NOW,
  );

  assert.equal(summary.totalUses, 105);
  assert.equal(summary.usesWithinLimit, 5);
  assert.equal(summary.totalLimit, 10);
  assert.equal(summary.usageRate, 0.5);
});

test("filtro por criador isola códigos de contas diferentes", () => {
  const codes = [
    promo({ id: 1, createdBy: "user-a" }),
    promo({ id: 2, createdBy: "user-b" }),
    promo({ id: 3, created_by: "user-a" }),
    promo({ id: 4, createdBy: null }),
  ];

  const filtered = filterPromoCodesByCreator(codes, "user-a");

  assert.deepEqual(
    filtered.map((item) => item.id),
    [1, 3],
  );
  assert.deepEqual(filterPromoCodesByCreator(codes, null), []);
  assert.deepEqual(filterPromoCodesByCreator(codes, "user-c"), []);
});

test("cupom sem game_id é tratado como global", () => {
  assert.equal(isGlobalPromo({ gameId: null }), true);
  assert.equal(isGlobalPromo({ game_id: null }), true);
  assert.equal(isGlobalPromo({ gameId: "" }), true);
  assert.equal(isGlobalPromo({ gameId: 10 }), false);
  assert.equal(isGlobalPromo({ game_id: 10 }), false);
});

test("permissão de gerenciamento segue admin e propriedade do parceiro", () => {
  const mine = promo({ createdBy: "partner-1" });
  const other = promo({ createdBy: "partner-2" });

  assert.equal(canManagePromo(mine, { userId: "partner-1", role: "partner" }), true);
  assert.equal(canManagePromo(other, { userId: "partner-1", role: "partner" }), false);
  assert.equal(canManagePromo(other, { userId: "partner-1", role: "admin" }), true);
  assert.equal(canManagePromo(mine, { userId: "user-1", role: "user" }), false);
  assert.equal(canManagePromo(mine, { userId: null, role: "partner" }), false);
  assert.equal(canManagePromo(mine), false);
});
