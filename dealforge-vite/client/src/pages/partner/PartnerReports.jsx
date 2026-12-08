import {
  getPromoStatus,
  getPromoStatusLabel,
  summarizePromoCodes,
} from "../../services/promoCodeUtils";
import {
  formatDate,
  formatNumber,
  formatPercent,
} from "../../services/formatting";

const toNullableNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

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

export default function PartnerReports({
  codes = [],
  loadingCodes = false,
  codesError = "",
  onReloadCodes,
}) {
  const summary = summarizePromoCodes(codes);

  if (loadingCodes && codes.length === 0) {
    return (
      <div
        className="d-flex flex-column align-items-center justify-content-center gap-3"
        style={{ minHeight: 240 }}
        role="status"
      >
        <div className="spinner-border" style={{ color: "var(--df-orange)" }} />
        <span style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}>
          Carregando seus relatórios...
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
            Relatórios indisponíveis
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
          Relatórios
        </h1>
        <p
          style={{
            color: "var(--df-text-muted)",
            fontSize: "0.85rem",
            margin: 0,
          }}
        >
          Resumo de utilização dos códigos criados pela sua conta.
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
            {codesError} Os dados abaixo refletem a última consulta concluída.
          </div>
        </div>
      )}

      <div className="row g-3 mb-4">
        {[
          {
            label: "Usos Registrados",
            value:
              summary.usesReported > 0 || summary.total === 0
                ? formatNumber(summary.totalUses)
                : "Não informado",
            hint:
              summary.usesReported > 0
                ? `Soma de used_count em ${formatNumber(
                    summary.usesReported,
                  )} cupom(ns)`
                : "Nenhum used_count numérico disponível",
          },
          {
            label: "Limite Total",
            value:
              summary.limitsReported > 0 || summary.total === 0
                ? formatNumber(summary.totalLimit)
                : "Não informado",
            hint:
              summary.limitsReported > 0
                ? `Soma de max_uses em ${formatNumber(
                    summary.limitsReported,
                  )} cupom(ns)`
                : "Nenhum max_uses numérico disponível",
          },
          {
            label: "Cupons Ativos",
            value: formatNumber(summary.active),
            hint: "Considera is_active e expires_at",
          },
          {
            label: "Cupons Expirados",
            value: formatNumber(summary.expired),
            hint: "Validade anterior à data da consulta",
          },
        ].map((card) => (
          <div className="col-6 col-xl-3" key={card.label}>
            <div className="df-stat-card h-100">
              <div className="stat-value" style={{ fontSize: "1.6rem" }}>
                {card.value}
              </div>
              <div className="stat-label">{card.label}</div>
              <div
                className="stat-change"
                style={{ color: "var(--df-text-muted)", fontWeight: 500 }}
              >
                {card.hint}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div
        className="df-stat-card"
        style={{ padding: "1.5rem" }}
      >
        <div
          style={{
            fontFamily: "var(--df-font-display)",
            fontWeight: 800,
            color: "white",
            fontSize: "1.05rem",
            marginBottom: "0.35rem",
          }}
        >
          Desempenho dos cupons
        </div>
        <p
          style={{
            color: "var(--df-text-muted)",
            fontSize: "0.8rem",
            marginBottom: "1rem",
          }}
        >
          Usos e limites são lidos de used_count e max_uses. Isso não representa
          vendas, receita, comissão ou conversão.
        </p>

        {codes.length === 0 ? (
          <div
            className="text-center"
            style={{ padding: "2rem 0", color: "var(--df-text-muted)" }}
          >
            <i
              className="bi bi-inbox"
              style={{ fontSize: "2rem", display: "block", marginBottom: 8 }}
            />
            Nenhum código promocional foi encontrado para esta conta.
          </div>
        ) : (
          <div className="df-table" style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Desconto</th>
                  <th>Usos</th>
                  <th>Limite</th>
                  <th>Taxa de uso</th>
                  <th>Validade</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {codes.map((promo) => {
                  const uses = toNullableNumber(promo?.uses ?? promo?.used_count);
                  const limit = toNullableNumber(
                    promo?.maxUses ?? promo?.max_uses,
                  );
                  const status = getPromoStatus(promo);
                  const rate =
                    uses !== null && limit !== null && limit > 0
                      ? formatPercent((uses / limit) * 100, 1)
                      : "—";
                  const expiresAt = promo?.expiresAt ?? promo?.expiry;
                  const validity = expiresAt
                    ? formatDate(expiresAt, "Data inválida")
                    : "Sem validade";
                  const discount = toNullableNumber(
                    promo?.discountPercentage ?? promo?.discount_percentage,
                  );

                  return (
                    <tr key={promo?.id ?? promo?.code}>
                      <td
                        style={{
                          fontFamily: "monospace",
                          fontWeight: 700,
                          color: "var(--df-orange)",
                        }}
                      >
                        {promo?.code ?? "Sem código"}
                      </td>
                      <td>
                        {discount === null
                          ? "Não informado"
                          : formatPercent(discount, 1)}
                      </td>
                      <td>
                        {uses === null ? "Não informado" : formatNumber(uses)}
                      </td>
                      <td>
                        {limit === null ? "Não informado" : formatNumber(limit)}
                      </td>
                      <td>{rate}</td>
                      <td>{validity}</td>
                      <td>
                        <span
                          style={{
                            ...statusStyle(status),
                            padding: "0.25rem 0.6rem",
                            borderRadius: 20,
                            fontSize: "0.7rem",
                            fontWeight: 700,
                          }}
                        >
                          {getPromoStatusLabel(status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
