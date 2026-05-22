import { platformIcons } from "../../data/mockData";
import { useRef, useState, useEffect, useLayoutEffect } from "react";
import styles from "./GameDetailModal.module.css";
import { Button } from "@chakra-ui/react";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";

export default function GameDetailModal({ game, onClose }) {
  // Se não houver jogo selecionado, não renderiza nada
  if (!game) return null;

  // Converte o objeto de plataformas em array para poder ordenar e listar
  const platforms = Object.entries(game.platforms || {});

  // Ordena os preços da menor para a maior
  const sortedPlatforms = [...platforms].sort(
    (a, b) => a[1].price - b[1].price,
  );

  // Pega a melhor plataforma já ordenada
  const bestPlatformKey = sortedPlatforms[0]?.[0];
  const bestPlatformInfo = bestPlatformKey
    ? platformIcons[bestPlatformKey] || {
        icon: "bi-controller",
        label: bestPlatformKey,
      }
    : null;

  const [showAllPlatforms, setShowAllPlatforms] = useState(false);
  const [visiblePlatforms, setVisiblePlatforms] = useState(0);

  const rightRef = useRef(null);
  const leftRef = useRef(null);

  useLayoutEffect(() => {
    if (!rightRef.current || !leftRef.current) {
      return;
    }

    const alturaEsquerda = leftRef.current.offsetHeight;
    const alturaDireita = rightRef.current.offsetHeight;

    console.log(`${alturaEsquerda * 1.5}, ${alturaDireita}, ${visiblePlatforms}`)
    if (
      alturaEsquerda * 1.3 > alturaDireita &&
      visiblePlatforms < sortedPlatforms.length - 1
    ) {
      setVisiblePlatforms((v) => v + 1);
    }
  }, [visiblePlatforms, game.id]);

  useEffect(() => {
    setShowAllPlatforms(false);
  }, [game.id]);

  // Estado para o efeito de arrasto
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Guarda a posição inicial do clique/toque
  const startYRef = useRef(0);
  const dragYRef = useRef(0);

  // Quanto precisa arrastar para fechar
  const CLOSE_THRESHOLD = 360;
  // Quantos pixels precisam se mexer para considerar um clique
  const CLICK_THRESHOLD = 8;

  // Começa o arrasto
  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);

    startYRef.current = e.clientY;
    dragYRef.current = 0;

    // Faz o handle continuar recebendo os eventos do ponteiro
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  // Atualiza o arrasto
  const handlePointerMove = (e) => {
    if (!isDragging) return;

    const delta = e.clientY - startYRef.current;
    // Só deixa arrastar para baixo
    const nextY = Math.max(0, delta);

    dragYRef.current = nextY;
    setDragY(nextY);
  };

  // Finaliza o arrasto
  const handlePointerUp = (e) => {
    // Se não tiver em estado de arraste, ignora a função
    if (!isDragging) return;

    setIsDragging(false);

    // Libera o controle do mouse capturado na função pointerDown
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    // Se o usuário arrastou o suficiente, o modal fecha
    if (dragYRef.current < CLICK_THRESHOLD) {
      onClose();
      return;
    } else if (dragYRef.current > CLOSE_THRESHOLD) {
      onClose();
      return;
    }

    dragYRef.current = 0;
    setDragY(0);
  };

  /* variáveis para data aleatória */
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
    // Camada escura por trás do modal
    // Clicar nela fecha o modal
    <div className={`${styles.overlay} d-flex flex-wrap`} onClick={onClose}>
      {/* Caixa principal do modal */}
      {/* stopPropagation impede que o clique dentro feche o modal */}
      <div
        ref={leftRef}
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: `translateY(${dragY}px)`,
          transition: isDragging ? "none" : "transform 0.25s ease",
          willChange: "transform",
        }}
      >
        {/* Cabeçalho com imagem */}
        <div className={styles.header}>
          <img
            src={game.coverImage}
            alt={game.title}
            className={styles.cover}
          />

          {/* Degradê por cima da imagem para dar contraste */}
          <div className={styles.headerOverlay} />

          {/* Botão de fechar no canto superior direito */}
          <div
            className={styles.dragHandle}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onClick={(e) => e.stopPropagation()}
            style={{ touchAction: "none" }}
          >
            <div className={styles.dragBar} />
          </div>

          {/* Botão de desejo no canto superior esquerdo */}
          <button
            type="button"
            className={styles.heartButton}
            aria-label="Adicionar aos favoritos"
          >
            <i className="bi bi-heart" />
          </button>

          {/* Badge de desconto, se existir */}
          {game.bestPrice?.discount > 0 && (
            <div className={styles.discountBadge}>
              DF <ConfirmationNumberOutlinedIcon /> {game.bestPrice.discount}%
              OFF
            </div>
          )}
        </div>

        {/* Conteúdo textual do modal */}
        <div className={styles.content}>
          {/* Linha principal: título à esquerda, plataformas à direita */}
          <div className={styles.titleRow}>
            <div className={styles.titleBlock}>
              <h2 className={styles.title}>{game.title}</h2>
              <div className={styles.developer}>{game.developer}</div>

              {/* Avaliação com estrelas */}
              <div className={styles.ratingRow}>
                <i className="bi bi-star-fill" />
                <span>{game.rating}</span>
              </div>
            </div>

            {/* Coluna da direita com plataformas */}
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

          {/* Tags / gêneros */}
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

          {/* Descrição */}
          <div  className={styles.descriptionBlock} >
            <p className={styles.description}>{game.description}</p>
          </div>
        </div>
      </div>
      <div
        ref={rightRef}
        className={styles.modalInfo}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: `translateY(${dragY}px)`,
          transition: isDragging ? "none" : "transform 0.25s ease",
          willChange: "transform",
        }}
      >
        <div className={styles.priceCard}>
          <div className={styles.priceCardHeader}>
            <div className={styles.priceLabel}>Melhor Preço</div>
            <div className={styles.priceExpire}>
              • Expira em:{dia}/{mes}/{ano} •
            </div>
          </div>
          <div className={styles.priceRow}>
            <div className={styles.priceValue}>
              {game.bestPrice?.discount > 0 && (
                <div className={styles.discountPercentage}>
                  -{game.bestPrice.discount}%
                </div>
              )}
              <div>R$ {game.bestPrice.value?.toFixed(2)}</div>
            </div>
            <div className={styles.priceMeta}>
              <div className={styles.pricePlatform}>
                {game.bestPrice.platform}
              </div>

              {game.bestPrice.discount > 0 && (
                <div className={styles.priceOriginal}>
                  R$ {game.platforms?.[bestPlatformKey]?.originalPrice.toFixed(2)}
                </div>
              )}
            </div>
          </div>
          <a className={styles.platformButton} href="">
            <i className={`bi ${bestPlatformInfo.icon}`} /> Disponível via{" "}
            {game.bestPrice.platform} <i className="bi bi-box-arrow-up-right" />
          </a>
        </div>
        <div className={styles.platformComparison}>
          {sortedPlatforms
            .slice(
              1,
              showAllPlatforms ? sortedPlatforms.length : visiblePlatforms + 1,
            )
            .map(([key, val]) => {
              const pInfo = platformIcons[key] || {
                icon: "bi-controller",
                color: "#555",
                label: key,
              };

              return (
                <div key={key}>
                  <div className={styles.priceRowOthers}>
                    <div className={styles.priceValueOthers}>
                      {val.discount > 0 && (
                        <div className={styles.discountPercentageOthers}>
                          -{val.discount}%
                        </div>
                      )}
                      R$ {val.price.toFixed(2)}
                    </div>
                    <div className={styles.priceOriginal}>
                      R$ {val.originalPrice.toFixed(2)}
                    </div>
                  </div>

                  <div>
                    <a className={styles.platformButton} href="">
                      <i className={`bi ${pInfo.icon}`} /> Disponível via{" "}
                      {pInfo.label} <i className="bi bi-box-arrow-up-right" />
                    </a>
                  </div>
                </div>
              );
            })}
        </div>
          {sortedPlatforms.length - 1 > visiblePlatforms && (
            <div className={styles.moreBtn}>
            <Button
            alignItems={"center"}
              variant="plain"
              onClick={() => setShowAllPlatforms((v) => !v)}
              >
              {!showAllPlatforms ? (
                <p>
                  outros <i className="bi bi-arrow-down-short"></i>
                </p>
              ) : (
                <p>
                  menos <i className="bi bi-arrow-up-short"></i>
                </p>
              )}
            </Button>
              </div>
          )}
        <div className={styles.systemReqs}>
          <h1>Requisitos Mínimos</h1>
          <div className={styles.pcReqs}>
            {game.sysReqs.os}
            <p>Sistema</p>
            {game.sysReqs.cpu}
            <p>Processador</p>
            {game.sysReqs.ram}
            <p>Memória RAM</p>
            {game.sysReqs.gpu}
            <p>Placa de Vídeo</p>
            {game.sysReqs.storage}
            <p>Armazenamento</p>
          </div>
          <a className={styles.addInfo} href="">
            <div>
              Informações Adicionais
              <p>acesse a página da desenvolvedora</p>
            </div>
            <i className="bi bi-box-arrow-up-right" />
          </a>
        </div>
        <div className={styles.actionButtons}>
          <Button
            roundedBottomLeft={`15px`}
            roundedTopLeft={`15px`}
            bg={`#D20751`}
            color={"white"}
            fontWeight={"800"}
            p={{ base: "30px 40px", md: "30px 50px" }}
          >
            Comprar
          </Button>
          <div
            style={{ height: "100%", width: "3px", background: "#300006" }}
          ></div>
          <Button
            roundedBottomRight={`15px`}
            roundedTopRight={`15px`}
            bg={`#D20751`}
            color={"white"}
            p={{ base: "30px 25px", md: "30px 15px" }}
          >
            <AddShoppingCartIcon fontSize={"40pt"} />
          </Button>
        </div>
      </div>
    </div>
  );
}
