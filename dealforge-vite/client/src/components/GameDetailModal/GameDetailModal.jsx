import { platformIcons } from '../../data/mockData';
import { useReducer, useRef, useState } from 'react';
import styles from './GameDetailModal.module.css';
import { Icon, Input, Button } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';

export default function GameDetailModal({ game, onClose }) {
  // Se não houver jogo selecionado, não renderiza nada
  if (!game) return null;
  
  // Converte o objeto de plataformas em array para poder ordenar e listar
  const platforms = Object.entries(game.platforms || {});

  // Ordena os preços da menor para a maior
  const sortedPlatforms = [...platforms].sort((a, b) => a[1].price - b[1].price);

  // Pega a melhor plataforma já ordenada
  const bestPlatformKey = sortedPlatforms[0]?.[0];
  const bestPlatformInfo = bestPlatformKey
    ? platformIcons[bestPlatformKey] || { icon: 'bi-controller', label: bestPlatformKey }
    : null;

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
    console.log("dragY:", dragY);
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
    const dia =  String(dataAleatoria.getDate()).padStart(2, "0");
    const mes = String(dataAleatoria.getMonth() + 1).padStart(2, "0");
    const ano = String(dataAleatoria.getFullYear()).padStart(2, "0");

  return (
    // Camada escura por trás do modal
    // Clicar nela fecha o modal
    <div className={styles.overlay} onClick={onClose}>
      {/* Caixa principal do modal */}
      {/* stopPropagation impede que o clique dentro feche o modal */}
      <div className={styles.modal} onClick={(e) => e.stopPropagation()} style={{
        transform: `translateY(${dragY}px)`,
        transition: isDragging ? 'none' : 'transform 0.25s ease',
        willChange: 'transform',
      }}>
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
            style={{ touchAction: 'none' }}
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
              DF <ConfirmationNumberOutlinedIcon/> {game.bestPrice.discount}% OFF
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
                  icon: 'bi-controller',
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
          <div className={styles.descriptionBlock}>
            <p className={styles.description}>{game.description}</p>
          </div>

          {/* Área de preço / destaque no final */}
          {game.bestPrice && (
            <div className={styles.priceCard}>
              <div className={styles.priceLabel}>Melhor preço</div>

              <div className={styles.priceRow}>
                <div className={styles.priceValue}>
                  R$ {game.bestPrice.value?.toFixed(2)}
                </div>

                <div className={styles.priceMeta}>
                  <div className={styles.pricePlatform}>
                    {game.bestPrice.platform}
                  </div>

                  {game.bestPrice.discount > 0 && (
                    <div className={styles.priceOriginal}>
                      R$ {game.platforms[bestPlatformKey].originalPrice.toFixed(2)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Botões de ação */}
           <div className={styles.actions}>
            <button type="button" className={styles.primaryButton}>
              <i className="bi bi-cart-plus" />
              Adicionar ao Carrinho
            </button>

            <button type="button" className={styles.secondaryButton}>
              <i className="bi bi-box-arrow-up-right" />
            </button>
          </div>
        </div>
      </div>
      <div className={styles.modalInfo} onClick={(e) => e.stopPropagation()} style={{
        transform: `translateY(${dragY}px)`,
        transition: isDragging ? 'none' : 'transform 0.25s ease',
        willChange: 'transform',
      }}>
        <div className={styles.priceCard}>
          <div className={styles.priceCardHeader}>
            <div className={styles.priceLabel}>
            Melhor Preço
            </div>
            <div className={styles.priceExpire}>
           • Expira em:{dia}/{mes}/{ano} •
            </div>
          </div>
          <div className={styles.priceRow}>
            <div className={styles.priceValue}>
              {game.bestPrice?.discount > 0 && (
                <div className={styles.discountPercentage}>
                  -{game.bestPrice.discount}%
                </div> )}
                <div>
                  R$ {game.bestPrice.value?.toFixed(2)}
                </div>
            </div>
                <div className={styles.priceMeta}>
                  <div className={styles.pricePlatform}>
                    {game.bestPrice.platform}
                  </div>

                  {game.bestPrice.discount > 0 && (
                    <div className={styles.priceOriginal}>
                      R$ {game.platforms[bestPlatformKey].originalPrice.toFixed(2)}
                    </div>
                  )}
                </div>
          </div>
          <Button sx={{
            width: '100%',
            maxHeight: '48px',
            marginY: '10px',
            backgroundColor: 'rgba(255,255,255,0.2)',
            color: '#fff',
            borderRadius: '999px',
            border: '1px solid #fff',
            backdropFilter: 'blur(10px)',
            textTransform: 'none',
            fontSize: '1.3rem',
            justifyContent: 'space-between',
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.6)',
                color: '#000'
              },
              '& i': {
                fontSize: '1.5rem',
                m: '5px'
              }
            }}>
              <i className={`bi ${bestPlatformInfo.icon}`}/> Disponível via {game.bestPrice.platform} <i className="bi bi-box-arrow-up-right"/>
              </Button>
        </div>
        <div className={styles.platformComparison}>
          {sortedPlatforms.slice(1).map(([key, val], index) => {
            const pInfo = platformIcons[key] || {
              icon: 'bi-controller',
              color: '#555',
              label: key,
          };

            return (
              <div key={key}>
                <div className={styles.priceRowOthers}>
                    <div className={styles.priceValueOthers}>
                      {val.discount > 0 && (
                      <div className={styles.discountPercentageOthers}>-{val.discount}%</div>
                      )}
                      R$ {val.price.toFixed(2)}
                      </div>
                    <div className={styles.priceOriginal}>R$ {val.originalPrice.toFixed(2)}</div>
                </div>

                <div>
                  <Button sx={{
                      width: '100%',
                      maxHeight: '48px',
                      marginY: '10px',
                      backgroundColor: 'rgba(255,255,255,0.2)',
                      color: '#fff',
                      borderRadius: '999px',
                      border: '1px solid #fff',
                      backdropFilter: 'blur(10px)',
                      textTransform: 'none',
                      fontSize: '1.3rem',
                      justifyContent: 'space-between',
                        '&:hover': {
                          backgroundColor: 'rgba(255,255,255,0.6)',
                          color: '#000'
                        },
                        '& i': {
                          fontSize: '1.5rem',
                          m: '5px'
                        }
                    }}>
                        <i className={`bi ${pInfo.icon}`}/> Disponível via {pInfo.label} <i className="bi bi-box-arrow-up-right"/>
                    </Button>
                </div>
              </div>
            );
          })}

        </div>
      </div>
    </div>
  );
}