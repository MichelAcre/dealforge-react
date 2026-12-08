import { summarizePromoCodes } from "../../services/promoCodeUtils";
import { formatNumber, formatPercent } from "../../services/formatting";

export default function PartnerOverview({
  codes = [],
  loadingCodes = false,
  codesError = "",
  onReloadCodes,
  onNavigate,
}) {
  const summary = summarizePromoCodes(codes);

  const usesValue =
    summary.usesReported > 0 || summary.total === 0
      ? formatNumber(summary.totalUses)
      : "Não informado";

  const usageRate =
    summary.usageRate !== null
      ? formatPercent(summary.usageRate * 100, 1)
      : "Sem limite";

  const stats = [
    {
      label: "Meus Códigos",
      value: formatNumber(summary.total),
      hint: "Criados pela conta autenticada",
      icon: "bi-ticket-perforated-fill",
      color: "var(--df-orange)",
    },
    {
      label: "Usos Totais",
      value: usesValue,
      hint:
        summary.usesReported > 0
          ? `Soma de used_count em ${formatNumber(
              summary.usesReported,
            )} cupom(ns)`
          : "Nenhum used_count disponível",
      icon: "bi-graph-up",
      color: "#52d952",
    },
    {
      label: "Cupons Ativos",
      value: formatNumber(summary.active),
      hint: `${formatNumber(summary.expired)} expirados · ${formatNumber(
        summary.inactive,
      )} inativos${
        summary.unknown > 0
          ? ` · ${formatNumber(summary.unknown)} sem status`
          : ""
      }`,
      icon: "bi-tag-fill",
      color: "#61aef7",
    },
    {
      label: "Taxa de Uso",
      value: usageRate,
      hint:
        summary.usageRate !== null
          ? `${formatNumber(summary.usesWithinLimit)} usos de ${formatNumber(
              summary.totalLimit,
            )} disponíveis`
          : "Limite não informado ou igual a zero",
      icon: "bi-speedometer2",
      color: "#c36ffa",
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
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
            Visão geral dos cupons criados pela sua conta.
          </p>
        </div>

        {onNavigate && (
          <button
            type="button"
            className="btn-df-ghost"
            onClick={() => onNavigate("codes")}
          >
            <i className="bi bi-ticket-perforated me-1" />
            Gerenciar Códigos
          </button>
        )}
      </div>

      {loadingCodes && codes.length === 0 ? (
        <div
          className="d-flex flex-column align-items-center justify-content-center gap-3"
          style={{ minHeight: 240 }}
          role="status"
        >
          <div className="spinner-border" style={{ color: "var(--df-orange)" }} />
          <span style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}>
            Carregando seus códigos...
          </span>
        </div>
      ) : codesError && codes.length === 0 ? (
        <div className="df-stat-card" style={{ padding: "2rem" }}>
          <div className="text-center">
            <i
              className="bi bi-exclamation-triangle"
              style={{ fontSize: "2rem", color: "var(--df-orange)" }}
            />
            <h2 className="df-title" style={{ fontSize: "1.2rem", marginTop: 12 }}>
              Não foi possível carregar seus códigos
            </h2>
            <p style={{ color: "var(--df-text-muted)", fontSize: "0.9rem" }}>
              {codesError}
            </p>
            {onReloadCodes && (
              <button
                type="button"
                className="btn-df-primary"
                onClick={onReloadCodes}
              >
                <i className="bi bi-arrow-clockwise me-1" /> Tentar novamente
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {codesError && (
            <div
              className="df-stat-card mb-4"
              style={{
                borderColor: "rgba(255, 193, 7, 0.45)",
                padding: "1rem 1.25rem",
              }}
              role="status"
            >
              <div
                style={{
                  color: "#ffc107",
                  fontWeight: 700,
                  fontSize: "0.85rem",
                }}
              >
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
                {codesError} Os indicadores abaixo refletem a última consulta
                concluída.
              </div>
            </div>
          )}

          <div className="row g-3 mb-4">
            {stats.map((stat) => (
              <div className="col-6 col-xl-3" key={stat.label}>
                <div className="df-stat-card h-100">
                  <div
                    className="stat-icon"
                    style={{ background: `${stat.color}22` }}
                  >
                    <i
                      className={`bi ${stat.icon}`}
                      style={{ color: stat.color }}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="stat-value" style={{ fontSize: "1.6rem" }}>
                    {stat.value}
                  </div>

                  <div className="stat-label">{stat.label}</div>
                  <div
                    className="stat-change"
                    style={{
                      color: "var(--df-text-muted)",
                      fontWeight: 500,
                    }}
                  >
                    {stat.hint}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {summary.total === 0 ? (
            <div className="df-stat-card text-center" style={{ padding: "2rem" }}>
              <i
                className="bi bi-ticket-perforated"
                style={{ fontSize: "2rem", color: "var(--df-text-muted)" }}
              />
              <p className="mt-3 mb-1" style={{ color: "var(--df-text-muted)" }}>
                Você ainda não criou códigos promocionais.
              </p>
              {onNavigate && (
                <button
                  type="button"
                  className="btn-df-primary mt-2"
                  onClick={() => onNavigate("codes")}
                >
                  Criar primeiro código
                </button>
              )}
            </div>
          ) : (
            <div
              className="df-stat-card"
              style={{ padding: "1.25rem" }}
            >
              <div
                style={{
                  fontFamily: "var(--df-font-display)",
                  fontWeight: 800,
                  color: "white",
                  fontSize: "1rem",
                  marginBottom: "0.75rem",
                }}
              >
                Situação dos cupons
              </div>
              <div className="row g-3">
                {[
                  {
                    label: "Ativos",
                    value: summary.active,
                    color: "#52d952",
                  },
                  {
                    label: "Expirados",
                    value: summary.expired,
                    color: "#ffc107",
                  },
                  {
                    label: "Inativos",
                    value: summary.inactive,
                    color: "#aaa",
                  },
                  {
                    label: "Status desconhecido",
                    value: summary.unknown,
                    color: "#888",
                  },
                  {
                    label: "Validade inválida",
                    value: summary.invalidDate,
                    color: "#ff6b6b",
                  },
                ].map((item) => (
                  <div className="col-6 col-md-3" key={item.label}>
                    <div
                      style={{
                        color: "var(--df-text-muted)",
                        fontSize: "0.78rem",
                      }}
                    >
                      {item.label}
                    </div>
                    <div
                      style={{
                        color: item.color,
                        fontWeight: 800,
                        fontSize: "1.3rem",
                      }}
                    >
                      {formatNumber(item.value)}
                    </div>
                  </div>
                ))}
              </div>
              <p
                style={{
                  color: "var(--df-text-muted)",
                  fontSize: "0.75rem",
                  marginTop: "0.9rem",
                  marginBottom: 0,
                }}
              >
                Situação calculada com is_active e expires_at. A consulta é
                limitada aos códigos criados pela conta autenticada.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
