import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    let mounted = true;

    const loadWishlist = async () => {
      if (!user?.id) {
        setWishlist([]);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("wishlist")
        .select(`id, user_id, game_id, created_at, updated_at, games (*)`)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!mounted) return;

      if (error) {
        setWishlist([]);
        setError(error);
        setLoading(false);
        throw error;
      }

      setWishlist(
        (data || []).map((item) => ({
          id: item.id,
          game: item.games,
          user_id: item.user_id,
          game_id: item.game_id,
          created_at: item.created_at,
          updated_at: item.updated_at,
        })),
      );
      setLoading(false);
    };

    loadWishlist().catch((err) => {
      setError(err);
      setLoading(false);
    });
    
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const addToWishlist = async (game) => {
    if (!user?.id) return;

    const alreadyExists = wishlist.some((item) => item.game?.id === game.id);

    if (!alreadyExists) {
      const { data, error } = await supabase
        .from("wishlist")
        .insert({ user_id: user.id, game_id: game.id })
        .select("id, user_id, game_id, games (*)")
        .single();

      if (error) throw error;

      setWishlist((current) => [
        {
          id: data.id,
          game: data.games,
          user_id: data.user_id,
          game_id: data.game_id,
        },
        ...current,
      ]);
    }
  };

  const removeFromWishlist = async (game) => {
    const existingItem = wishlist.find((item) => item.game?.id === game.id);
    if (!existingItem) return;

    const { error } = await supabase
      .from("wishlist")
      .delete()
      .eq("id", existingItem.id);
    if (error) throw error;

    setWishlist((current) =>
      current.filter((item) => item.id !== existingItem.id),
    );
  };

  return (
    <WishlistContext.Provider
      value={{ wishlist, loading, error, addToWishlist, removeFromWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
