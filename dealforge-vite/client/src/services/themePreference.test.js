import assert from "node:assert/strict";
import test from "node:test";
import {
  DENSITIES,
  DENSITY_STORAGE_PREFIX,
  DEFAULT_DENSITY,
  DEFAULT_THEME,
  THEMES,
  THEME_STORAGE_PREFIX,
  loadDensity,
  loadTheme,
  preferenceStorageKey,
  saveDensity,
  saveTheme,
} from "./themePreference.js";

const createStorage = () => {
  const values = new Map();

  return {
    values,
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
};

test("tema é salvo por usuário e sobrevive a um recarregamento", () => {
  const storage = createStorage();

  assert.equal(loadTheme("user-a", storage), DEFAULT_THEME);
  assert.equal(saveTheme("user-a", "light", storage), true);
  assert.equal(storage.getItem("dealforge:theme:user-a"), "light");
  assert.equal(loadTheme("user-a", storage), "light");

  // Simula reload: uma nova leitura usa apenas o storage, sem estado em memória.
  assert.equal(loadTheme("user-a", storage), "light");
});

test("preferência de um usuário não vaza para outra conta", () => {
  const storage = createStorage();

  saveTheme("user-a", "light", storage);
  saveDensity("user-a", "compact", storage);

  assert.equal(loadTheme("user-b", storage), DEFAULT_THEME);
  assert.equal(loadDensity("user-b", storage), DEFAULT_DENSITY);

  saveTheme("user-b", "dark", storage);
  saveDensity("user-b", "normal", storage);

  assert.equal(loadTheme("user-a", storage), "light");
  assert.equal(loadDensity("user-a", storage), "compact");
  assert.equal(loadTheme("user-b", storage), "dark");
  assert.equal(loadDensity("user-b", storage), "normal");
});

test("preferência geral é usada apenas quando não há sessão", () => {
  const storage = createStorage();

  saveTheme(null, "light", storage);
  saveDensity(null, "compact", storage);

  assert.equal(loadTheme(null, storage), "light");
  assert.equal(loadDensity(null, storage), "compact");

  // A escolha de uma conta não é lida como preferência de outra conta.
  saveTheme("user-a", "dark", storage);
  assert.equal(loadTheme("user-b", storage), DEFAULT_THEME);
});

test("valores inválidos no storage caem no padrão", () => {
  const storage = createStorage();

  storage.setItem("dealforge:theme:user-a", "neon");
  storage.setItem("dealforge:density:user-a", "gigante");

  assert.equal(loadTheme("user-a", storage), DEFAULT_THEME);
  assert.equal(loadDensity("user-a", storage), DEFAULT_DENSITY);
  assert.equal(saveTheme("user-a", "neon", storage), false);
  assert.equal(saveDensity("user-a", "gigante", storage), false);
});

test("falha de acesso ao storage não quebra a aplicação", () => {
  const brokenStorage = {
    getItem: () => {
      throw new Error("storage bloqueado");
    },
    setItem: () => {
      throw new Error("storage bloqueado");
    },
  };

  assert.equal(loadTheme("user-a", brokenStorage), DEFAULT_THEME);
  assert.equal(loadDensity("user-a", brokenStorage), DEFAULT_DENSITY);
  assert.equal(saveTheme("user-a", "light", brokenStorage), false);
  assert.equal(saveDensity("user-a", "compact", brokenStorage), false);
});

test("constantes de preferência expõem apenas valores suportados", () => {
  assert.deepEqual([...THEMES], ["light", "dark"]);
  assert.deepEqual([...DENSITIES], ["normal", "compact"]);
  assert.equal(preferenceStorageKey(THEME_STORAGE_PREFIX, "user-a"), "dealforge:theme:user-a");
  assert.equal(preferenceStorageKey(DENSITY_STORAGE_PREFIX, null), "dealforge:density");
});
