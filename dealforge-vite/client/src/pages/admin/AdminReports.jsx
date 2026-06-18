export default function AdminReports() {
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"];
  const revenue = [];
  const maxRev = 0;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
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
            Análise de desempenho da plataforma
          </p>
        </div>
        <button className="btn-df-ghost">
          <i className="bi bi-download me-1" /> Exportar CSV
        </button>
      </div>

      <div className="row g-4">
        {/* Bar Chart */}
        <div className="col-lg-8">
          <div
            style={{
              background: "var(--df-bg-card)",
              borderRadius: "var(--df-radius)",
              border: "1px solid var(--df-border)",
              padding: "1.5rem",
            }}
          >
            <div
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                color: "white",
                marginBottom: "1.5rem",
              }}
            >
              📈 Receita Mensal (R$)
            </div>
            <div style={{ color: "var(--df-text-muted)", fontSize: "0.9rem" }}>
              Tabela ainda não implementada no banco.
            </div>
            <div
              style={{
                display: "none",
                alignItems: "flex-end",
                gap: 12,
                height: 180,
              }}
            >
              {revenue.map((val, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.65rem",
                      color: "var(--df-text-muted)",
                      fontWeight: 700,
                    }}
                  >
                    R${(val / 1000).toFixed(0)}k
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: `${(val / maxRev) * 140}px`,
                      background:
                        i === revenue.length - 1
                          ? "linear-gradient(to top, var(--df-orange), var(--df-orange-light))"
                          : "linear-gradient(to top, var(--df-wine), #9b1a52)",
                      borderRadius: "6px 6px 0 0",
                      transition: "height 0.5s",
                      minHeight: 4,
                    }}
                  />
                  <div
                    style={{
                      fontSize: "0.7rem",
                      color: "var(--df-text-muted)",
                      fontWeight: 700,
                    }}
                  >
                    {months[i]}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top Games */}
        <div className="col-lg-4">
          <div
            style={{
              background: "var(--df-bg-card)",
              borderRadius: "var(--df-radius)",
              border: "1px solid var(--df-border)",
              padding: "1.5rem",
            }}
          >
            <div
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                color: "white",
                marginBottom: "1rem",
              }}
            >
              🏆 Top Jogos
            </div>
            <div style={{ color: "var(--df-text-muted)", fontSize: "0.9rem" }}>
              Tabela ainda não implementada no banco.
            </div>
            {[].map((g, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  marginBottom: "0.75rem",
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    background: g.color + "22",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.7rem",
                    fontWeight: 900,
                    color: g.color,
                    flexShrink: 0,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      color: "white",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {g.title}
                  </div>
                  <div
                    style={{
                      height: 3,
                      background: "var(--df-surface)",
                      borderRadius: 2,
                      marginTop: 3,
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${(g.views / 12840) * 100}%`,
                        background: g.color,
                        borderRadius: 2,
                      }}
                    />
                  </div>
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--df-text-muted)",
                    flexShrink: 0,
                  }}
                >
                  {g.views.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Promo Code Stats */}
        <div className="col-12">
          <div
            style={{
              background: "var(--df-bg-card)",
              borderRadius: "var(--df-radius)",
              border: "1px solid var(--df-border)",
              padding: "1.5rem",
            }}
          >
            <div
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                color: "white",
                marginBottom: "1rem",
              }}
            >
              🎟️ Performance de Códigos Promo
            </div>
            <div className="df-table">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Desconto</th>
                    <th>Usos</th>
                    <th>Taxa de Uso</th>
                    <th>Plataforma</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[].map((c) => (
                    <tr key={c.code}>
                      <td
                        style={{
                          fontFamily: "monospace",
                          fontWeight: 700,
                          color: "var(--df-orange)",
                        }}
                      >
                        {c.code}
                      </td>
                      <td>
                        <span className="platform-badge">{c.discount}</span>
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {c.uses.toLocaleString()}
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div
                            style={{
                              flex: 1,
                              height: 4,
                              background: "var(--df-surface)",
                              borderRadius: 2,
                            }}
                          >
                            <div
                              style={{
                                height: "100%",
                                width: `${(c.uses / c.maxUses) * 100}%`,
                                background: "var(--df-orange)",
                                borderRadius: 2,
                              }}
                            />
                          </div>
                          <span
                            style={{
                              fontSize: "0.78rem",
                              color: "var(--df-text-muted)",
                              width: 36,
                            }}
                          >
                            {Math.round((c.uses / c.maxUses) * 100)}%
                          </span>
                        </div>
                      </td>
                      <td
                        style={{
                          color: "var(--df-text-muted)",
                          fontSize: "0.85rem",
                        }}
                      >
                        {c.platform}
                      </td>
                      <td>
                        <span
                          className={`df-badge ${c.active ? "badge-partner" : "badge-user"}`}
                        >
                          {c.active ? "Ativo" : "Inativo"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
