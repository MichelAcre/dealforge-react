import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import {
  DEFAULT_DENSITY,
  DEFAULT_THEME,
  DENSITIES,
  THEMES,
  loadDensity,
  loadTheme,
  saveDensity,
  saveTheme,
} from "../services/themePreference";

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const { user, loading } = useAuth();
  const userId = loading ? null : (user?.id ?? null);

  // Alterações feitas nesta sessão também valem se o localStorage estiver
  // bloqueado. A leitura por usuário continua sendo a fonte ao trocar de conta.
  const [memoryPreferences, setMemoryPreferences] = useState(null);

  const storedPreferences = useMemo(
    () => ({
      theme: loadTheme(userId),
      density: loadDensity(userId),
    }),
    [userId],
  );

  const preferences =
    memoryPreferences && memoryPreferences.userId === userId
      ? memoryPreferences
      : storedPreferences;

  const theme = THEMES.includes(preferences.theme)
    ? preferences.theme
    : DEFAULT_THEME;
  const density = DENSITIES.includes(preferences.density)
    ? preferences.density
    : DEFAULT_DENSITY;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-density", density);
  }, [density]);

  const setTheme = useCallback(
    (nextTheme) => {
      if (!THEMES.includes(nextTheme)) return;
      saveTheme(userId, nextTheme);
      setMemoryPreferences({ userId, theme: nextTheme, density });
    },
    [density, userId],
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  const setDensity = useCallback(
    (nextDensity) => {
      if (!DENSITIES.includes(nextDensity)) return;
      saveDensity(userId, nextDensity);
      setMemoryPreferences({ userId, theme, density: nextDensity });
    },
    [theme, userId],
  );

  const toggleDensity = useCallback(() => {
    setDensity(density === "compact" ? "normal" : "compact");
  }, [density, setDensity]);

  const value = useMemo(
    () => ({
      theme,
      density,
      setTheme,
      toggleTheme,
      setDensity,
      toggleDensity,
    }),
    [density, setDensity, setTheme, theme, toggleDensity, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

// O hook e o provider compartilham o mesmo contexto; separá-los não melhora
// o fast refresh desta aplicação.
// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme deve ser usado dentro de ThemeProvider.");
  }

  return context;
};
