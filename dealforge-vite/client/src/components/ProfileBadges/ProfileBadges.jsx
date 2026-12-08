import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useBadges } from "../../context/BadgesContext";
import styles from "./ProfileBadges.module.css";

const FALLBACK_BADGE = {
  id: null,
  name: "Sem Badges",
  description: "Nenhuma badge selecionada.",
  icon_url: null,
  badge_color: "#2b2b2b",
  badge_border: "#555555",
  badge_text: "#ffffff",
};

const ProfileBadges = ({ editingProfile }) => {
  const { profile } = useAuth();
  const { badges, defaultBadge, error, selectBadge, selectingBadge } =
    useBadges();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectionError, setSelectionError] = useState("");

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

  if (error) {
    return null;
  }

  const hideBadges = profile?.show_badges === false;
  const badgeOptions = [
    defaultBadge,
    ...badges.map((item) => item.badges).filter(Boolean),
  ].filter(Boolean);

  const selectedBadge = badgeOptions.find(
    (badge) => badge.id === profile?.selected_badge_id,
  );
  const activeBadge = hideBadges
    ? defaultBadge
    : selectedBadge || defaultBadge;
  const displayBadge = activeBadge || FALLBACK_BADGE;
  const hasSelectableOptions = badgeOptions.some(
    (badge) => badge.id !== activeBadge?.id,
  );

  const handleSelectBadge = async (badgeId) => {
    setSelectionError("");

    try {
      const selected = await selectBadge(badgeId);

      if (selected) {
        setDropdownOpen(false);
      }
    } catch (err) {
      console.error("Erro ao selecionar badge:", err);
      setSelectionError(
        "Não foi possível selecionar a badge. Tente novamente.",
      );
    }
  };

  return (
    <div
      className={styles.profileBadges}
      style={{
        backgroundColor: displayBadge.badge_color || "#333",
        border: `2px solid ${displayBadge.badge_border || "#666"}`,
        color: displayBadge.badge_text || "#fff",
      }}
    >
      {displayBadge.icon_url ? (
        <img
          className={styles.badgeImage}
          src={displayBadge.icon_url}
          alt={displayBadge.name}
        />
      ) : (
        <div
          className={styles.badgeImage}
          style={{
            display: "grid",
            placeItems: "center",
            background: "rgba(0, 0, 0, 0.25)",
            fontSize: "1.8rem",
          }}
          aria-hidden="true"
        >
          <i className="bi bi-award" />
        </div>
      )}

      <div className={styles.badgeInfo}>
        <div className={styles.badgeName}>{displayBadge.name}</div>

        <div className={styles.badgeDescription}>
          {displayBadge.description}
        </div>

        {editingProfile && !hideBadges && hasSelectableOptions && (
          <div className={styles.dropdownContainer} ref={dropdownRef}>
            <button
              type="button"
              className={styles.badgeDropdown}
              onClick={() => setDropdownOpen((current) => !current)}
              disabled={selectingBadge}
            >
              {selectingBadge ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                  Salvando...
                </>
              ) : (
                <>
                  Outras badges
                  <i className="bi bi-chevron-down" />
                </>
              )}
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
                    onClick={() => handleSelectBadge(badge.id)}
                  >
                    {badge.icon_url ? (
                      <img
                        src={badge.icon_url}
                        alt=""
                        className={styles.dropdownImage}
                      />
                    ) : (
                      <span
                        className={styles.dropdownImage}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                        aria-hidden="true"
                      >
                        <i className="bi bi-award" />
                      </span>
                    )}

                    <span>{badge.name}</span>

                    {profile?.selected_badge_id === badge.id && (
                      <i className="bi bi-check-lg" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {selectionError && (
          <div className={styles.selectionError} role="alert">
            {selectionError}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileBadges;
