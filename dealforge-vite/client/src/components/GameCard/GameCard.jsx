import { useState } from "react";
import { platformIcons } from "../../data/mockData";
import style from "./GameCard.module.css";
import flipBg from "../../assets/GameCard-BG.png"; // ajuste o caminho se necessário
import { useWishlist } from "../../context/WishlistContext";

export default function GameCard({
  game,
  onClick,
  startFlipped = true,
  flipEnabled = true,
}) {
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const isWishlisted = wishlist.some((item) => item.id === game.id);

  const [flipped, setFlipped] = useState(startFlipped);

  const platforms = Object.keys(game.platforms || {});
  const bestPrice = game.bestPrice || {};

  const stopProp = (e) => e.stopPropagation();

  const handleCardClick = () => {
    if (!flipEnabled) {
      onClick?.(game);
      return;
    }

    if (flipped) {
      setFlipped(false);
      return;
    }

    onClick?.(game);
  };

  return (
    <div className={style.gameCard} onClick={handleCardClick}>
      <div className={`${style.cardInner} ${flipped ? style.flipped : ""}`}>
        <div className={`${style.cardFace} ${style.cardFront}`}>
          <div className={style.imageWrapper}>
            <img
              src={game.coverImage}
              alt={game.title}
              className={style.cardImage}
              onError={(e) => {
                e.currentTarget.src = `https://via.placeholder.com/400x160/333/666?text=${encodeURIComponent(game.title)}`;
              }}
            />

            {bestPrice?.discount > 0 && (
              <div className={style.discountBadge}>
                {bestPrice.discount}% OFF!
              </div>
            )}

            <button
              className={`${style.wishlistBtn} ${isWishlisted ? style.wishlistBtnActive : ""}`}
              onClick={(e) => {
                stopProp(e);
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
          </div>

          <div className={style.priceBlock}>
            <div>
              <div className={style.priceLabel}>Melhor preço</div>
              <div className={style.priceCurrent}>
                R$ {bestPrice?.value?.toFixed(2)}
              </div>

              {bestPrice?.discount > 0 && bestPrice?.value && (
                <div className={style.priceOriginal}>
                  R${" "}
                  {(bestPrice.value / (1 - bestPrice.discount / 100)).toFixed(
                    2,
                  )}
                </div>
              )}
            </div>

            <div className={style.priceRight}>
              <div className={style.pricePlatform}>{bestPrice?.platform}</div>
              {platforms.slice(0, 3).map((p) => (
                <div key={p} className={style.platformText}>
                  {platformIcons[p]?.label || p}
                </div>
              ))}
            </div>
          </div>

          <div className={style.cardBody}>
            <div className={style.gameTitle}>{game.title}</div>
            <div className={style.gameDev}>{game.developer}</div>

            <div className={style.platformBadges}>
              {Array.isArray(game.genre) &&
                game.genre.slice(0, 3).map((g) => (
                  <span key={g} className={style.platformBadge}>
                    {g}
                  </span>
                ))}
            </div>
          </div>
        </div>

        <div
          className={`${style.cardFace} ${style.cardBack}`}
          style={{ backgroundImage: `url(${flipBg})` }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
