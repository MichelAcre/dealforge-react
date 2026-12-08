export default function PartnerOverview({ codes = [], onNavigate }) {
  const totalUses = codes.reduce(
    (sum, code) => sum + (Number(code.uses) || 0),
    0
  );
  const activeCount = codes.filter((code) => code.isActive).length;

  const stats = [
    {
      label: "Meus Códigos",
      value: codes.length,
      icon: "bi-ticket-perforated-fill",
      color: "var(--df-orange)",
    },
    {
      label: "Usos Totais",
      value: totalUses,
      icon: "bi-graph-up",
      color: "#52d952",
    },
    {
      label: "Promoções Ativas",
      value: activeCount,
      icon: "bi-tag-fill",
      color: "#61aef7",
    },
    {
      label: "Comissão do Mês",
      value: "—",
      icon: "bi-cash-stack",
      color: "#c36ffa",
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
            Dashboard Parceiro
          </h1>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            Visão geral das suas promoções e desempenho
          </p>
        </div>

        {onNavigate && (
          <button
            type="button"
            className="btn-df-ghost"
            onClick={() => onNavigate("codes")}
          >
            Gerenciar Códigos
          </button>
        )}
      </div>

      <div className="row g-3 mb-4">
        {stats.map((stat) => (
          <div className="col-6 col-md-3" key={stat.label}>
            <div className="df-stat-card">
              <div
                className="stat-icon"
                style={{ background: `${stat.color}22` }}
              >
                <i
                  className={`bi ${stat.icon}`}
                  style={{ color: stat.color }}
                />
              </div>

              <div className="stat-value" style={{ fontSize: "1.4rem" }}>
                {stat.value}
              </div>

              <div className="stat-label">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="df-wallet-card">
        <div
          style={{
            fontSize: "0.75rem",
            fontFamily: "var(--df-font-display)",
            fontWeight: 700,
            color: "rgba(255,255,255,0.7)",
            textTransform: "uppercase",
          }}
        >
          Saldo DealForge
        </div>

        <div
          style={{
            fontFamily: "var(--df-font-display)",
            fontWeight: 900,
            fontSize: "1rem",
            color: "white",
          }}
        >
          —
        </div>

        <div style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.7)" }}>
          Informações financeiras indisponíveis
        </div>
      </div>
    </div>
  );
}