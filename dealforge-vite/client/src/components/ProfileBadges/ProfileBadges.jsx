import { useAuth } from "../../context/AuthContext";
import { useBadges } from "../../context/BadgesContext";
import styles from "./ProfileBadges.module.css";

const ProfileBadges = () => {
  const { profile } = useAuth();
  const { badges, defaultBadge, error } = useBadges();

  const hideBadges = profile?.show_badges === false;

  if (error) {
    return null;
  }

  const activeBadge =
    !hideBadges && badges.length > 0 ? badges[0].badges : defaultBadge;

  if (!activeBadge) {
    return null;
  }

  return (
    <div
      className={styles.profileBadges}
      style={{
        backgroundColor: activeBadge.badge_color || "#333",
        border: `2px solid ${activeBadge.badge_border || "#666"}`,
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

        <button className={styles.badgeDropdown}>
          Outras badges <i className="bi bi-chevron-down"></i>
        </button>
      </div>
    </div>
  );
};

export default ProfileBadges;