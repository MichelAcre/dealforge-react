import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthContext";
import { useBadges } from "./BadgesContext";

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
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
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("cart")
        .select(
          `id, user_id, game_id, quantity, created_at, updated_at, games (*)`,
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!mounted) return;

      if (error) {
        setCart([]);
        setError(error);
        setLoading(false);
        throw error;
      }

      setCart(
        (data || []).map((item) => ({
          id: item.id,
          quantity: item.quantity,
          game: item.games,
          user_id: item.user_id,
          game_id: item.game_id,
          created_at: item.created_at,
          updated_at: item.updated_at,
        })),
      );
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

  const addToCart = async ({ game }) => {
    if (!user?.id) return;

    const existingItem = cart.find((item) => item.game?.id === game.id);

    if (existingItem) {
      const nextQuantity = existingItem.quantity + 1;
      const { error } = await supabase
        .from("cart")
        .update({ quantity: nextQuantity })
        .eq("id", existingItem.id);

      if (error) throw error;

      setCart((current) =>
        current.map((item) =>
          item.id === existingItem.id
            ? { ...item, quantity: nextQuantity }
            : item,
        ),
      );
    } else {
      const { data, error } = await supabase
        .from("cart")
        .insert({ user_id: user.id, game_id: game.id, quantity: 1 })
        .select("id, user_id, game_id, quantity, games (*)")
        .single();

      if (error) throw error;

      setCart((current) => [
        {
          id: data.id,
          quantity: data.quantity,
          game: data.games,
          user_id: data.user_id,
          game_id: data.game_id,
        },
        ...current,
      ]);
    }

    try {
      await checkCartBadge();
    } catch (error) {
      console.error("Erro ao desbloquear badge:", error);
    }
  };

  const removeFromCart = async ({ game }) => {
    const existingItem = cart.find((item) => item.game?.id === game.id);
    if (!existingItem) return;

    const { error } = await supabase
      .from("cart")
      .delete()
      .eq("id", existingItem.id);
    if (error) throw error;

    setCart((current) => current.filter((item) => item.id !== existingItem.id));
  };

  const increaseQuantity = async ({ game }) => {
    const existingItem = cart.find((item) => item.game?.id === game.id);
    if (!existingItem) return;

    const nextQuantity = existingItem.quantity + 1;
    const { error } = await supabase
      .from("cart")
      .update({ quantity: nextQuantity })
      .eq("id", existingItem.id);

    if (error) throw error;

    setCart((current) =>
      current.map((item) =>
        item.id === existingItem.id
          ? { ...item, quantity: nextQuantity }
          : item,
      ),
    );
  };

  const decreaseQuantity = async ({ game }) => {
    const gameCurrent = cart.find((item) => item.game?.id === game.id);

    if (!gameCurrent) return;

    if (gameCurrent.quantity === 1) {
      const { error } = await supabase
        .from("cart")
        .delete()
        .eq("id", gameCurrent.id);
      if (error) throw error;

      setCart((current) =>
        current.filter((item) => item.id !== gameCurrent.id),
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
      current.map((item) =>
        item.id === gameCurrent.id ? { ...item, quantity: nextQuantity } : item,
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
