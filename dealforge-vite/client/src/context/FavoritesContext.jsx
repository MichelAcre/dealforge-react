import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthContext";
import { useBadges } from "./BadgesContext";

const FavoritesContext = createContext();

export const FavoritesProvider = ({ children }) => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const { unlockBadge } = useBadges();

  useEffect(() => {
    let mounted = true;

    const loadFavorites = async () => {
      if (!user?.id) {
        setFavorites([]);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("favorites")
        .select(`id, user_id, game_id, created_at, updated_at, games (*)`)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!mounted) return;

      if (error) {
        setFavorites([]);
        setError(error);
        setLoading(false);
        throw error;
      }

      setFavorites(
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

    loadFavorites().catch((err) => {
      setError(err);
      setLoading(false);
    });
    
    return () => {
      mounted = false;
    };
  }, [user?.id]);


const addToFavorites = async (game) => {
  if (!user?.id) return;

  const alreadyExists = favorites.some(
    (item) => item.game?.id === game.id
  );

  if (!alreadyExists) {
    const { data, error } = await supabase
      .from("favorites")
      .insert({
        user_id: user.id,
        game_id: game.id,
      })
      .select("id, user_id, game_id, games (*)")
      .single();

    if (error) throw error;

    setFavorites((current) => [
      {
        id: data.id,
        game: data.games,
        user_id: data.user_id,
        game_id: data.game_id,
      },
      ...current,
    ]);
  }

  // Verifica se o usuário merece a badge
  try {
    await unlockBadge("Apreciador");
  } catch (error) {
    console.error("Erro ao desbloquear badge:", error);
  }
};


  const removeFromFavorites = async (game) => {
    const existingItem = favorites.find((item) => item.game?.id === game.id);
    if (!existingItem) return;

    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("id", existingItem.id);
    if (error) throw error;

    setFavorites((current) =>
      current.filter((item) => item.id !== existingItem.id),
    );
  };

  return (
    <FavoritesContext.Provider
      value={{ favorites, loading, error, addToFavorites, removeFromFavorites }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => useContext(FavoritesContext);
