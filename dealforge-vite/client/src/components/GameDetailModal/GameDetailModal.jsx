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

export default function GameDetailModal({ game, onClose }) {
  const { addToCart } = useCart();
  const { showSuccess, showWarning } = useNotification();
  const [showPlatformPicker, setShowPlatformPicker] = useState(false);
  const [addingPlatformId, setAddingPlatformId] = useState(null);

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

  const handlePointerUp = () => {
    finishDragging(true);
  };

  const handlePointerCancel = () => {
    finishDragging(false);
  };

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
        const currencyA = left[1].currency;
        const currencyB = right[1].currency;

        if (currencyA !== currencyB) {
          if (currencyA === "BRL") return -1;
          if (currencyB === "BRL") return 1;
          return currencyA.localeCompare(currencyB);
        }

        return left[1].price - right[1].price;
      });
  }, [game]);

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

      if (showPlatformPicker) {
        setShowPlatformPicker(false);
        return;
      }

      onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [game, showPlatformPicker, onClose]);

  if (!game) return null;

  const bestOffer = sortedPlatforms[0]?.[1];
  const expiresAt = bestOffer
    ? bestOffer.expiresAt
      ? new Date(bestOffer.expiresAt).toLocaleDateString("pt-BR")
      : "Sem expiração"
    : "Sem oferta";

  const handleAdd = async (platform) => {
    setAddingPlatformId(platform.id);

    try {
      const result = await addToCart({ game, platform });

      if (!result) {
        showWarning("Entre na sua conta para adicionar jogos ao carrinho.");
        return;
      }

      setShowPlatformPicker(false);

      if (result.platformPersisted === false) {
        showWarning(
          `${game.title || game.name} foi adicionado, mas a plataforma não foi gravada porque a migration do carrinho ainda não foi aplicada.`,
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
      setAddingPlatformId(null);
    }
  };

  return (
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
          platforms={platforms}
          expiraEm={expiresAt}
          onRequestAdd={() => setShowPlatformPicker(true)}
        />
      </div>

      {showPlatformPicker && (
        <div
          className={styles.pickerOverlay}
          onClick={(event) => {
            event.stopPropagation();
            setShowPlatformPicker(false);
          }}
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
                  Escolha a plataforma
                </h3>
                <p className={styles.pickerDescription}>
                  Selecione onde você quer jogar{" "}
                  <strong>{game.title || game.name}</strong>. O mesmo jogo em
                  plataformas diferentes é salvo como itens separados.
                </p>
              </div>
              <button
                type="button"
                className={styles.pickerClose}
                aria-label="Fechar seleção de plataforma"
                onClick={() => setShowPlatformPicker(false)}
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>

            {platforms.length === 0 ? (
              <p className={styles.pickerEmpty} role="status">
                Este jogo não possui plataformas cadastradas. Não é possível
                adicionar ao carrinho sem escolher uma plataforma real.
              </p>
            ) : (
              <div className={styles.platformOptions}>
                {platforms.map((platform) => (
                  <button
                    key={platform.id}
                    type="button"
                    className={styles.platformOption}
                    disabled={addingPlatformId !== null}
                    onClick={() => handleAdd(platform)}
                  >
                    {addingPlatformId === platform.id ? (
                      <span className="spinner-border spinner-border-sm" />
                    ) : (
                      <i className="bi bi-controller" aria-hidden="true" />
                    )}
                    <span>{platform.name}</span>
                    <i className="bi bi-plus-lg ms-auto" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              className="btn-df-ghost mt-3"
              onClick={() => setShowPlatformPicker(false)}
              disabled={addingPlatformId !== null}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
