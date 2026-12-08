import assert from "node:assert/strict";
import test from "node:test";
import {
  findCartLine,
  getCartLinePlatformId,
  getCartPlatformLabel,
} from "./cartUtils.js";

const cart = [
  { id: 1, game: { id: 10 }, platform_id: 2, quantity: 1 },
  { id: 2, game: { id: 10 }, platform_id: 3, quantity: 2 },
  { id: 3, game: { id: 11 }, platform_id: null, quantity: 1 },
];

test("mesmo jogo em plataformas diferentes não é mesclado", () => {
  assert.equal(
    findCartLine(cart, { gameId: 10, platformId: 2 })?.id,
    1,
  );
  assert.equal(
    findCartLine(cart, { gameId: 10, platformId: 3 })?.id,
    2,
  );
  assert.equal(findCartLine(cart, { gameId: 10, platformId: 4 }), null);
});

test("item explícito tem prioridade para atualizar a linha correta", () => {
  assert.equal(findCartLine(cart, { item: { id: 2 } })?.id, 2);
  assert.equal(
    findCartLine(cart, {
      item: { game: { id: 10 }, platform: { id: 3 } },
    })?.id,
    2,
  );
});

test("plataforma ausente é tratada como desconhecida, não como compatível", () => {
  assert.equal(getCartLinePlatformId({ game_id: 11 }), null);
  assert.equal(getCartLinePlatformId({ platform_id: 0 }), null);
  assert.equal(getCartPlatformLabel({ platform_id: null }), "Sem plataforma");
  assert.equal(
    getCartPlatformLabel({ platform_id: 3 }, [{ id: 3, name: "Linux" }]),
    "Linux",
  );
  assert.equal(
    getCartPlatformLabel({ platform: { name: "Windows" } }),
    "Windows",
  );
});
