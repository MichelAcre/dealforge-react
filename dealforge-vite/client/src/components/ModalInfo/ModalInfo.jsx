import { platformIcons } from "../../data/mockData";
import {
  Button,
  Group,
  IconButton,
  Menu,
  Box,
  Flex,
  ButtonGroup,
} from "@chakra-ui/react";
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
  const { cart, addToCart, increaseQuantity, decreaseQuantity } = useCart();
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
            borderRadius="15px"
              _hover={{ bg: "#4e0012", border: "1px solid #fff"}}
              alignItems="center"
              variant="ghost"
              p="5px"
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
        <Menu.Root positioning={{ placement: "top-end" }}>
          <Group attached>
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
            <div
              style={{ height: "100%", width: "3px", background: "#300006" }}
            />
            <Menu.Trigger asChild>
              <IconButton
                aria-label="Adicionar ao carrinho"
                roundedBottomRight="15px"
                roundedTopRight="15px"
                bg="#D20751"
                color="white"
                p={{ base: "30px 25px", md: "30px 15px" }}
              >
                <AddShoppingCartIcon fontSize="60pt" />
              </IconButton>
            </Menu.Trigger>
          </Group>
          <Menu.Positioner>
            <Menu.Content bg="#300006" borderRadius="15px" p="6px" gap="5">
              {sortedPlatforms.map(([key, val], index) => {
                const pInfo = platformIcons[key] || {
                  icon: "bi-controller",
                  label: key,
                };
                const isBestDeal = index === 0;
                const isCarted = cart.some(
                  (item) => item.game.id === game.id && item.platform === key,
                );
                const cartItem = cart.find(
                  (item) => item.game.id === game.id && item.platform === key,
                );
                return (
                  <Flex
                    bg={isBestDeal ? "#D20751" : "transparent"}
                    border={isBestDeal ? "2px solid gold" : "2px solid silver"}
                    borderRadius="20px"
                    fontSize="1rem"
                    px="5px"
                    py="3px"
                    gap="1"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <div className="d-flex gap-2 align-items-center">
                      <i className={`bi ${pInfo.icon} fs-4 ms-1`} />
                      {isBestDeal && (
                        <span className={styles.bestOffer}>
                          🔥 Melhor Oferta
                        </span>
                      )}
                      {pInfo.label}
                      {" R$ "}
                      {val.price.toFixed(2)}
                    </div>
                    {isCarted ? (
                      <ButtonGroup
                        variant="ghost"
                        size="xs"
                        _hover={{ bg: "#4e0012", border: "1px solid #fff" }}
                        borderRadius="15px"
                      >
                        <Button
                          borderTopLeftRadius="15px"
                          borderBottomLeftRadius="15px"
                          _hover={{
                            bg: "#76001c",
                            borderEnd: "1px solid #fff",
                          }}
                          onClick={() =>
                            increaseQuantity({
                              game,
                              platform: key,
                            })
                          }
                        >
                          <i className="bi bi-plus" />
                        </Button>
                        <span>{cartItem.quantity}</span>
                        <Button
                          borderTopRightRadius="15px"
                          borderBottomRightRadius="15px"
                          _hover={{
                            bg: "#76001c",
                            borderStart: "1px solid #fff",
                          }}
                          onClick={() =>
                            decreaseQuantity({
                              game,
                              platform: key,
                            })
                          }
                        >
                          <i class="bi bi-dash" />
                        </Button>
                      </ButtonGroup>
                    ) : (
                      <Button
                      borderRadius="15px"
                        _hover={{
                          bg: "#76001c",
                          border: "1px solid #fff",
                        }}
                        size="sm"
                        bg="transparent"
                        color="#fff"
                        px="1"
                        onClick={() =>
                          addToCart({
                            game,
                            platform: key,
                          })
                        }
                      >
                        <i className="bi bi-plus text-center lh-sm">Carrinho</i>
                      </Button>
                    )}
                  </Flex>
                );
              })}
            </Menu.Content>
          </Menu.Positioner>
        </Menu.Root>
      </div>
    </div>
  );
}
