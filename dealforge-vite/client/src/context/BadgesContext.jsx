import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthContext";

const BadgesContext = createContext();

export const BadgesProvider = ({ children }) => {
  const { user } = useAuth();

  const [badges, setBadges] = useState([]);
  const [defaultBadge, setDefaultBadge] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    let cancelled = false;

    const fetchBadges = async () => {
      const { data: userBadges, error: userBadgesError } = await supabase
        .from("user_badges")
        .select(`
          id,
          user_id,
          badge_id,
          badges (
            id,
            name,
            description,
            icon_url,
            badge_color,
            badge_border
          )
        `)
        .eq("user_id", user.id);

      if (cancelled) return;

      if (userBadgesError) {
        setError(userBadgesError);
        return;
      }

      const { data: defaultBadgeData, error: defaultBadgeError } =
        await supabase
          .from("badges")
          .select(`
            id,
            name,
            description,
            icon_url,
            badge_color,
            badge_border
          `)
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

    fetchBadges();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  return (
    <BadgesContext.Provider
      value={{
        badges,
        defaultBadge,
        error,
      }}
    >
      {children}
    </BadgesContext.Provider>
  );
};

export const useBadges = () => useContext(BadgesContext);