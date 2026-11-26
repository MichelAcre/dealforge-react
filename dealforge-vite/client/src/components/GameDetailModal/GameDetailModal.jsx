import { useEffect, useRef, useState } from "react";
import styles from "./GameDetailModal.module.css";
import ModalGame from "../ModalGame/ModalGame";
import ModalInfo from "../ModalInfo/ModalInfo";

export default function GameDetailModal({ game, onClose }) {
  
const platforms = (Array.isArray(game.offers) ? game.offers : []).map((offer) => [
  offer.store?.slug || offer.store?.name || String(offer.id),
    {
      price: offer.discountedPrice ?? offer.discounted_price ?? 0,
      originalPrice: offer.originalPrice ?? offer.original_price ?? 0,
      discount: offer.discountPercentage ?? offer.discount_percentage ?? 0,
      store: offer.store,
      url: offer.offerUrl ?? offer.offer_url,
      affiliateUrl: offer.affiliateUrl ?? offer.affiliate_url,
      currency: offer.currency,
    },
  ]);
  
  const sortedPlatforms = [...platforms].sort(
    (a, b) => a[1].price - b[1].price,
  );
  
  const bestPlatformKey = sortedPlatforms[0]?.[0];
  const bestPlatformInfo = bestPlatformKey
  ? {
    icon: "bi-controller",
    label: sortedPlatforms[0]?.[1]?.store?.name || bestPlatformKey,
  }
  : null;
  
  const [showAllPlatforms, setShowAllPlatforms] = useState(false);
  
  useEffect(() => {
    setShowAllPlatforms(false);
  }, [game.id]);
  
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  
  const startYRef = useRef(0);
  const dragYRef = useRef(0);
  
  if (!game) return null;
  
  const CLOSE_THRESHOLD = 360;
  const CLICK_THRESHOLD = 8;

  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);

    startYRef.current = e.clientY;
    dragYRef.current = 0;

    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;

    const delta = e.clientY - startYRef.current;
    const nextY = Math.max(0, delta);

    dragYRef.current = nextY;
    setDragY(nextY);
  };

  const handlePointerUp = (e) => {
    if (!isDragging) return;

    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    if (dragYRef.current < CLICK_THRESHOLD) {
      onClose();
      return;
    }

    if (dragYRef.current > CLOSE_THRESHOLD) {
      onClose();
      return;
    }

    dragYRef.current = 0;
    setDragY(0);
  };

  const dragStyle = {
    transform: `translateY(${dragY}px)`,
    transition: isDragging ? "none" : "transform 0.25s ease",
    willChange: "transform",
  };

  const dragHandlers = {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerUp,
    style: { touchAction: "none" },
  };

  const expiraEm =
    sortedPlatforms[0]?.[1]?.expiresAt ||
    sortedPlatforms[0]?.[1]?.expires_at ||
    null;

  return (
    <div className={`${styles.overlay} d-flex flex-wrap`} onClick={onClose}>
      <ModalGame
        game={game}
        sortedPlatforms={sortedPlatforms}
        dragStyle={dragStyle}
        dragHandlers={dragHandlers}
      />

      <ModalInfo
        game={game}
        bestPlatformKey={bestPlatformKey}
        bestPlatformInfo={bestPlatformInfo}
        sortedPlatforms={sortedPlatforms}
        showAllPlatforms={showAllPlatforms}
        setShowAllPlatforms={setShowAllPlatforms}
        expiraEm={
          expiraEm
            ? new Date(expiraEm).toLocaleDateString("pt-BR")
            : "Sem expiração"
        }
        dragStyle={dragStyle}
      />
    </div>
  );
}
