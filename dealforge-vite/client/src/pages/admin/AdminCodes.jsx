import { useEffect, useState } from "react";
import { api } from "../../services/api";

export default function AdminCodes() {
  const [codes, setCodes] = useState([]);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    api.getPromoCodes().then(setCodes);
  }, []);

  const copyCode = (code) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(""), 2000);
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
            Códigos Promocionais
          </h1>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            Leitura dos offers reais do Supabase
          </p>
        </div>
      </div>

      <div
        className="mb-3"
        style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}
      >
        Criação e edição de cupons ainda dependem de um modelo de oferta com
        vínculo explícito a jogo e loja.
      </div>

      {/* Stats row */}
      <div className="row g-3 mb-4">
        {[
          {
            label: "Total de Códigos",
            value: codes.length,
            color: "var(--df-orange)",
            icon: "bi-ticket-perforated-fill",
          },
          {
            label: "Ativos",
            value: codes.filter((c) => c.isActive).length,
            color: "#52d952",
            icon: "bi-check-circle-fill",
          },
          {
            label: "Expirados",
            value: codes.filter((c) => !c.isActive).length,
            color: "#ff4444",
            icon: "bi-x-circle-fill",
          },
          {
            label: "Total de Usos",
            value: codes.reduce((a, c) => a + c.uses, 0).toLocaleString(),
            color: "#61aef7",
            icon: "bi-graph-up",
          },
        ].map((s, i) => (
          <div className="col-6 col-md-3" key={i}>
            <div className="df-stat-card">
              <div className="stat-icon" style={{ background: s.color + "22" }}>
                <i className={`bi ${s.icon}`} style={{ color: s.color }} />
              </div>
              <div className="stat-value" style={{ fontSize: "1.5rem" }}>
                {s.value}
              </div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Codes grid */}
      <div className="row g-3">
        {codes.map((code) => (
          <div className="col-md-6 col-xl-4" key={code.id}>
            <div
              className="df-promo-card"
              style={{ opacity: code.isActive ? 1 : 0.6 }}
            >
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <div
                    style={{
                      fontFamily: "var(--df-font-display)",
                      fontWeight: 900,
                      fontSize: "1.15rem",
                      color: "var(--df-orange)",
                    }}
                  >
                    {code.discount}
                  </div>
                  <div
                    style={{
                      fontSize: "0.78rem",
                      color: "rgba(255,255,255,0.7)",
                      marginTop: 2,
                    }}
                  >
                    {code.description}
                  </div>
                </div>
                <div className="d-flex flex-column align-items-end gap-1">
                  <span
                    className={`df-badge ${code.isActive ? "badge-partner" : "badge-user"}`}
                  >
                    {code.isActive ? "ATIVO" : "INATIVO"}
                  </span>
                  <span
                    style={{
                      fontSize: "0.68rem",
                      color: "rgba(255,255,255,0.5)",
                    }}
                  >
                    {code.platform || code.store?.name || "Sem loja"}
                  </span>
                </div>
              </div>

              {/* Code display */}
              <div
                className="df-promo-code mb-2"
                onClick={() => copyCode(code.code)}
              >
                <i
                  className="bi bi-clipboard me-2"
                  style={{ fontSize: "0.85rem" }}
                />
                {copied === code.code ? "✓ COPIADO!" : code.code}
              </div>

              {/* Progress bar */}
              <div className="mb-2">
                <div
                  className="d-flex justify-content-between mb-1"
                  style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.5)" }}
                >
                  <span>{code.uses ?? 0} usos</span>
                  <span>{code.maxUses ?? 0} máx.</span>
                </div>
                <div
                  style={{
                    height: 4,
                    background: "rgba(255,255,255,0.15)",
                    borderRadius: 2,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${code.maxUses ? Math.min((code.uses / code.maxUses) * 100, 100) : 0}%`,
                      background:
                        code.maxUses && code.uses >= code.maxUses
                          ? "#ff4444"
                          : "var(--df-orange)",
                      borderRadius: 2,
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  fontSize: "0.68rem",
                  color: "rgba(255,255,255,0.4)",
                  marginBottom: "0.75rem",
                }}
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
