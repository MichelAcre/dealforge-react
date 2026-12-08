export const THEME_STORAGE_PREFIX = "dealforge:theme";
export const DENSITY_STORAGE_PREFIX = "dealforge:density";

export const THEMES = Object.freeze(["light", "dark"]);
export const DENSITIES = Object.freeze(["normal", "compact"]);

export const DEFAULT_THEME = "dark";
export const DEFAULT_DENSITY = "normal";

const getSafeStorage = (storage) => {
  if (storage !== undefined) return storage;

  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};

export const preferenceStorageKey = (prefix, userId = null) =>
  userId ? `${prefix}:${userId}` : prefix;

export const readStoredPreference = ({
  prefix,
  userId = null,
  allowedValues,
  fallback,
  storage,
}) => {
  const target = getSafeStorage(storage);

  if (!target) return fallback;

  try {
    const value = target.getItem(preferenceStorageKey(prefix, userId));
    return allowedValues.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
};

export const writeStoredPreference = ({
  prefix,
  userId = null,
  value,
  storage,
}) => {
  const target = getSafeStorage(storage);

  if (!target) return false;

  try {
    target.setItem(preferenceStorageKey(prefix, userId), value);

    // Espelha a última escolha na chave geral para reduzir o flash visual
    // antes de a sessão ser carregada. A leitura por usuário continua isolada.
    if (userId) {
      target.setItem(prefix, value);
    }

    return true;
  } catch {
    return false;
  }
};

export const loadTheme = (userId = null, storage) =>
  readStoredPreference({
    prefix: THEME_STORAGE_PREFIX,
    userId,
    allowedValues: THEMES,
    fallback: DEFAULT_THEME,
    storage,
  });

export const saveTheme = (userId = null, theme, storage) => {
  if (!THEMES.includes(theme)) return false;

  return writeStoredPreference({
    prefix: THEME_STORAGE_PREFIX,
    userId,
    value: theme,
    storage,
  });
};

export const loadDensity = (userId = null, storage) =>
  readStoredPreference({
    prefix: DENSITY_STORAGE_PREFIX,
    userId,
    allowedValues: DENSITIES,
    fallback: DEFAULT_DENSITY,
    storage,
  });

export const saveDensity = (userId = null, density, storage) => {
  if (!DENSITIES.includes(density)) return false;

  return writeStoredPreference({
    prefix: DENSITY_STORAGE_PREFIX,
    userId,
    value: density,
    storage,
  });
};
