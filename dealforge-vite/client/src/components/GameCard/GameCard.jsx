import { useState } from "react";
import style from "./GameCard.module.css";
import flipBg from "../../assets/GameCard-BG.png"; // ajuste o caminho se necessário
import { useWishlist } from "../../context/WishlistContext";
import { useFavorites } from "../../context/FavoritesContext";


export default function GameCard({
  game,
  onClick,
  startFlipped = true,
  flipEnabled = true,
}) {
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const isWishlisted = wishlist.some((item) => item.game?.id === game.id);
  
    const { favorites, addToFavorites, removeFromFavorites } = useFavorites();
  const isFavorited = favorites.some((item) => item.game?.id === game.id);

  const [flipped, setFlipped] = useState(startFlipped);

  const offers = Array.isArray(game.offers) ? game.offers : [];
  const bestPrice = game.bestPrice || {};
  const bestBrlPrice = game.bestPrice?.value ?? game.best_price ?? null;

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
          src={game.coverImage || game.cover_image_url || game.cover_image || `https://placehold.co/400x160/333/666?text=${encodeURIComponent(game.title)}`}
          alt={game.title}
          className={style.cardImage}
          onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = `https://placehold.co/400x160/333/666?text=${encodeURIComponent(game.title)}`;
          }}
          />

            {bestPrice?.discount > 0 && (
              <div className={style.discountBadge}>
                {bestPrice.discount}% OFF!
              </div>
            )}

            <div className={style.btnSpace}>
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
              
              <button
              className={`${style.wishlistBtn} ${isFavorited ? style.favoritesBtnActive : ""}`}
              onClick={(e) => {
                stopProp(e);
                if (isFavorited) {
                  removeFromFavorites(game);
                } else {
                  addToFavorites(game);
                }
              }}
              title="Favoritos"
              type="button"
            >
              <i className={`bi bi-star${isFavorited ? "-fill" : ""}`} />
            </button>

              </div>
          </div>

          <div className={style.priceBlock}>
            <div>
              <div className={style.priceLabel}>Melhor preço</div>
                <div className={style.priceCurrent}>
                  {bestBrlPrice === null || !Number.isFinite(Number(bestBrlPrice))
                    ? "Sem oferta BRL"
                    : `R$ ${Number(bestBrlPrice).toFixed(2)}`}
                </div>

              {bestPrice?.discount > 0 && Number.isFinite(Number(bestPrice?.originalValue)) && (
                <div className={style.priceOriginal}>
                  R$ {Number(bestPrice.originalValue).toFixed(2)}
                </div>
              )}
            </div>

            <div className={style.priceRight}>
              <div className={style.pricePlatform}>{bestPrice?.platform ? `Loja: ${bestPrice.platform}` : ""}</div>
              {offers.slice(0, 3).map((offer) => (
                <div key={offer.id} className={style.platformText}>
                  {offer.store?.name || offer.platform || "Oferta"}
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
