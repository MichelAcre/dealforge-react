import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthContext";
import { useBadges } from "./BadgesContext";
import { findCartLine } from "../services/cartUtils";

const CartContext = createContext();

const CART_FULL_SELECT =
  "id, user_id, game_id, platform_id, quantity, created_at, updated_at, games (*), platforms (id, name)";
const CART_LEGACY_SELECT =
  "id, user_id, game_id, quantity, created_at, updated_at, games (*)";

const isMissingPlatformSchema = (error) => {
  if (!error) return false;
  const code = String(error.code ?? "");
  const message = String(error.message ?? "");

  return (
    code === "42703" ||
    code === "PGRST204" ||
    (/platform/i.test(message) &&
      /(column|schema|relationship|does not exist|not found)/i.test(message))
  );
};

const mapPlatform = (value) =>
  Array.isArray(value) ? value[0] ?? null : value ?? null;

const mapCartItem = (item, fallbackPlatform = null) => ({
  id: item.id,
  quantity: item.quantity,
  game: item.games,
  user_id: item.user_id,
  game_id: item.game_id,
  platform_id: item.platform_id ?? fallbackPlatform?.id ?? null,
  platform: mapPlatform(item.platforms) ?? fallbackPlatform,
  created_at: item.created_at,
  updated_at: item.updated_at,
});

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [platformSupported, setPlatformSupported] = useState(null);
  const { user } = useAuth();
  const { unlockBadge } = useBadges();

  const checkCartBadge = async () => {
    if (!user?.id) return;

    const { count, error } = await supabase
      .from("cart")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    if (error) throw error;

    if (count >= 3) {
      await unlockBadge("Olho por qualidade");
    }
  };

  useEffect(() => {
    let mounted = true;

    const loadCart = async () => {
      if (!user?.id) {
        setCart([]);
        setError(null);
        setPlatformSupported(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      let result = await supabase
        .from("cart")
        .select(CART_FULL_SELECT)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      let supported = true;

      if (result.error && isMissingPlatformSchema(result.error)) {
        supported = false;
        result = await supabase
          .from("cart")
          .select(CART_LEGACY_SELECT)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
      }

      if (!mounted) return;

      if (result.error) {
        setCart([]);
        setError(result.error);
        setPlatformSupported(supported);
        setLoading(false);
        throw result.error;
      }

      setPlatformSupported(supported);
      setCart((result.data || []).map((item) => mapCartItem(item)));
      setLoading(false);
    };

    loadCart().catch((err) => {
      setError(err);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const addToCart = async ({ game, platform = null }) => {
    if (!user?.id) return null;
    if (!game?.id) throw new Error("Jogo inválido para adicionar ao carrinho.");

    const platformId = platform?.id ?? null;
    const existingItem = findCartLine(cart, {
      gameId: game.id,
      platformId,
    });

    if (existingItem) {
      const nextQuantity = existingItem.quantity + 1;
      const { error } = await supabase
        .from("cart")
        .update({ quantity: nextQuantity })
        .eq("id", existingItem.id);

      if (error) throw error;

      const updatedItem = { ...existingItem, quantity: nextQuantity };
      setCart((current) =>
        current.map((item) =>
          item.id === existingItem.id ? updatedItem : item,
        ),
      );

      return { item: updatedItem, platformPersisted: true };
    }

    const insertPayload = {
      user_id: user.id,
      game_id: game.id,
      quantity: 1,
    };

    if (platformId && platformSupported !== false) {
      insertPayload.platform_id = platformId;
    }

    let insertResult = await supabase
      .from("cart")
      .insert(insertPayload)
      .select("id, user_id, game_id, quantity, games (*)")
      .single();

    let platformPersisted = platformId ? platformSupported !== false : true;

    if (
      insertResult.error &&
      platformId &&
      isMissingPlatformSchema(insertResult.error)
    ) {
      platformPersisted = false;
      setPlatformSupported(false);
      insertResult = await supabase
        .from("cart")
        .insert({ user_id: user.id, game_id: game.id, quantity: 1 })
        .select("id, user_id, game_id, quantity, games (*)")
        .single();
    }

    if (insertResult.error) throw insertResult.error;

    if (platformId && platformPersisted) {
      setPlatformSupported(true);
    }

    const newItem = mapCartItem(
      {
        ...insertResult.data,
        games: insertResult.data.games ?? game,
      },
      platform,
    );
    setCart((current) => [newItem, ...current]);

    try {
      await checkCartBadge();
    } catch (error) {
      console.error("Erro ao desbloquear badge:", error);
    }

    return { item: newItem, platformPersisted };
  };

  const resolveCartLine = ({ item = null, game = null, platform = null } = {}) =>
    findCartLine(cart, {
      item,
      gameId: game?.id,
      platformId: platform?.id,
    });

  const removeFromCart = async ({ item = null, game = null, platform = null }) => {
    const existingItem = resolveCartLine({ item, game, platform });
    if (!existingItem) return;

    const { error } = await supabase
      .from("cart")
      .delete()
      .eq("id", existingItem.id);
    if (error) throw error;

    setCart((current) => current.filter((line) => line.id !== existingItem.id));
  };

  const increaseQuantity = async ({ item = null, game = null, platform = null }) => {
    const existingItem = resolveCartLine({ item, game, platform });
    if (!existingItem) return;

    const nextQuantity = existingItem.quantity + 1;
    const { error } = await supabase
      .from("cart")
      .update({ quantity: nextQuantity })
      .eq("id", existingItem.id);

    if (error) throw error;

    setCart((current) =>
      current.map((line) =>
        line.id === existingItem.id
          ? { ...line, quantity: nextQuantity }
          : line,
      ),
    );
  };

  const decreaseQuantity = async ({ item = null, game = null, platform = null }) => {
    const gameCurrent = resolveCartLine({ item, game, platform });

    if (!gameCurrent) return;

    if (gameCurrent.quantity === 1) {
      const { error } = await supabase
        .from("cart")
        .delete()
        .eq("id", gameCurrent.id);
      if (error) throw error;

      setCart((current) =>
        current.filter((line) => line.id !== gameCurrent.id),
      );
      return;
    }

    const nextQuantity = gameCurrent.quantity - 1;
    const { error } = await supabase
      .from("cart")
      .update({ quantity: nextQuantity })
      .eq("id", gameCurrent.id);

    if (error) throw error;

    setCart((current) =>
      current.map((line) =>
        line.id === gameCurrent.id ? { ...line, quantity: nextQuantity } : line,
      ),
    );
  };

  const clearCart = async () => {
    if (!user?.id) return;

    const { error } = await supabase
      .from("cart")
      .delete()
      .eq("user_id", user.id);
    if (error) throw error;

    setCart([]);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        error,
        platformSupported,
        addToCart,
        removeFromCart,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
