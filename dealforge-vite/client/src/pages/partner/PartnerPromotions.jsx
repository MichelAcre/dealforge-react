import {
  getPromoStatus,
  getPromoStatusLabel,
} from "../../services/promoCodeUtils";
import { formatDate, formatPercent } from "../../services/formatting";

const statusStyle = (status) => {
  if (status === "active") {
    return { color: "#52d952", background: "rgba(82,217,82,0.12)" };
  }
  if (status === "expired") {
    return { color: "#ffc107", background: "rgba(255,193,7,0.12)" };
  }
  if (status === "invalid_date") {
    return { color: "#ff6b6b", background: "rgba(255,107,107,0.12)" };
  }
  return { color: "#aaa", background: "rgba(255,255,255,0.08)" };
};

export default function PartnerPromotions({
  codes = [],
  loadingCodes = false,
  codesError = "",
  onReloadCodes,
}) {
  if (loadingCodes && codes.length === 0) {
    return (
      <div
        className="d-flex flex-column align-items-center justify-content-center gap-3"
        style={{ minHeight: 240 }}
        role="status"
      >
        <div className="spinner-border" style={{ color: "var(--df-orange)" }} />
        <span style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}>
          Carregando suas promoções...
        </span>
      </div>
    );
  }

  if (codesError && codes.length === 0) {
    return (
      <div className="df-stat-card" style={{ padding: "2rem" }}>
        <div className="text-center">
          <i
            className="bi bi-exclamation-triangle"
            style={{ fontSize: "2rem", color: "var(--df-orange)" }}
          />
          <h1 className="df-title" style={{ fontSize: "1.3rem", marginTop: 12 }}>
            Promoções indisponíveis
          </h1>
          <p style={{ color: "var(--df-text-muted)", fontSize: "0.9rem" }}>
            {codesError}
          </p>
          {onReloadCodes && (
            <button type="button" className="btn-df-primary" onClick={onReloadCodes}>
              <i className="bi bi-arrow-clockwise me-1" /> Tentar novamente
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
          Minhas Promoções
        </h1>
        <p
          style={{
            color: "var(--df-text-muted)",
            fontSize: "0.85rem",
            margin: 0,
          }}
        >
          Campanhas vinculadas aos códigos criados pela sua conta, incluindo
          ativas, expiradas e inativas.
        </p>
      </div>

      {codesError && (
        <div
          className="df-stat-card mb-4"
          style={{
            borderColor: "rgba(255, 193, 7, 0.45)",
            padding: "1rem 1.25rem",
          }}
          role="status"
        >
          <div style={{ color: "#ffc107", fontWeight: 700, fontSize: "0.85rem" }}>
            <i className="bi bi-exclamation-triangle me-1" />
            Atualização parcial
          </div>
          <div
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.8rem",
              marginTop: 4,
            }}
          >
            {codesError} A lista abaixo reflete a última consulta concluída.
          </div>
        </div>
      )}

      {codes.length === 0 ? (
        <div className="df-stat-card text-center" style={{ padding: "2rem" }}>
          <i
            className="bi bi-tag"
            style={{ fontSize: "2rem", color: "var(--df-text-muted)" }}
          />
          <p className="mt-3 mb-0" style={{ color: "var(--df-text-muted)" }}>
            Nenhuma promoção cadastrada até o momento.
          </p>
        </div>
      ) : (
        <div className="row g-3">
          {codes.map((promo) => {
            const storeNames =
              Array.isArray(promo.stores) && promo.stores.length > 0
                ? promo.stores
                    .map((store) =>
                      typeof store === "string" ? store : store.name,
                    )
                    .filter(Boolean)
                    .join(", ")
                : promo.storeNames || "Lojas não informadas";

            const status = getPromoStatus(promo);
            const expiresAt = promo.expiresAt ?? promo.expiry;
            const discount = Number(
              promo.discountPercentage ?? promo.discount_percentage,
            );
            const hasDiscount = Number.isFinite(discount);

            return (
              <div className="col-12 col-md-6 col-xl-4" key={promo.id || promo.code}>
                <div
                  className="df-stat-card h-100"
                  style={{
                    padding: "1.25rem",
                    border: "1px solid rgba(255,255,255,0.07)",
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-2 gap-2">
                    <span
                      style={{
                        fontFamily: "var(--df-font-display)",
                        fontWeight: 800,
                        color: "white",
                        minWidth: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={promo.game?.title || promo.game?.name || "Campanha"}
                    >
                      {promo.game?.title || promo.game?.name || "Campanha"}
                    </span>

                    <span
                      style={{
                        ...statusStyle(status),
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        padding: "0.25rem 0.6rem",
                        borderRadius: 20,
                        flexShrink: 0,
                      }}
                    >
                      {getPromoStatusLabel(status)}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: "1.4rem",
                      fontWeight: 900,
                      color: "var(--df-orange)",
                      marginBottom: "0.75rem",
                    }}
                  >
                    {hasDiscount
                      ? `${formatPercent(discount, 1)} OFF`
                      : "Desconto não informado"}
                  </div>

                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--df-text-muted)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.45rem",
                    }}
                  >
                    <div>
                      <i className="bi bi-ticket-perforated me-2" />
                      Código:{" "}
                      <strong style={{ color: "white" }}>
                        {promo.code ?? "Sem código"}
                      </strong>
                    </div>
                    <div>
                      <i className="bi bi-shop me-2" />
                      {storeNames}
                    </div>
                    <div>
                      <i className="bi bi-calendar-event me-2" />
                      Validade:{" "}
                      {expiresAt
                        ? formatDate(expiresAt, "Data inválida")
                        : "Sem validade"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
