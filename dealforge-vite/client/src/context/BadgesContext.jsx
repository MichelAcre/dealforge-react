import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthContext";

const BadgesContext = createContext();

export const BadgesProvider = ({ children }) => {
const { user, refreshProfile } = useAuth();

  const [badges, setBadges] = useState([]);
  const [defaultBadge, setDefaultBadge] = useState(null);
  const [error, setError] = useState(null);
  const [selectingBadge, setSelectingBadge] = useState(false);
  const selectingBadgeRef = useRef(false);
  const userId = user?.id;

  // Atualiza as badges do usuário
  const refreshBadges = useCallback(async () => {
    if (!userId) return;

    const { data, error: fetchError } = await supabase
      .from("user_badges")
      .select(
        `
        id,
        user_id,
        badge_id,
        badges (
          id,
          name,
          description,
          icon_url,
          badge_color,
          badge_border,
          badge_text
        )
      `,
      )
      .eq("user_id", userId);

    if (fetchError) {
      setError(fetchError);
      throw fetchError;
    }

    setBadges(data || []);
    setError(null);
  }, [userId]);

  const selectBadge = useCallback(
    async (badgeId) => {
      if (!userId || !badgeId || selectingBadgeRef.current) return false;

      selectingBadgeRef.current = true;
      setSelectingBadge(true);

      try {
        const { error: updateError } = await supabase
          .from("profiles")
          .update({ selected_badge_id: badgeId })
          .eq("id", userId);

        if (updateError) throw updateError;

        await refreshProfile(userId);
        return true;
      } finally {
        selectingBadgeRef.current = false;
        setSelectingBadge(false);
      }
    },
    [userId, refreshProfile],
  );
  // Carrega a badge padrão e as badges do usuário
  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    const loadBadges = async () => {
      const { data: userBadges, error: userBadgesError } = await supabase
        .from("user_badges")
        .select(
          `
            id,
            user_id,
            badge_id,
            badges (
              id,
              name,
              description,
              icon_url,
              badge_color,
              badge_border,
              badge_text
            )
          `,
        )
        .eq("user_id", user.id);
        
        

      if (cancelled) return;

      if (userBadgesError) {
        setError(userBadgesError);
        return;
      }
      
      const { data: defaultBadgeData, error: defaultBadgeError } =
        await supabase
          .from("badges")
          .select(
            `
            id,
            name,
            description,
            icon_url,
            badge_color,
            badge_border,
            badge_text
          `,
          )
          .eq("name", "Sem Badges")
          .maybeSingle();
          

      if (cancelled) return;

      if (defaultBadgeError) {
        setError(defaultBadgeError);
        return;
      }

      setBadges(userBadges || []);
      setDefaultBadge(defaultBadgeData || null);
      setError(null);
    };

    loadBadges();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Desbloqueia uma badge pelo nome
  const unlockBadge = async (badgeName) => {
    if (!user?.id) return;

    // Procura a badge na tabela badges
    const { data: badge, error: badgeError } = await supabase
      .from("badges")
      .select("id")
      .eq("name", badgeName)
      .maybeSingle();
      
    if (badgeError) throw badgeError;
    if (!badge) throw new Error(`Badge "${badgeName}" não encontrada.`);
    

    // Verifica se o usuário já possui essa badge
    const { data: existingBadge, error: existingError } = await supabase
      .from("user_badges")
      .select("id")
      .eq("user_id", user.id)
      .eq("badge_id", badge.id)
      .maybeSingle();

    if (existingError) throw existingError;

    // Se já possui, não faz nada
    if (existingBadge) return;

    // Concede a badge ao usuário
    const { error: insertError } = await supabase.from("user_badges").insert({
      user_id: user.id,
      badge_id: badge.id,
    });

    if (insertError) throw insertError;

    // Atualiza o contexto
    await refreshBadges();
  };

  return (
    <BadgesContext.Provider
      value={{
        badges,
        defaultBadge,
        error,
        selectingBadge,
        unlockBadge,
        refreshBadges,
        selectBadge,
      }}
    >
      {children}
    </BadgesContext.Provider>
  );
};

export const useBadges = () => useContext(BadgesContext);
