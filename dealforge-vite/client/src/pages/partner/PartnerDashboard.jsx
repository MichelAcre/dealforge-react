import { useState, useEffect } from "react";
import { api } from "../../services/api";

export default function PartnerDashboard() {
  const [codes, setCodes] = useState([]);

  useEffect(() => {
    api.getPromoCodes().then(setCodes);
  }, []);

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
            Leitura real dos offers vinculados ao schema atual
          </p>
        </div>
      </div>

      <div
        className="mb-3"
        style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}
      >
        O schema atual não possui relação entre profiles.role = partner e
        stores, então o painel não consegue filtrar códigos por parceiro sem uma
        tabela de vínculo adicional.
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        {[
          {
            label: "Meus Códigos",
            value: codes.length,
            icon: "bi-ticket-perforated-fill",
            color: "var(--df-orange)",
          },
          {
            label: "Usos Totais",
            value: "Tabela ainda não implementada no banco",
            icon: "bi-graph-up",
            color: "#52d952",
          },
          {
            label: "Promoções Ativas",
            value: "Tabela ainda não implementada no banco",
            icon: "bi-tag-fill",
            color: "#61aef7",
          },
          {
            label: "Comissão do Mês",
            value: "Tabela ainda não implementada no banco",
            icon: "bi-cash-stack",
            color: "#c36ffa",
          },
        ].map((s, i) => (
          <div className="col-6 col-md-3" key={i}>
            <div className="df-stat-card">
              <div className="stat-icon" style={{ background: s.color + "22" }}>
                <i className={`bi ${s.icon}`} style={{ color: s.color }} />
              </div>
              <div className="stat-value" style={{ fontSize: "1.4rem" }}>
                {s.value}
              </div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Wallet */}
      <div className="df-wallet-card mb-4">
        <div className="d-flex justify-content-between align-items-start">
          <div>
            <div
              style={{
                fontSize: "0.75rem",
                fontFamily: "var(--df-font-display)",
                fontWeight: 700,
                color: "rgba(255,255,255,0.7)",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: 4,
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
              Tabela ainda não implementada no banco
            </div>
            <div
              style={{
                fontSize: "0.8rem",
                color: "rgba(255,255,255,0.7)",
                marginTop: 4,
              }}
            >
              Sem relação com store no schema atual
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 700,
                fontSize: "0.8rem",
                color: "rgba(255,255,255,0.6)",
              }}
            >
              Última atualização
            </div>
            <div
              style={{ color: "white", fontSize: "0.85rem", fontWeight: 600 }}
            >
              Hoje, 14:32
            </div>
          </div>
        </div>
        <div className="d-flex gap-2 mt-3">
          <button
            className="btn-df-secondary"
            style={{
              fontSize: "0.82rem",
              borderColor: "rgba(255,255,255,0.4)",
              color: "white",
            }}
          >
            <i className="bi bi-arrow-up-circle me-1" /> Sacar
          </button>
          <button
            className="btn-df-secondary"
            style={{
              fontSize: "0.82rem",
              borderColor: "rgba(255,255,255,0.4)",
              color: "white",
            }}
          >
            <i className="bi bi-receipt me-1" /> Extrato
          </button>
        </div>
      </div>

      {/* My Codes */}
      <div
        style={{
          fontFamily: "var(--df-font-display)",
          fontWeight: 800,
          fontSize: "1.1rem",
          color: "white",
          marginBottom: "1rem",
        }}
      >
        🎟️ Meus Códigos
      </div>
      <div className="row g-3">
        {codes.map((code) => (
          <div className="col-md-6" key={code.id}>
            <div className="df-promo-card">
              <div className="d-flex justify-content-between mb-2">
                <div>
                  <div
                    style={{
                      fontFamily: "var(--df-font-display)",
                      fontWeight: 900,
                      fontSize: "1rem",
                      color: "var(--df-orange)",
                    }}
                  >
                    {code.discount}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "rgba(255,255,255,0.6)",
                    }}
                  >
                    {code.description}
                  </div>
                </div>
                <span
                  className={`df-badge ${code.isActive ? "badge-partner" : "badge-user"}`}
                >
                  {code.isActive ? "ATIVO" : "INATIVO"}
                </span>
              </div>
              <div className="df-promo-code mb-2">{code.code}</div>
              <div style={{ marginBottom: 4 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.7rem",
                    color: "rgba(255,255,255,0.5)",
                    marginBottom: 4,
                  }}
                >
                  <span>{code.uses} usos</span>
                  <span>{code.maxUses} máx.</span>
                </div>
                <div
                  style={{
                    height: 4,
                    background: "rgba(255,255,255,0.15)",
                    borderRadius: 2,
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${Math.min((code.uses / code.maxUses) * 100, 100)}%`,
                      background: "var(--df-orange)",
                      borderRadius: 2,
                    }}
                  />
                </div>
              </div>
              <div
                style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.4)" }}
              >
                Expira: {code.expiry}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
