export default function PartnerReports({ codes = [] }) {
  const totalUses = codes.reduce(
    (sum, code) => sum + (Number(code.uses) || 0),
    0
  );
  const totalLimit = codes.reduce(
    (sum, code) => sum + (Number(code.maxUses) || 0),
    0
  );

  return (
    <div>
      <div className="mb-4">
        <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
          Relatórios
        </h1>
        <p
          style={{
            color: "var(--df-text-muted)",
            fontSize: "0.85rem",
            margin: 0,
          }}
        >
          Resumo de utilização dos seus códigos promocionais
        </p>
      </div>

      <div className="row g-3">
        <div className="col-md-6">
          <div className="df-stat-card">
            <div className="stat-value">{totalUses}</div>
            <div className="stat-label">Resgates Confirmados</div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="df-stat-card">
            <div className="stat-value">{totalLimit}</div>
            <div className="stat-label">Limite Total Disponibilizado</div>
          </div>
        </div>
      </div>
    </div>
  );
}