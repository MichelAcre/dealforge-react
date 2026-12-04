
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useBadges } from "../../context/BadgesContext";
import { supabase } from "../../lib/supabaseClient";
import styles from "./ProfileBadges.module.css";

const ProfileBadges = ({ editingProfile }) => {
  const { user, profile, refreshProfile } = useAuth();
  const { badges, defaultBadge, error } = useBadges();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectingBadge, setSelectingBadge] = useState(false);

  const dropdownRef = useRef(null);

useEffect(() => {
  const handleClickOutside = (event) => {
    if (
      dropdownRef.current &&
      !dropdownRef.current.contains(event.target)
    ) {
      setDropdownOpen(false);
    }
  };

  document.addEventListener("mousedown", handleClickOutside);

  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, []);

  const hideBadges = profile?.show_badges === false;

  if (error) {
    return null;
  }

  const badgeOptions = [
    defaultBadge,
    ...badges.map((item) => item.badges).filter(Boolean),
  ].filter(Boolean);

  const activeBadge = hideBadges
    ? defaultBadge
    : badgeOptions.find(
        (badge) => badge.id === profile?.selected_badge_id
      ) || defaultBadge;

  if (!activeBadge) {
    return null;
  }

  const selectBadge = async (badgeId) => {
    if (!user?.id || selectingBadge) return;

    setSelectingBadge(true);

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ selected_badge_id: badgeId })
        .eq("id", user.id);

      if (updateError) throw updateError;

      await refreshProfile(user.id);

      setDropdownOpen(false);
    } catch (err) {
      console.error("Erro ao selecionar badge:", err);
    } finally {
      setSelectingBadge(false);
    }
  };

  return (
    <div
      className={styles.profileBadges}
      style={{
        backgroundColor: activeBadge.badge_color || "#333",
        border: `2px solid ${activeBadge.badge_border || "#666"}`,
        color: activeBadge.badge_text || "#fff",
      }}
    >
      <img
        className={styles.badgeImage}
        src={activeBadge.icon_url}
        alt={activeBadge.name}
      />

      <div className={styles.badgeInfo}>
        <div className={styles.badgeName}>
          {activeBadge.name}
        </div>

        <div className={styles.badgeDescription}>
          {activeBadge.description}
        </div>

        {editingProfile && (
          <div className={styles.dropdownContainer}>
            <button
              type="button"
              className={styles.badgeDropdown}
              onClick={() => setDropdownOpen((current) => !current)}
              disabled={selectingBadge}
            >
              Outras badges
              <i className="bi bi-chevron-down"></i>
            </button>

            {dropdownOpen && (
              <div className={styles.dropdownMenu}>
                {badgeOptions.map((badge) => (
                  <button
                    type="button"
                    key={badge.id}
                    className={styles.dropdownOption}
                    style={{
                      backgroundColor: badge.badge_color || "#333",
                      color: badge.badge_text || "#fff",
                      borderColor: badge.badge_border || "#666",
                    }}
                    disabled={selectingBadge}
                    onClick={() => selectBadge(badge.id)}
                  >
                    <img
                      src={badge.icon_url}
                      alt=""
                      className={styles.dropdownImage}
                    />

                    <span>{badge.name}</span>

                    {profile?.selected_badge_id === badge.id && (
                      <i className="bi bi-check-lg"></i>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileBadges;
