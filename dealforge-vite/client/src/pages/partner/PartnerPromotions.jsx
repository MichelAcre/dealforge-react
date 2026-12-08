const formatDate = (value) => {
  if (!value) return "Sem validade";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "Sem validade"
    : parsed.toLocaleDateString("pt-BR");
};

export default function PartnerPromotions({ codes = [] }) {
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
          Acompanhe as campanhas promocionais ativas vinculadas aos seus códigos
        </p>
      </div>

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
                    .map((s) => (typeof s === "string" ? s : s.name))
                    .filter(Boolean)
                    .join(", ")
                : promo.storeNames || "Lojas não informadas";

            return (
              <div className="col-12 col-md-6 col-xl-4" key={promo.id || promo.code}>
                <div
                  className="df-stat-card h-100"
                  style={{
                    padding: "1.25rem",
                    border: "1px solid rgba(255,255,255,0.07)",
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span
                      style={{
                        fontFamily: "var(--df-font-display)",
                        fontWeight: 800,
                        color: "white",
                      }}
                    >
                      {promo.game?.title || promo.game?.name || "Campanha"}
                    </span>

                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        padding: "0.25rem 0.6rem",
                        borderRadius: "20px",
                        background: promo.isActive
                          ? "rgba(82,217,82,0.12)"
                          : "rgba(255,255,255,0.08)",
                        color: promo.isActive ? "#52d952" : "#aaa",
                      }}
                    >
                      {promo.isActive ? "Ativa" : "Inativa"}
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
                    {promo.discountPercentage ?? promo.discount ?? 0}% OFF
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
                      Código: <strong style={{ color: "white" }}>{promo.code}</strong>
                    </div>
                    <div>
                      <i className="bi bi-shop me-2" />
                      {storeNames}
                    </div>
                    <div>
                      <i className="bi bi-calendar-event me-2" />
                      Validade: {formatDate(promo.expiresAt || promo.expiry)}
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