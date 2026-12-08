import { useEffect, useState } from "react";
import styles from "./ModalInfo.module.css";

const safeOfferUrl = (value) => {
  if (typeof value !== "string" || !value.trim()) return "";

  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.href
      : "";
  } catch {
    return "";
  }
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

function StoreIcon({ store }) {
  if (store?.logoUrl) {
    return (
      <img
        src={store.logoUrl}
        alt=""
        className={styles.storeLogo}
        onError={(event) => {
          event.currentTarget.style.display = "none";
          event.currentTarget.nextElementSibling?.removeAttribute("hidden");
        }}
      />
    );
  }

  return <i className="bi bi-shop" aria-hidden="true" />;
}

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
  expiraEm,
  onRequestBuy,
  onRequestCart,
}) {
  const [selectedOs, setSelectedOs] = useState("windows");
  const [showAllOffers, setShowAllOffers] = useState(false);

  useEffect(() => {
    setShowAllOffers(false);
  }, [game?.id]);

  const offers = Array.isArray(sortedPlatforms) ? sortedPlatforms : [];

  const primaryOffer = offers[0]?.[1] ?? null;

  const secondaryOffers = showAllOffers
    ? offers.slice(1)
    : offers.slice(1, 2);

  const hasMoreOffers = offers.length > 2;

  const requirementsByOs = game.requirementsByOs ?? {};

  const availableOperatingSystems = OPERATING_SYSTEMS.filter(
    (system) => requirementsByOs[system.key],
  );

  const selectedOsKey = requirementsByOs[selectedOs]
    ? selectedOs
    : availableOperatingSystems[0]?.key;

  const selectedRequirements = requirementsByOs[selectedOsKey] ?? {};

  return (
    <div className={styles.modalInfo}>
      {/* Ofertas e comparação de preços */}
      <div className={styles.offersSection}>
        {primaryOffer ? (
          <>
            <div className={styles.offersGroup}>
              {/* Menor oferta */}
              <div className={styles.priceCard}>
                <div className={styles.priceCardHeader}>
                  <div className={styles.priceLabel}>
                    {primaryOffer.currency === "BRL"
                      ? "Melhor Preço"
                      : `Menor oferta em ${primaryOffer.currency}`}
                  </div>

                  <div className={styles.priceExpire}>
                    Expira em: {expiraEm || "Sem expiração"}
                  </div>
                </div>

                <div className={styles.priceRow}>
                  <div className={styles.priceValue}>
                    {primaryOffer.discount > 0 && (
                      <div className={styles.discountPercentage}>
                        -{primaryOffer.discount}%
                      </div>
                    )}

                    <div>
                      {formatCurrency(
                        primaryOffer.price,
                        primaryOffer.currency,
                      )}
                    </div>
                  </div>

                  <div className={styles.priceMeta}>
                    {primaryOffer.discount > 0 &&
                      Number.isFinite(primaryOffer.originalPrice) && (
                        <div className={styles.priceOriginal}>
                          {formatCurrency(
                            primaryOffer.originalPrice,
                            primaryOffer.currency,
                          )}
                        </div>
                      )}
                  </div>
                </div>

                <OfferLink
                  className={styles.platformButton}
                  href={safeOfferUrl(
                    primaryOffer.url || primaryOffer.affiliateUrl,
                  )}
                >
                  <StoreIcon store={primaryOffer.store} />

                  <span className={styles.storeButtonLabel}>
                    Disponível via {primaryOffer.store?.name || "loja"}
                  </span>

                  <i
                    className="bi bi-box-arrow-up-right"
                    aria-hidden="true"
                  />
                </OfferLink>
              </div>

              {/* Segunda oferta e demais ofertas */}
              {offers.length > 1 && (
                <div className={styles.offerList}>
                  {secondaryOffers.map(([key, offer]) => (
                    <div className={styles.offerRow} key={key}>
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

                          {offer.discount > 0 &&
                            Number.isFinite(offer.originalPrice) && (
                              <span className={styles.offerOriginal}>
                                {formatCurrency(
                                  offer.originalPrice,
                                  offer.currency,
                                )}
                              </span>
                            )}
                        </div>
                      </div>

                      <OfferLink
                        className={styles.platformButton}
                        href={safeOfferUrl(
                          offer.url || offer.affiliateUrl,
                        )}
                      >
                        <StoreIcon store={offer.store} />

                        <span className={styles.storeButtonLabel}>
                          Disponível via {offer.store?.name || "loja"}
                        </span>

                        <i
                          className="bi bi-box-arrow-up-right"
                          aria-hidden="true"
                        />
                      </OfferLink>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Botão para expandir ou recolher ofertas */}
            {hasMoreOffers && (
              <button
                type="button"
                className={styles.moreButton}
                onClick={() => setShowAllOffers((current) => !current)}
                aria-expanded={showAllOffers}
              >
                {showAllOffers ? "menos" : "outros"}

                <i
                  className={`bi bi-chevron-${showAllOffers ? "up" : "down"}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </>
        ) : (
          <div className={styles.emptyOfferState}>
            <i className="bi bi-shop" aria-hidden="true" />
            <p>Nenhuma oferta ativa cadastrada para este jogo.</p>
          </div>
        )}
      </div>

      {/* Requisitos de sistema */}
      <section className={styles.systemReqs} aria-label="Requisitos de sistema">
        <h2 className={styles.sectionTitle}>Requisitos de sistema</h2>

        {availableOperatingSystems.length === 0 ? (
          <p className={styles.noRequirements}>
            Requisitos não cadastrados.
          </p>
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

      {/* Ações principais, mantendo a composição visual da branch Michel. */}
      <div className={styles.actionButtons} aria-label="Ações do jogo">
        <button
          type="button"
          className={styles.buyActionButton}
          onClick={onRequestBuy}
        >
          Comprar
        </button>

        <button
          type="button"
          className={styles.cartActionButton}
          aria-label="Abrir opções do carrinho"
          title="Adicionar ao carrinho"
          onClick={onRequestCart}
        >
          <i className="bi bi-cart-plus" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
