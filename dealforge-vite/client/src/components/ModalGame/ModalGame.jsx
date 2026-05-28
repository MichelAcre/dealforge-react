import { platformIcons } from "../../data/mockData";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import styles from "./ModalGame.module.css";

export default function ModalGame({
  game,
  sortedPlatforms,
  dragStyle,
  dragHandlers,
}) {
  return (
    <div
      className={styles.modal}
      onClick={(e) => e.stopPropagation()}
      style={dragStyle}
    >
      <div className={styles.header}>
        <img
          src={game.coverImage}
          alt={game.title}
          className={styles.cover}
        />

        <div className={styles.headerOverlay} />

        <div className={styles.dragHandle} {...dragHandlers}>
          <div className={styles.dragBar} />
        </div>

        <button
          type="button"
          className={styles.heartButton}
          aria-label="Adicionar aos favoritos"
        >
          <i className="bi bi-heart" />
        </button>

        {game.bestPrice?.discount > 0 && (
          <div className={styles.discountBadge}>
            DF <ConfirmationNumberOutlinedIcon /> {game.bestPrice.discount}%
            OFF
          </div>
        )}
      </div>

      <div className={styles.content}>
        <div className={styles.titleRow}>
          <div className={styles.titleBlock}>
            <h2 className={styles.title}>{game.title}</h2>
            <div className={styles.developer}>{game.developer}</div>

            <div className={styles.ratingRow}>
              <i className="bi bi-star-fill" />
              <span>{game.rating}</span>
            </div>
          </div>

          <div className={styles.platformColumn}>
            {sortedPlatforms.slice(0, 4).map(([key]) => {
              const pInfo = platformIcons[key] || {
                icon: "bi-controller",
                label: key,
              };

              return (
                <div key={key} className={styles.platformItem}>
                  <i className={`bi ${pInfo.icon}`} />
                  <span>{pInfo.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.tagsRow}>
          {Array.isArray(game.genre) &&
            game.genre.map((g) => (
              <span key={g} className={styles.tag}>
                {g}
              </span>
            ))}

          {Array.isArray(game.tags) &&
            game.tags.map((t) => (
              <span key={t} className={`${styles.tag} ${styles.tagMuted}`}>
                {t}
              </span>
            ))}
        </div>

        <div className={styles.descriptionBlock}>
          <p className={styles.description}>{game.description}</p>
        </div>
      </div>
    </div>
  );
}