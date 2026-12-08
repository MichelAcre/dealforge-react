import { useEffect, useMemo, useState } from "react";
import { api } from "../../services/api";
import {
  REPORT_DEFINITIONS,
  buildReport,
  getMissingReportDatasets,
  getReportDefinition,
} from "../../services/adminReports";
import {
  buildCsvContent,
  buildCsvFilename,
  downloadCsv,
} from "../../services/csvExport";
import { formatDateTime, formatNumber } from "../../services/formatting";
import { useNotification } from "../../context/NotificationContext";

const DATASET_LABELS = {
  games: "jogos",
  offers: "ofertas",
  profiles: "perfis",
  stores: "lojas",
  promoCodes: "cupons",
};

const MAX_VISIBLE_ROWS = 200;

export default function AdminReports() {
  const [reportId, setReportId] = useState(REPORT_DEFINITIONS[0].id);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState(0);
  const { showSuccess, showWarning } = useNotification();

  useEffect(() => {
    let active = true;

    api
      .getAdminData()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((loadError) => {
        if (!active) return;
        setError(
          loadError?.message ||
            "Não foi possível carregar os dados dos relatórios.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestId]);

  const reload = () => {
    setLoading(true);
    setError("");
    setRequestId((value) => value + 1);
  };

  const now = data?.fetchedAt ? new Date(data.fetchedAt).getTime() : 0;
  const definition = getReportDefinition(reportId);
  const missingDatasets = data
    ? getMissingReportDatasets(reportId, data.errors)
    : [];
  const report = useMemo(() => {
    if (!data) return null;
    if (getMissingReportDatasets(reportId, data.errors).length > 0) return null;
    return buildReport(reportId, data, now);
  }, [data, now, reportId]);

  const visibleRows = report ? report.rows.slice(0, MAX_VISIBLE_ROWS) : [];

  const handleExport = () => {
    if (!report || report.rows.length === 0) return;

    const generatedAt = new Date();
    const content = buildCsvContent({
      reportLabel: report.label,
      headers: report.columns.map((column) => column.label),
      rows: report.rows.map((row) =>
        report.columns.map((column) => row[column.key]),
      ),
      generatedAt,
    });
    const filename = buildCsvFilename(report.filenameSlug, generatedAt);

    if (downloadCsv(content, filename)) {
      showSuccess(
        `CSV gerado com ${formatNumber(report.rows.length)} registro(s).`,
      );
    } else {
      showWarning("O navegador não permitiu iniciar o download do CSV.");
    }
  };

  if (loading && !data) {
    return (
      <div
        className="d-flex flex-column align-items-center justify-content-center gap-3"
        style={{ minHeight: 300 }}
        role="status"
      >
        <div className="spinner-border" style={{ color: "var(--df-orange)" }} />
        <span style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}>
          Carregando relatórios a partir do banco...
        </span>
      </div>
    );
  }

  if (!data) {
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
            {error || "Não foi possível consultar os dados."}
          </p>
          <button type="button" className="btn-df-primary" onClick={reload}>
            <i className="bi bi-arrow-clockwise me-1" /> Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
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
            Consultas reais do catálogo, ofertas e cupons, com exportação CSV.
          </p>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.75rem",
              margin: "0.25rem 0 0",
            }}
          >
            Consulta de {formatDateTime(data.fetchedAt)} ·{" "}
            {report ? `${formatNumber(report.rows.length)} registro(s)` : "sem dados"}
          </p>
        </div>

        <div className="d-flex align-items-end gap-2 flex-wrap">
          <div>
            <label
              htmlFor="report-select"
              style={{
                display: "block",
                color: "var(--df-text-muted)",
                fontSize: "0.75rem",
                marginBottom: 4,
              }}
            >
              Relatório
            </label>
            <select
              id="report-select"
              className="df-form-control"
              value={reportId}
              onChange={(event) => setReportId(event.target.value)}
              style={{ minWidth: 260 }}
            >
              {REPORT_DEFINITIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn-df-primary"
            onClick={handleExport}
            disabled={!report || report.rows.length === 0 || loading}
            title={
              !report || report.rows.length === 0
                ? "Não há registros para exportar."
                : "Baixar o relatório selecionado em CSV."
            }
          >
            <i className="bi bi-download me-1" />
            Exportar CSV
          </button>
        </div>
      </div>

      {error && (
        <div
          className="df-stat-card mb-4"
          style={{
            borderColor: "rgba(255, 107, 107, 0.45)",
            padding: "1rem 1.25rem",
          }}
          role="alert"
        >
          <div style={{ color: "#ff6b6b", fontWeight: 700, fontSize: "0.85rem" }}>
            <i className="bi bi-exclamation-circle me-1" />
            Falha ao atualizar
          </div>
          <div
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.8rem",
              marginTop: 4,
            }}
          >
            {error} Os dados exibidos são da última consulta concluída.
          </div>
        </div>
      )}

      <div
        style={{
          background: "var(--df-bg-card)",
          borderRadius: "var(--df-radius)",
          border: "1px solid var(--df-border)",
          padding: "1.5rem",
        }}
      >
        <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
          <div>
            <div
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                color: "white",
                fontSize: "1.05rem",
              }}
            >
              {definition.label}
            </div>
            <div
              style={{
                color: "var(--df-text-muted)",
                fontSize: "0.8rem",
                marginTop: 2,
              }}
            >
              {definition.description}
            </div>
          </div>

          <button
            type="button"
            className="btn-df-ghost"
            onClick={reload}
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1" />
            {loading ? "Atualizando..." : "Atualizar"}
          </button>
        </div>

        {missingDatasets.length > 0 ? (
          <div
            className="text-center"
            style={{ padding: "2rem 0", color: "var(--df-text-muted)" }}
            role="status"
          >
            <i
              className="bi bi-database-exclamation"
              style={{ fontSize: "2rem", display: "block", marginBottom: 8 }}
            />
            <p style={{ fontSize: "0.9rem", marginBottom: 4 }}>
              Não foi possível consultar:{" "}
              {missingDatasets
                .map((dataset) => DATASET_LABELS[dataset] ?? dataset)
                .join(", ")}
              .
            </p>
            <p style={{ fontSize: "0.78rem", marginBottom: 12 }}>
              O relatório não é exibido para não apresentar dados incompletos
              como se fossem totais.
            </p>
            <button type="button" className="btn-df-primary" onClick={reload}>
              <i className="bi bi-arrow-clockwise me-1" /> Tentar novamente
            </button>
          </div>
        ) : !report ? (
          <div
            className="text-center"
            style={{ padding: "2rem 0", color: "var(--df-text-muted)" }}
          >
            <i
              className="bi bi-exclamation-triangle"
              style={{ fontSize: "2rem", display: "block", marginBottom: 8 }}
            />
            Não foi possível montar este relatório.
          </div>
        ) : report.rows.length === 0 ? (
          <div
            className="text-center"
            style={{ padding: "2rem 0", color: "var(--df-text-muted)" }}
          >
            <i
              className="bi bi-inbox"
              style={{ fontSize: "2rem", display: "block", marginBottom: 8 }}
            />
            {report.emptyMessage}
          </div>
        ) : (
          <>
            <div className="df-table" style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    {report.columns.map((column) => (
                      <th key={column.key}>{column.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row, index) => (
                    <tr key={`${report.id}-${index}`}>
                      {report.columns.map((column) => (
                        <td key={column.key}>{row[column.key]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                color: "var(--df-text-muted)",
                fontSize: "0.75rem",
                marginTop: "0.85rem",
                display: "flex",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <span>{report.note}</span>
              <span>
                {report.rows.length > MAX_VISIBLE_ROWS
                  ? `Exibindo ${MAX_VISIBLE_ROWS} de ${formatNumber(
                      report.rows.length,
                    )} registros. O CSV inclui todos.`
                  : `${formatNumber(report.rows.length)} registro(s).`}
              </span>
            </div>
          </>
        )}
      </div>

      <p
        style={{
          color: "var(--df-text-muted)",
          fontSize: "0.72rem",
          marginTop: "0.75rem",
        }}
      >
        O CSV é gerado no navegador com os mesmos registros consultados. Não há
        exportação de tokens, senhas ou dados privados de usuários.
      </p>
    </div>
  );
}
