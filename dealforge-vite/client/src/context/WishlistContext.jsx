import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthContext";
import { useBadges } from "./BadgesContext";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { user } = useAuth();
  const { unlockBadge } = useBadges();

  // Verifica as condições das badges da wishlist
  const checkWishlistBadges = async () => {
    if (!user?.id) return;

    const { data, error } = await supabase
      .from("wishlist")
      .select(
        `
        game_id,
        games (
          game_genres (
            genre_id,
            genres (
              name
            )
          )
        )
      `,
      )
      .eq("user_id", user.id);

    if (error) throw error;

    const totalGames = data?.length || 0;

    // Conta quantos jogos possuem o gênero Indie
    const indieGames = (data || []).filter((item) =>
      item.games?.game_genres?.some(
        (genre) => genre.genre_id === 5 || genre.genres?.name === "Indie",
      ),
    );

    // Badge: Galera, eu quero todos.
    if (totalGames >= 10) {
      await unlockBadge("Galera, eu quero todos.");
    }

    // Badge: Niche
    if (indieGames.length >= 3) {
      await unlockBadge("Niche");
    }
  };

  // Carregar wishlist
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
        .select(
          `
    id,
    user_id,
    game_id,
    created_at,
    updated_at,
    games (
      *,
      game_genres (
        genre_id,
        genres (
          name
        )
      )
    )
  `,
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!mounted) return;

      if (error) {
        setWishlist([]);
        setError(error);
        setLoading(false);
        return;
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

    loadWishlist();

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  // Adicionar jogo à wishlist
  const addToWishlist = async (game) => {
    if (!user?.id) return;

    const alreadyExists = wishlist.some((item) => item.game?.id === game.id);

    if (!alreadyExists) {
      const { data, error } = await supabase
        .from("wishlist")
        .insert({
          user_id: user.id,
          game_id: game.id,
        })
        .select(
          `
  id,
  user_id,
  game_id,
  games (
    *,
    game_genres (
      genre_id,
      genres (
        name
      )
    )
  )
`,
        )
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

    // Verifica as condições das badges
    try {
      await checkWishlistBadges();
    } catch (error) {
      console.error("Erro ao desbloquear badge da wishlist:", error);
    }
  };

  // Remover jogo da wishlist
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
      value={{
        wishlist,
        loading,
        error,
        addToWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
