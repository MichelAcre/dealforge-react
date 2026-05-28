import { platformIcons } from "../../data/mockData";
import { Button } from "@chakra-ui/react";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";
import styles from "./ModalInfo.module.css";
import { useCart } from "../../context/CartContext";

export default function ModalInfo({
  game,
  bestPlatformKey,
  bestPlatformInfo,
  sortedPlatforms,
  showAllPlatforms,
  setShowAllPlatforms,
  expiraEm,
  dragStyle,
}) {
  const { cart, addToCart } = useCart();
  const isCarted = cart.some(
    (item) => item.game.id === game.id && item.platform === bestPlatformKey,
  );
  return (
    <div
      className={styles.modalInfo}
      onClick={(e) => e.stopPropagation()}
      style={dragStyle}
    >
      <div className={styles.priceCard}>
        <div className={styles.priceCardHeader}>
          <div className={styles.priceLabel}>Melhor Preço</div>
          <div className={styles.priceExpire}>• Expira em: {expiraEm} •</div>
        </div>

        <div className={styles.priceRow}>
          <div className={styles.priceValue}>
            {game.bestPrice?.discount > 0 && (
              <div className={styles.discountPercentage}>
                -{game.bestPrice.discount}%
              </div>
            )}
            <div>R$ {game.bestPrice?.value?.toFixed(2)}</div>
          </div>

          <div className={styles.priceMeta}>
            <div className={styles.pricePlatform}>
              {game.bestPrice?.platform}
            </div>

            {game.bestPrice?.discount > 0 && (
              <div className={styles.priceOriginal}>
                R${" "}
                {game.platforms?.[bestPlatformKey]?.originalPrice?.toFixed(2)}
              </div>
            )}
          </div>
        </div>

        <a className={styles.platformButton} href="#">
          <i className={`bi ${bestPlatformInfo?.icon || "bi-controller"}`} />{" "}
          Disponível via {game.bestPrice?.platform}{" "}
          <i className="bi bi-box-arrow-up-right" />
        </a>
      </div>

      <div className={styles.platformComparison}>
        {sortedPlatforms
          .slice(1, showAllPlatforms ? sortedPlatforms.length : 1)
          .map(([key, val]) => {
            const pInfo = platformIcons[key] || {
              icon: "bi-controller",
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

                <a className={styles.platformButton} href="#">
                  <i className={`bi ${pInfo.icon}`} /> Disponível via{" "}
                  {pInfo.label} <i className="bi bi-box-arrow-up-right" />
                </a>
              </div>
            );
          })}

        {sortedPlatforms.length > 1 && (
          <div className={styles.moreBtn}>
            <Button
              alignItems="center"
              p={"0"}
              variant="ghost"
              onClick={() => setShowAllPlatforms((v) => !v)}
            >
              {!showAllPlatforms ? (
                <p>
                  outros <i className="bi bi-arrow-down-short" />
                </p>
              ) : (
                <p>
                  menos <i className="bi bi-arrow-up-short" />
                </p>
              )}
            </Button>
          </div>
        )}
      </div>

      <div className={styles.systemReqs}>
        <h1>Requisitos Mínimos</h1>

        <div className={styles.pcReqs}>
          {game.sysReqs?.os}
          <p>Sistema</p>

          {game.sysReqs?.cpu}
          <p>Processador</p>

          {game.sysReqs?.ram}
          <p>Memória RAM</p>

          {game.sysReqs?.gpu}
          <p>Placa de Vídeo</p>

          {game.sysReqs?.storage}
          <p>Armazenamento</p>
        </div>

        <a className={styles.addInfo} href="#">
          <div>
            Informações Adicionais
            <p>acesse a página da desenvolvedora</p>
          </div>
          <i className="bi bi-box-arrow-up-right" />
        </a>
      </div>

      <div className={styles.actionButtons}>
        <Button
          roundedBottomLeft="15px"
          roundedTopLeft="15px"
          bg="#D20751"
          color="white"
          fontWeight="800"
          p={{ base: "30px 40px", md: "30px 50px" }}
        >
          Comprar
        </Button>

        <div style={{ height: "100%", width: "3px", background: "#300006" }} />

        {isCarted ? (
          <Button
            roundedBottomRight="15px"
            roundedTopRight="15px"
            bg="#D20751"
            color="white"
            p={{ base: "30px 25px", md: "30px 15px" }}
          >
            <p>No Carrinho</p>
          </Button>
        ) : (
          <Button
            roundedBottomRight="15px"
            roundedTopRight="15px"
            bg="#D20751"
            color="white"
            p={{ base: "30px 25px", md: "30px 15px" }}
            onClick={() =>
              addToCart({
                game,
                platform: bestPlatformKey,
              })
            }
          >
            <AddShoppingCartIcon fontSize="40pt" />
          </Button>
        )}
      </div>
    </div>
  );
}
