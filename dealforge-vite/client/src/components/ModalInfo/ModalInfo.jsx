import { useState } from "react";
import styles from "./ModalInfo.module.css";
import { useCart } from "../../context/CartContext";
import { useNotification } from "../../context/NotificationContext";
import { getCartPlatformLabel } from "../../services/cartUtils";

const safeOfferUrl = (value) => {
  const url = typeof value === "string" ? value.trim() : "";
  return url && url !== "#" ? url : "";
};

const OPERATING_SYSTEMS = [
  { key: "windows", label: "Windows" },
  { key: "macos", label: "macOS" },
  { key: "linux", label: "Linux" },
  { key: "steamos", label: "SteamOS" },
];

const REQUIREMENT_TYPES = [
  { key: "minimum", label: "Mínimos" },
  { key: "recommended", label: "Recomendados" },
];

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

const formatExpiry = (value) => {
  if (!value) return "Sem validade informada";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Validade inválida"
    : `Válida até ${date.toLocaleDateString("pt-BR")}`;
};

function OfferLink({ href, className, children }) {
  if (!href) {
    return (
      <span
        className={`${className} ${styles.platformButtonDisabled}`}
        aria-disabled="true"
        title="Link da oferta não cadastrado"
      >
        {children}
      </span>
    );
  }

  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

export default function ModalInfo({
  game,
  sortedPlatforms,
  platforms = [],
  expiraEm,
  onRequestAdd,
}) {
  const {
    cart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
  } = useCart();
  const { showWarning } = useNotification();
  const [selectedOs, setSelectedOs] = useState("windows");

  const requirementsByOs = game.requirementsByOs ?? {};
  const availableOperatingSystems = OPERATING_SYSTEMS.filter(
    (system) => requirementsByOs[system.key],
  );
  const selectedOsKey = requirementsByOs[selectedOs]
    ? selectedOs
    : availableOperatingSystems[0]?.key;
  const selectedRequirements = requirementsByOs[selectedOsKey] ?? {};
  const bestOffer = sortedPlatforms[0]?.[1];
  const gameCartItems = cart.filter((item) => item.game?.id === game.id);
  const canAdd = platforms.length > 0;

  const runCartAction = async (action, message) => {
    try {
      await action();
    } catch (error) {
      console.error("Erro ao atualizar o carrinho:", error);
      showWarning(error?.message || message);
    }
  };

  return (
    <div className={styles.modalInfo}>
      <div className={styles.priceCard}>
        <div className={styles.priceCardHeader}>
          <div className={styles.priceLabel}>
            {bestOffer
              ? `Menor oferta em ${bestOffer.currency}`
              : "Ofertas cadastradas"}
          </div>
          <div className={styles.priceExpire}>Expira em: {expiraEm}</div>
        </div>

        <div className={styles.priceRow}>
          <div className={styles.priceValue}>
            {bestOffer?.discount > 0 && (
              <div className={styles.discountPercentage}>
                -{bestOffer.discount}%
              </div>
            )}
            <div>{formatCurrency(bestOffer?.price, bestOffer?.currency)}</div>
          </div>

          <div className={styles.priceMeta}>
            <div className={styles.pricePlatform}>
              {bestOffer?.store?.name || "Loja não informada"}
            </div>

            {bestOffer?.discount > 0 && Number.isFinite(bestOffer.originalPrice) && (
              <div className={styles.priceOriginal}>
                {formatCurrency(bestOffer.originalPrice, bestOffer.currency)}
              </div>
            )}
          </div>
        </div>

        <OfferLink
          className={styles.platformButton}
          href={safeOfferUrl(bestOffer?.url || bestOffer?.affiliateUrl)}
        >
          <i className="bi bi-shop" aria-hidden="true" /> Comprar na{" "}
          {bestOffer?.store?.name || "loja"}
          <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
        </OfferLink>
      </div>

      <section className={styles.offerList} aria-label="Ofertas cadastradas">
        <h2 className={styles.sectionTitle}>Comparar ofertas</h2>

        {sortedPlatforms.length === 0 ? (
          <p className={styles.emptyOffers}>
            Nenhuma oferta ativa cadastrada para este jogo.
          </p>
        ) : (
          sortedPlatforms.map(([key, offer], index) => (
            <article className={styles.offerRow} key={key}>
              <div className={styles.offerStore}>
                <i className="bi bi-shop" aria-hidden="true" />
                <div>
                  <div className={styles.offerStoreName}>
                    {offer.store?.name || "Loja não informada"}
                    {index === 0 && (
                      <span className={styles.bestOfferTag}>
                        Menor desta moeda
                      </span>
                    )}
                  </div>
                  <div className={styles.offerExpiry}>
                    {formatExpiry(offer.expiresAt)}
                  </div>
                </div>
              </div>

              <div className={styles.offerPrices}>
                {offer.discount > 0 && (
                  <span className={styles.offerDiscount}>
                    -{offer.discount}%
                  </span>
                )}
                <div className={styles.offerPriceBlock}>
                  <span className={styles.offerPrice}>
                    {formatCurrency(offer.price, offer.currency)}
                  </span>
                  <span className={styles.offerCurrency}>{offer.currency}</span>
                  {offer.discount > 0 && Number.isFinite(offer.originalPrice) && (
                    <span className={styles.offerOriginal}>
                      {formatCurrency(offer.originalPrice, offer.currency)}
                    </span>
                  )}
                </div>
              </div>

              <OfferLink
                className={styles.offerLink}
                href={safeOfferUrl(offer.url || offer.affiliateUrl)}
              >
                Ver oferta <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
              </OfferLink>
            </article>
          ))
        )}
      </section>

      <section className={styles.systemReqs} aria-label="Requisitos de sistema">
        <h2 className={styles.sectionTitle}>Requisitos de sistema</h2>
        {availableOperatingSystems.length === 0 ? (
          <p className={styles.noRequirements}>Requisitos não cadastrados.</p>
        ) : (
          <>
            <div
              className={styles.requirementTabs}
              role="tablist"
              aria-label="Sistema operacional"
            >
              {availableOperatingSystems.map((system) => (
                <button
                  key={system.key}
                  type="button"
                  role="tab"
                  aria-selected={selectedOsKey === system.key}
                  className={
                    selectedOsKey === system.key
                      ? styles.requirementTabActive
                      : styles.requirementTab
                  }
                  onClick={() => setSelectedOs(system.key)}
                >
                  {system.label}
                </button>
              ))}
            </div>
            <div className={styles.requirementTypes}>
              {REQUIREMENT_TYPES.map((type) => {
                const requirement = selectedRequirements[type.key];
                if (!requirement) return null;
                const values = [
                  ["Versão do sistema", requirement.osVersion],
                  ["Processador", requirement.processor],
                  ["Memória RAM", requirement.memory],
                  ["Placa de vídeo", requirement.graphicsCard],
                  ["Armazenamento", requirement.storage],
                  [
                    "Informação adicional",
                    requirement.additionalInformation,
                  ],
                ].filter(([, value]) => String(value ?? "").trim());

                return (
                  <div className={styles.pcReqs} key={type.key}>
                    <h3>{type.label}</h3>
                    {values.length === 0 ? (
                      <p>Sem detalhes informados.</p>
                    ) : (
                      values.map(([label, value]) => (
                        <div className={styles.requirementField} key={label}>
                          <span className={styles.requirementLabel}>
                            {label}
                          </span>
                          <span>{value}</span>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <section className={styles.cartSection} aria-label="Carrinho">
        <h2 className={styles.sectionTitle}>Carrinho</h2>

        {gameCartItems.length === 0 ? (
          <p className={styles.cartEmpty}>
            Este jogo ainda não está no seu carrinho.
          </p>
        ) : (
          <div className={styles.cartLines}>
            {gameCartItems.map((item) => (
              <div className={styles.cartLine} key={item.id}>
                <div className={styles.cartLineInfo}>
                  <i className="bi bi-controller" aria-hidden="true" />
                  <div>
                    <span className={styles.cartLinePlatform}>
                      {getCartPlatformLabel(item, platforms)}
                    </span>
                    <span className={styles.cartLineQuantity}>
                      Quantidade: {item.quantity}
                    </span>
                  </div>
                </div>

                <div className={styles.quantityControls}>
                  <button
                    type="button"
                    className={styles.qtyButton}
                    aria-label="Diminuir quantidade"
                    onClick={() =>
                      runCartAction(
                        () => decreaseQuantity({ item }),
                        "Não foi possível diminuir a quantidade.",
                      )
                    }
                  >
                    <i className="bi bi-dash" />
                  </button>
                  <span className={styles.qtyValue}>{item.quantity}</span>
                  <button
                    type="button"
                    className={styles.qtyButton}
                    aria-label="Aumentar quantidade"
                    onClick={() =>
                      runCartAction(
                        () => increaseQuantity({ item }),
                        "Não foi possível aumentar a quantidade.",
                      )
                    }
                  >
                    <i className="bi bi-plus" />
                  </button>
                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={() =>
                      runCartAction(
                        () => removeFromCart({ item }),
                        "Não foi possível remover o item.",
                      )
                    }
                  >
                    Remover
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          className={styles.actionButton}
          onClick={onRequestAdd}
          disabled={!canAdd}
        >
          <i className="bi bi-cart-plus" aria-hidden="true" />
          {canAdd ? "Adicionar ao carrinho" : "Plataformas não cadastradas"}
        </button>

        <p className={styles.actionHint}>
          {canAdd
            ? "Você escolherá a plataforma antes de adicionar."
            : "Cadastre as plataformas do jogo para habilitar o carrinho."}
        </p>
      </section>
    </div>
  );
}
