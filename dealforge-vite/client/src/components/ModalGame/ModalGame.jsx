import { useState } from "react";
import { useWishlist } from "../../context/WishlistContext";
import styles from "./ModalGame.module.css";

const getGenres = (game) => {
  if (Array.isArray(game?.genre)) {
    return game.genre
      .map((genre) => (typeof genre === "string" ? genre : genre?.name))
      .filter(Boolean);
  }

  if (Array.isArray(game?.genres)) {
    return game.genres
      .map((genre) => (typeof genre === "string" ? genre : genre?.name))
      .filter(Boolean);
  }

  return [];
};

const getGamePlatforms = (game) => {
  const value = game?.platforms;
  if (!value) return [];

  return (Array.isArray(value) ? value : Object.values(value))
    .map((platform) => platform?.name)
    .filter(Boolean);
};

export default function ModalGame({
  game,
  sortedPlatforms,
  onClose,
  dragHandlers,
}) {
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const [imageBroken, setImageBroken] = useState(false);
  const isWishlisted = wishlist.some((item) => item.game?.id === game.id);
  const bestOffer = sortedPlatforms[0]?.[1];
  const genres = getGenres(game);
  const platforms = getGamePlatforms(game);
  const title = game.title || game.name || "Jogo";
  const cover =
    game.coverImage ||
    game.cover_image_url ||
    game.bannerImage ||
    `https://placehold.co/600x400/2a2a2a/cccccc?text=${encodeURIComponent(title)}`;

  return (
    <div className={styles.modal}>
      <div className={styles.header}>
        <img
          src={
            imageBroken
              ? `https://placehold.co/600x400/2a2a2a/cccccc?text=${encodeURIComponent(title)}`
              : cover
          }
          alt={`Capa de ${title}`}
          className={styles.cover}
          onError={() => setImageBroken(true)}
        />
        <div className={styles.headerOverlay} />
        <div className={styles.dragHandle} {...dragHandlers} aria-hidden="true">
          <div className={styles.dragBar} />
        </div>

        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Fechar detalhes do jogo"
        >
          <i className="bi bi-x-lg" />
        </button>

        <button
          type="button"
          className={`${styles.wishlistBtn} ${isWishlisted ? styles.wishlistBtnActive : ""}`}
          onClick={() => {
            if (isWishlisted) {
              removeFromWishlist(game);
            } else {
              addToWishlist(game);
            }
          }}
          aria-pressed={isWishlisted}
          title={
            isWishlisted
              ? "Remover da lista de desejos"
              : "Adicionar à lista de desejos"
          }
        >
          <i className={`bi bi-heart${isWishlisted ? "-fill" : ""}`} />
        </button>

        {bestOffer?.discount > 0 && (
          <div className={styles.discountBadge}>{bestOffer.discount}% OFF</div>
        )}
      </div>

      <div className={styles.content}>
        <div className={styles.titleBlock}>
          <h2 className={styles.title} id="game-detail-title">
            {title}
          </h2>
          <div className={styles.developer}>
            {game.developer || "Desenvolvedora não informada"}
          </div>

          <div className={styles.ratingRow}>
            <i className="bi bi-star-fill" aria-hidden="true" />
            <span aria-label="Nota">
              {game.rating ?? game.metacritic_score ?? "Sem nota"}
            </span>
          </div>
        </div>

        {platforms.length > 0 && (
          <div className={styles.platformSection}>
            <span className={styles.sectionLabel}>Plataformas</span>
            <div className={styles.platformList}>
              {platforms.map((platform) => (
                <span key={platform} className={styles.platformItem}>
                  <i className="bi bi-controller" aria-hidden="true" />
                  {platform}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className={styles.tagsRow}>
          {genres.length > 0 ? (
            genres.map((genre) => (
              <span key={genre} className={styles.tag}>
                {genre}
              </span>
            ))
          ) : (
            <span className={`${styles.tag} ${styles.tagMuted}`}>
              Gêneros não informados
            </span>
          )}
        </div>

        <div className={styles.descriptionBlock}>
          <h3 className={styles.sectionLabel}>Sobre o jogo</h3>
          <p className={styles.description}>
            {game.description || "Descrição não cadastrada."}
          </p>
        </div>
      </div>
    </div>
  );
}
