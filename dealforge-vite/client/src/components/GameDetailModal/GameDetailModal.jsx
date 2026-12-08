import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./GameDetailModal.module.css";
import ModalGame from "../ModalGame/ModalGame";
import ModalInfo from "../ModalInfo/ModalInfo";
import { useCart } from "../../context/CartContext";
import { useNotification } from "../../context/NotificationContext";

const offerPrice = (offer) => {
  const value =
    offer?.discountedPrice ??
    offer?.discounted_price ??
    offer?.originalPrice ??
    offer?.original_price;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatCurrency = (value, currency) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";

  const code = /^[A-Z]{3}$/.test(String(currency || "").toUpperCase())
    ? String(currency).toUpperCase()
    : "BRL";

  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: code,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
};

const getOfferHref = (offer) => {
  const candidates = [offer?.url, offer?.affiliateUrl];

  for (const candidate of candidates) {
    if (typeof candidate !== "string" || !candidate.trim()) continue;

    try {
      const parsed = new URL(candidate.trim());
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
    } catch {
      // Ignora URLs inválidas e tenta a URL alternativa.
    }
  }

  return "";
};

const getOfferPlatformId = (offer) => {
  const value =
    offer?.platformId ??
    offer?.platform_id ??
    offer?.offerPlatform?.id ??
    offer?.platforms?.id;

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const isOfferAvailable = (offer) => {
  if (!offer || offer.isActive === false || offer.is_active === false) {
    return false;
  }

  const expiresAt = offer.expiresAt ?? offer.expires_at;
  if (!expiresAt) return true;

  const timestamp = new Date(expiresAt).getTime();
  return Number.isFinite(timestamp) && timestamp > Date.now();
};

const compareCurrency = (left, right) => {
  const a = String(left || "BRL").toUpperCase();
  const b = String(right || "BRL").toUpperCase();

  if (a === b) return 0;
  if (a === "BRL") return -1;
  if (b === "BRL") return 1;
  return a.localeCompare(b);
};

const compareOffers = (left, right) => {
  const currencyOrder = compareCurrency(left.currency, right.currency);
  if (currencyOrder !== 0) return currencyOrder;
  return left.price - right.price;
};

export default function GameDetailModal({ game, onClose }) {
  const {
    cart,
    addToCart,
    increaseQuantity,
    decreaseQuantity,
  } = useCart();
  const { showSuccess, showWarning } = useNotification();

  const [showBuyPicker, setShowBuyPicker] = useState(false);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [pendingCartPlatformId, setPendingCartPlatformId] = useState(null);

  const DRAG_CLOSE_THRESHOLD = 360;

  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startYRef = useRef(0);
  const dragYRef = useRef(0);
  const isDraggingRef = useRef(false);

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;

    event.preventDefault();

    isDraggingRef.current = true;
    startYRef.current = event.clientY;
    dragYRef.current = 0;

    setDragY(0);
    setIsDragging(true);

    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!isDraggingRef.current) return;

    const nextY = Math.max(0, event.clientY - startYRef.current);

    dragYRef.current = nextY;
    setDragY(nextY);
  };

  const finishDragging = (shouldClose) => {
    if (!isDraggingRef.current) return;

    const shouldDismiss =
      shouldClose && dragYRef.current >= DRAG_CLOSE_THRESHOLD;

    isDraggingRef.current = false;
    setIsDragging(false);

    if (shouldDismiss) {
      onClose();
      return;
    }

    dragYRef.current = 0;
    setDragY(0);
  };

  const handlePointerUp = () => finishDragging(true);
  const handlePointerCancel = () => finishDragging(false);

  const dragStyle = {
    transform: `translateY(${dragY}px)`,
    transition: isDragging ? "none" : "transform 0.25s ease",
  };

  const dragHandlers = {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
  };

  const platforms = useMemo(() => {
    const value = game?.platforms;
    if (!value) return [];

    return (Array.isArray(value) ? value : Object.values(value))
      .filter((platform) => platform?.id && platform?.name)
      .filter(
        (platform, index, list) =>
          list.findIndex(
            (candidate) => Number(candidate.id) === Number(platform.id),
          ) === index,
      );
  }, [game]);

  // Lista legada de ofertas por loja: permanece no comparativo superior do modal.
  const sortedPlatforms = useMemo(() => {
    const offers = Array.isArray(game?.offers) ? game.offers : [];

    return offers
      .map((offer) => [
        String(
          offer.id ?? `${offer.store?.id ?? "store"}-${offer.currency ?? ""}`,
        ),
        {
          price: offerPrice(offer) ?? Number.POSITIVE_INFINITY,
          originalPrice: Number(
            offer.originalPrice ?? offer.original_price ?? NaN,
          ),
          discount: Number(
            offer.discountPercentage ?? offer.discount_percentage ?? 0,
          ),
          store: offer.store ?? null,
          url: offer.offerUrl ?? offer.offer_url,
          affiliateUrl: offer.affiliateUrl ?? offer.affiliate_url,
          currency: String(offer.currency || "BRL").toUpperCase(),
          expiresAt: offer.expiresAt ?? offer.expires_at ?? null,
        },
      ])
      .sort((left, right) => {
        const currencyOrder = compareCurrency(
          left[1].currency,
          right[1].currency,
        );
        if (currencyOrder !== 0) return currencyOrder;
        return left[1].price - right[1].price;
      });
  }, [game]);

  // Uma linha para cada plataforma do jogo, usando a melhor oferta válida daquela plataforma.
  const platformOfferRows = useMemo(() => {
    const offers = (Array.isArray(game?.offers) ? game.offers : [])
      .filter(isOfferAvailable)
      .map((offer) => {
        const price = offerPrice(offer);

        return {
          platformId: getOfferPlatformId(offer),
          price,
          originalPrice: Number(
            offer.originalPrice ?? offer.original_price ?? NaN,
          ),
          discount: Number(
            offer.discountPercentage ?? offer.discount_percentage ?? 0,
          ),
          currency: String(offer.currency || "BRL").toUpperCase(),
          store: offer.store ?? null,
          url: offer.offerUrl ?? offer.offer_url,
          affiliateUrl: offer.affiliateUrl ?? offer.affiliate_url,
        };
      })
      .filter(
        (offer) =>
          offer.platformId !== null &&
          offer.price !== null &&
          Number.isFinite(offer.price),
      );

    return platforms
      .map((platform) => {
        const platformId = Number(platform.id);
        const platformOffers = offers
          .filter((offer) => offer.platformId === platformId)
          .sort(compareOffers);

        return {
          platform,
          bestOffer: platformOffers[0] ?? null,
        };
      })
      .sort((left, right) => {
        if (!left.bestOffer && !right.bestOffer) {
          return left.platform.name.localeCompare(right.platform.name);
        }
        if (!left.bestOffer) return 1;
        if (!right.bestOffer) return -1;

        const currencyOrder = compareCurrency(
          left.bestOffer.currency,
          right.bestOffer.currency,
        );
        if (currencyOrder !== 0) return currencyOrder;

        const priceOrder = left.bestOffer.price - right.bestOffer.price;
        if (priceOrder !== 0) return priceOrder;

        return left.platform.name.localeCompare(right.platform.name);
      });
  }, [game, platforms]);

  const getCartItemForPlatform = (platformId) =>
    cart.find((item) => {
      const itemGameId = Number(item.game?.id ?? item.game_id);
      const itemPlatformId = Number(item.platform_id ?? item.platform?.id);

      return (
        itemGameId === Number(game?.id) &&
        itemPlatformId === Number(platformId)
      );
    }) ?? null;

  const gameCartItems = cart.filter(
    (item) => Number(item.game?.id ?? item.game_id) === Number(game?.id),
  );

  const totalGameQuantity = gameCartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  const handleAddToCart = async (platform) => {
    const platformId = Number(platform.id);
    setPendingCartPlatformId(platformId);

    try {
      const result = await addToCart({ game, platform });

      if (!result) {
        showWarning("Entre na sua conta para adicionar jogos ao carrinho.");
        return;
      }

      if (result.platformPersisted === false) {
        showWarning(
          `${game.title || game.name} foi adicionado, mas a plataforma não foi gravada. Verifique a estrutura da tabela cart.`,
        );
      } else {
        showSuccess(
          `${game.title || game.name} adicionado ao carrinho na plataforma ${platform.name}.`,
        );
      }
    } catch (error) {
      console.error("Erro ao adicionar ao carrinho:", error);
      showWarning(
        error?.message ||
          "Não foi possível adicionar o jogo ao carrinho. Tente novamente.",
      );
    } finally {
      setPendingCartPlatformId(null);
    }
  };

  const handleCartQuantity = async (item, action) => {
    const platformId = Number(item.platform_id ?? item.platform?.id);
    setPendingCartPlatformId(platformId);

    try {
      if (action === "increase") {
        await increaseQuantity({ item });
      } else {
        await decreaseQuantity({ item });
      }
    } catch (error) {
      console.error("Erro ao atualizar a quantidade do carrinho:", error);
      showWarning(
        error?.message || "Não foi possível atualizar a quantidade.",
      );
    } finally {
      setPendingCartPlatformId(null);
    }
  };

  useEffect(() => {
    if (!game) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [game]);

  useEffect(() => {
    if (!game) return undefined;

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;

      if (showCartDrawer) {
        setShowCartDrawer(false);
        return;
      }

      if (showBuyPicker) {
        setShowBuyPicker(false);
        return;
      }

      onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [game, showBuyPicker, showCartDrawer, onClose]);

  useEffect(() => {
    setShowBuyPicker(false);
    setShowCartDrawer(false);
    setPendingCartPlatformId(null);
  }, [game?.id]);

  if (!game) return null;

  const bestOffer = sortedPlatforms[0]?.[1];
  const expiresAt = bestOffer
    ? bestOffer.expiresAt
      ? new Date(bestOffer.expiresAt).toLocaleDateString("pt-BR")
      : "Sem expiração"
    : "Sem oferta";

  return (
    <>
      <div className={styles.overlay} onClick={onClose} role="presentation">
        <div
          className={styles.modalShell}
          style={dragStyle}
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-detail-title"
          onClick={(event) => event.stopPropagation()}
        >
          <ModalGame
            game={game}
            sortedPlatforms={sortedPlatforms}
            onClose={onClose}
            dragHandlers={dragHandlers}
          />

          <ModalInfo
            game={game}
            sortedPlatforms={sortedPlatforms}
            expiraEm={expiresAt}
            onRequestBuy={() => setShowBuyPicker(true)}
            onRequestCart={() => setShowCartDrawer(true)}
          />
        </div>

        {showBuyPicker && (
          <div
            className={styles.pickerOverlay}
            onClick={(event) => {
              event.stopPropagation();
              setShowBuyPicker(false);
            }}
            role="presentation"
          >
            <div
              className={styles.pickerCard}
              role="dialog"
              aria-modal="true"
              aria-labelledby="platform-picker-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <h3 id="platform-picker-title" className={styles.pickerTitle}>
                    Escolha onde comprar
                  </h3>
                  <p className={styles.pickerDescription}>
                    Selecione a plataforma para{" "}
                    <strong>{game.title || game.name}</strong>. Os preços
                    promocionais válidos já estão considerados.
                  </p>
                </div>

                <button
                  type="button"
                  className={styles.pickerClose}
                  aria-label="Fechar seleção de plataforma"
                  onClick={() => setShowBuyPicker(false)}
                >
                  <i className="bi bi-x-lg" />
                </button>
              </div>

              {platformOfferRows.length === 0 ? (
                <p className={styles.pickerEmpty} role="status">
                  Este jogo ainda não possui plataformas cadastradas.
                </p>
              ) : (
                <div className={styles.platformOptions}>
                  {platformOfferRows.map(({ platform, bestOffer }) => {
                    const href = bestOffer ? getOfferHref(bestOffer) : "";
                    const iconUrl =
                      platform.icon_url ?? platform.iconUrl ?? null;

                    const optionContent = (
                      <>
                        {iconUrl ? (
                          <img
                            className={styles.platformOptionIcon}
                            src={iconUrl}
                            alt=""
                          />
                        ) : (
                          <i
                            className="bi bi-controller"
                            aria-hidden="true"
                          />
                        )}

                        <span className={styles.platformOptionDetails}>
                          <strong>{platform.name}</strong>
                          <small>
                            {!bestOffer
                              ? "Sem oferta cadastrada"
                              : bestOffer.store?.name
                                ? `Disponível via ${bestOffer.store.name}`
                                : "Oferta cadastrada"}
                            {bestOffer?.discount > 0
                              ? ` · ${bestOffer.discount}% OFF`
                              : ""}
                            {bestOffer && !href ? " · Link indisponível" : ""}
                          </small>
                        </span>

                        <span className={styles.platformOptionPrice}>
                          {bestOffer
                            ? formatCurrency(
                                bestOffer.price,
                                bestOffer.currency,
                              )
                            : "—"}
                        </span>

                        {href && (
                          <i
                            className="bi bi-box-arrow-up-right"
                            aria-hidden="true"
                          />
                        )}
                      </>
                    );

                    return href ? (
                      <a
                        key={platform.id}
                        className={styles.platformOption}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {optionContent}
                      </a>
                    ) : (
                      <div
                        key={platform.id}
                        className={`${styles.platformOption} ${styles.platformOptionUnavailable}`}
                        aria-disabled="true"
                      >
                        {optionContent}
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                className="btn-df-ghost mt-3"
                onClick={() => setShowBuyPicker(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {showCartDrawer && (
        <div
          className={styles.drawerOverlay}
          onClick={() => setShowCartDrawer(false)}
          role="presentation"
        >
          <aside
            className={styles.cartDrawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className={styles.drawerHeader}>
              <div>
                <h2 id="cart-drawer-title" className={styles.drawerTitle}>
                  Adicionar ao carrinho
                </h2>
                <p className={styles.drawerDescription}>
                  Escolha a plataforma de{" "}
                  <strong>{game.title || game.name}</strong>.
                </p>
              </div>

              <button
                type="button"
                className={styles.drawerClose}
                aria-label="Fechar carrinho"
                onClick={() => setShowCartDrawer(false)}
              >
                <i className="bi bi-x-lg" />
              </button>
            </header>

            <div className={styles.drawerList}>
              {platformOfferRows.length === 0 ? (
                <p className={styles.drawerEmpty}>
                  Este jogo não possui plataformas cadastradas.
                </p>
              ) : (
                platformOfferRows.map(({ platform, bestOffer }) => {
                  const cartItem = getCartItemForPlatform(platform.id);
                  const isPending =
                    pendingCartPlatformId === Number(platform.id);
                  const isBusy = pendingCartPlatformId !== null;
                  const iconUrl =
                    platform.icon_url ?? platform.iconUrl ?? null;

                  return (
                    <div className={styles.drawerRow} key={platform.id}>
                      <div className={styles.drawerPlatformInfo}>
                        <div className={styles.drawerPlatformTitle}>
                          {iconUrl ? (
                            <img src={iconUrl} alt="" />
                          ) : (
                            <i
                              className="bi bi-controller"
                              aria-hidden="true"
                            />
                          )}
                          <strong>{platform.name}</strong>
                        </div>

                        <span className={styles.drawerPlatformDetail}>
                          {bestOffer
                            ? `${formatCurrency(
                                bestOffer.price,
                                bestOffer.currency,
                              )}${bestOffer.store?.name ? ` · ${bestOffer.store.name}` : ""}`
                            : "Sem oferta cadastrada"}
                        </span>
                      </div>

                      {cartItem ? (
                        <div className={styles.drawerControls}>
                          <button
                            type="button"
                            className={styles.drawerQtyButton}
                            aria-label={`Diminuir quantidade de ${platform.name}`}
                            title={
                              cartItem.quantity === 1
                                ? "Remover do carrinho"
                                : "Diminuir quantidade"
                            }
                            disabled={isBusy}
                            onClick={() =>
                              handleCartQuantity(cartItem, "decrease")
                            }
                          >
                            <i className="bi bi-dash" />
                          </button>

                          <span className={styles.drawerQty}>
                            {cartItem.quantity}
                          </span>

                          <button
                            type="button"
                            className={styles.drawerQtyButton}
                            aria-label={`Aumentar quantidade de ${platform.name}`}
                            disabled={isBusy}
                            onClick={() =>
                              handleCartQuantity(cartItem, "increase")
                            }
                          >
                            <i className="bi bi-plus" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={styles.drawerAddButton}
                          aria-label={`Adicionar ${game.title || game.name} para ${platform.name}`}
                          disabled={pendingCartPlatformId !== null}
                          onClick={() => handleAddToCart(platform)}
                        >
                          {isPending ? (
                            <span className="spinner-border spinner-border-sm" />
                          ) : (
                            <i className="bi bi-plus-lg" />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <footer className={styles.drawerFooter}>
              <span>
                {totalGameQuantity}{" "}
                {totalGameQuantity === 1 ? "unidade" : "unidades"} deste jogo
                no carrinho
              </span>
              <button
                type="button"
                onClick={() => setShowCartDrawer(false)}
              >
                Concluir
              </button>
            </footer>
          </aside>
        </div>
      )}
    </>
  );
}
