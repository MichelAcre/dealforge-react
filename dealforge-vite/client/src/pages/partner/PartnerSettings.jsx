import { Link } from "react-router-dom";
import VisualPreferences from "../../components/Settings/VisualPreferences";

const SHORTCUTS = [
  {
    to: "/admin/promotions",
    icon: "bi-tag",
    label: "Minhas Promoções",
    description: "Consultar as campanhas vinculadas aos seus códigos.",
  },
  {
    to: "/admin/codes",
    icon: "bi-ticket-perforated",
    label: "Meus Códigos",
    description: "Criar e acompanhar seus códigos promocionais.",
  },
  {
    to: "/admin/reports",
    icon: "bi-bar-chart",
    label: "Relatórios",
    description: "Ver usos, limites e situação dos seus cupons.",
  },
];

export default function PartnerSettings() {
  return (
    <div>
      <div className="mb-4">
        <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
          Configurações do Parceiro
        </h1>
        <p
          style={{
            color: "var(--df-text-muted)",
            fontSize: "0.85rem",
            margin: 0,
          }}
        >
          Preferências visuais e atalhos do painel de parceiro.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <VisualPreferences />
        </div>

        <div className="col-lg-5">
          <section
            className="df-stat-card h-100"
            style={{ padding: "1.5rem" }}
            aria-labelledby="partner-scope-title"
          >
            <h2
              id="partner-scope-title"
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                fontSize: "1.05rem",
                color: "white",
                marginBottom: "0.75rem",
              }}
            >
              Escopo da conta
            </h2>

            <p
              style={{
                color: "var(--df-text-muted)",
                fontSize: "0.85rem",
                marginBottom: "0.85rem",
              }}
            >
              O painel consulta somente os códigos promocionais criados pela
              conta autenticada. A restrição também deve ser aplicada pelas
              políticas RLS do banco.
            </p>

            <p
              style={{
                color: "var(--df-text-muted)",
                fontSize: "0.78rem",
                marginBottom: 0,
              }}
            >
              Não há dados financeiros, comissão, saldo ou informações de
              empresa cadastrados neste módulo. Por isso, esses campos não são
              exibidos.
            </p>
          </section>
        </div>

        <div className="col-12">
          <section
            className="df-stat-card"
            style={{ padding: "1.5rem" }}
            aria-labelledby="partner-shortcuts-title"
          >
            <h2
              id="partner-shortcuts-title"
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                fontSize: "1.05rem",
                color: "white",
                marginBottom: "1rem",
              }}
            >
              Atalhos do painel
            </h2>

            <div className="row g-3">
              {SHORTCUTS.map((shortcut) => (
                <div className="col-md-4" key={shortcut.to}>
                  <Link
                    to={shortcut.to}
                    className="btn-df-ghost"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                      height: "100%",
                      textAlign: "left",
                      textDecoration: "none",
                    }}
                  >
                    <i
                      className={`bi ${shortcut.icon}`}
                      aria-hidden="true"
                      style={{ fontSize: "1.1rem", marginTop: 2 }}
                    />
                    <span>
                      <span style={{ display: "block", fontWeight: 700 }}>
                        {shortcut.label}
                      </span>
                      <span
                        style={{
                          display: "block",
                          fontSize: "0.75rem",
                          opacity: 0.8,
                        }}
                      >
                        {shortcut.description}
                      </span>
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
