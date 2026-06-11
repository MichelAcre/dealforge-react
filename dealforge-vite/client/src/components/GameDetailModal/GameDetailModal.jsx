import { useEffect, useRef, useState } from "react";
import { platformIcons } from "../../data/mockData";
import styles from "./GameDetailModal.module.css";
import ModalGame from "../ModalGame/ModalGame";
import ModalInfo from "../ModalInfo/ModalInfo";

export default function GameDetailModal({ game, onClose }) {
  if (!game) return null;

  const platforms = Object.entries(game.platforms || {});

  const sortedPlatforms = [...platforms].sort(
    (a, b) => a[1].price - b[1].price
  );

  const bestPlatformKey = sortedPlatforms[0]?.[0];
  const bestPlatformInfo = bestPlatformKey
    ? platformIcons[bestPlatformKey] || {
        icon: "bi-controller",
        label: bestPlatformKey,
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

  const dataHoje = new Date();
  const dataFinal = new Date(new Date().getFullYear(), 11, 31);
  const inicio = Number(dataHoje);
  const final = Number(dataFinal);
  const randomTimeStamp = Math.round(Math.random() * (final - inicio) + inicio);
  const dataAleatoria = new Date(randomTimeStamp);
  const dia = String(dataAleatoria.getDate()).padStart(2, "0");
  const mes = String(dataAleatoria.getMonth() + 1).padStart(2, "0");
  const ano = String(dataAleatoria.getFullYear()).padStart(2, "0");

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
        expiraEm={`${dia}/${mes}/${ano}`}
        dragStyle={dragStyle}
      />
    </div>
  );
}