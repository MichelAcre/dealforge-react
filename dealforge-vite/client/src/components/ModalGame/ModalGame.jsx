import { useWishlist } from "../../context/WishlistContext";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import styles from "./ModalGame.module.css";

export default function ModalGame({
  game,
  sortedPlatforms,
  dragStyle,
  dragHandlers,
}) {
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const isWishlisted = wishlist.some((item) => item.game?.id === game.id);
  const bestOffer = sortedPlatforms[0]?.[1];
  const mainStore =
    bestOffer?.store?.name || game.bestPrice?.platform || "Oferta";

  return (
    <div
      className={styles.modal}
      onClick={(e) => e.stopPropagation()}
      style={dragStyle}
    >
      <div className={styles.header}>
        <img
          src={game.coverImage || game.cover_image_url}
          alt={game.title || game.title}
          className={styles.cover}
        />
        <div className={styles.headerOverlay} />

        <div className={styles.dragHandle} {...dragHandlers}>
          <div className={styles.dragBar} />
        </div>

        <button
          className={`${styles.wishlistBtn} ${isWishlisted ? styles.wishlistBtnActive : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            if (isWishlisted) {
              removeFromWishlist(game);
            } else {
              addToWishlist(game);
            }
          }}
          title="Lista de desejo"
          type="button"
        >
          <i className={`bi bi-heart${isWishlisted ? "-fill" : ""}`} />
        </button>

        {bestOffer?.discount > 0 && (
          <div className={styles.discountBadge}>
            DF <ConfirmationNumberOutlinedIcon /> {bestOffer.discount}% OFF
          </div>
        )}
      </div>

      <div className={styles.content}>
        <div className={styles.titleRow}>
          <div className={styles.titleBlock}>
            <h2 className={styles.title}>{game.title || game.title}</h2>
            <div className={styles.developer}>{game.developer}</div>

            <div className={styles.ratingRow}>
              <i className="bi bi-star-fill" />
              <span>{game.rating ?? game.metacritic_score ?? "-"}</span>
            </div>
          </div>

          <div className={styles.platformColumn}>
            {sortedPlatforms.slice(0, 4).map(([key, value]) => (
              <div key={key} className={styles.platformItem}>
                <i className="bi bi-controller" />
                <span>{value?.store?.name || key}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.tagsRow}>
          {Array.isArray(game.genre) &&
            game.genre.map((genre) => (
              <span key={genre} className={styles.tag}>
                {genre}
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
