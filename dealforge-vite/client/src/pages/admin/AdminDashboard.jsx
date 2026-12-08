import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import { buildAdminDashboard } from "../../services/adminDashboard";
import {
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelativeTime,
} from "../../services/formatting";

const DATASET_LABELS = {
  games: "jogos",
  offers: "ofertas",
  profiles: "perfis",
  stores: "lojas",
  promoCodes: "cupons",
};

const ACTIVITY_ICONS = {
  game: { icon: "bi-controller", color: "#61aef7" },
  offer: { icon: "bi-tag", color: "#52d952" },
  promo: { icon: "bi-ticket-perforated", color: "#ffc107" },
  profile: { icon: "bi-person-plus", color: "#c36ffa" },
};

const QUICK_LINKS = [
  { to: "/admin/games", icon: "bi-controller", label: "Gerenciar jogos" },
  { to: "/admin/codes", icon: "bi-ticket-perforated", label: "Ver cupons" },
  { to: "/admin/users", icon: "bi-people", label: "Gerenciar usuários" },
  { to: "/admin/partners", icon: "bi-shop", label: "Gerenciar lojas" },
  { to: "/admin/reports", icon: "bi-bar-chart", label: "Abrir relatórios" },
];

const unresolvedFontSize = (value) =>
  String(value).length > 12 ? "1.1rem" : "2rem";

function MetricCard({ label, value, hint, icon, color, unavailable }) {
  return (
    <div className="df-stat-card h-100">
      <div className="stat-icon" style={{ background: `${color}22` }}>
        <i className={`bi ${icon}`} style={{ color }} aria-hidden="true" />
      </div>
      <div
        className="stat-value"
        style={{
          fontSize: unresolvedFontSize(value),
          color: unavailable ? "var(--df-text-muted)" : "white",
        }}
      >
        {value}
      </div>
      <div className="stat-label">{label}</div>
      <div
        className="stat-change"
        style={{
          color: "var(--df-text-muted)",
          fontWeight: 500,
        }}
      >
        {hint}
      </div>
    </div>
  );
}

function SectionCard({ title, children, style }) {
  return (
    <div
      style={{
        background: "var(--df-bg-card)",
        borderRadius: "var(--df-radius)",
        border: "1px solid var(--df-border)",
        padding: "1.25rem",
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: "var(--df-font-display)",
          fontWeight: 800,
          fontSize: "1rem",
          color: "white",
          marginBottom: "1rem",
        }}
      >
        {title}
      </div>
      {children}
    </div>
  );
}

function EmptyState({ icon, children }) {
  return (
    <div
      style={{
        color: "var(--df-text-muted)",
        fontSize: "0.85rem",
        textAlign: "center",
        padding: "1rem 0",
      }}
    >
      <i
        className={`bi ${icon}`}
        aria-hidden="true"
        style={{ fontSize: "1.5rem", display: "block", marginBottom: "0.5rem" }}
      />
      {children}
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState(0);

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
            "Não foi possível carregar as consultas do dashboard.",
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
  const summary = useMemo(
    () => (data ? buildAdminDashboard(data, now) : null),
    [data, now],
  );

  if (loading && !data) {
    return (
      <div
        className="d-flex flex-column align-items-center justify-content-center gap-3"
        style={{ minHeight: 300 }}
        role="status"
      >
        <div className="spinner-border" style={{ color: "var(--df-orange)" }} />
        <span style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}>
          Carregando indicadores reais do banco...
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
            Dashboard indisponível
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

  const failedDatasets = Object.keys(data.errors ?? {});
  const referenceDate = new Date(data.fetchedAt);
  const referenceLabel = referenceDate.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const games = summary.games;
  const offers = summary.offers;
  const promos = summary.promoCodes;
  const profiles = summary.profiles;
  const stores = summary.stores;
  const average = summary.averageDiscount;

  const metricCards = [
    {
      label: "Jogos ativos",
      value: games ? formatNumber(games.active) : "Indisponível",
      hint: games
        ? `${formatNumber(games.total)} jogos cadastrados`
        : "Consulta não concluída",
      icon: "bi-controller",
      color: "var(--df-orange)",
      unavailable: !games,
    },
    {
      label: "Jogos inativos",
      value: games ? formatNumber(games.inactive) : "Indisponível",
      hint: games
        ? games.unknown > 0
          ? `${formatNumber(games.total)} cadastrados · ${formatNumber(
              games.unknown,
            )} sem status`
          : `${formatNumber(games.total)} jogos cadastrados`
        : "Consulta não concluída",
      icon: "bi-controller",
      color: "#c36ffa",
      unavailable: !games,
    },
    {
      label: "Ofertas ativas",
      value: offers ? formatNumber(offers.active) : "Indisponível",
      hint: offers
        ? `${formatNumber(offers.expired)} expiradas · ${formatNumber(
            offers.inactive,
          )} inativas${
            offers.unknown > 0
              ? ` · ${formatNumber(offers.unknown)} sem status`
              : ""
          }`
        : "Consulta não concluída",
      icon: "bi-tag-fill",
      color: "#52d952",
      unavailable: !offers,
    },
    {
      label: "Desconto médio",
      value:
        average && average.average !== null
          ? formatPercent(average.average, 1)
          : "Sem dados",
      hint:
        average && average.sampleSize > 0
          ? `${formatNumber(average.sampleSize)} ofertas ativas com desconto válido`
          : average
            ? "Nenhuma oferta ativa com desconto numérico"
            : "Consulta não concluída",
      icon: "bi-percent",
      color: "#ff6b9d",
      unavailable: !average || average.average === null,
    },
    {
      label: "Cupons ativos",
      value: promos ? formatNumber(promos.active) : "Indisponível",
      hint: promos
        ? `${formatNumber(promos.expired)} expirados · ${formatNumber(
            promos.inactive,
          )} inativos${
            promos.unknown > 0
              ? ` · ${formatNumber(promos.unknown)} sem status`
              : ""
          }`
        : "Consulta não concluída",
      icon: "bi-ticket-perforated-fill",
      color: "#ffc107",
      unavailable: !promos,
    },
    {
      label: "Cupons expirados",
      value: promos ? formatNumber(promos.expired) : "Indisponível",
      hint: promos
        ? `${formatNumber(promos.total)} cupons cadastrados`
        : "Consulta não concluída",
      icon: "bi-calendar-x",
      color: "#ff6b6b",
      unavailable: !promos,
    },
    {
      label: "Perfis",
      value: profiles ? formatNumber(profiles.total) : "Indisponível",
      hint: profiles
        ? `${formatNumber(profiles.users)} usuários · ${formatNumber(
            profiles.partners,
          )} parceiros · ${formatNumber(profiles.admins)} admins`
        : "Consulta não concluída",
      icon: "bi-people-fill",
      color: "#61aef7",
      unavailable: !profiles,
    },
    {
      label: "Lojas",
      value: stores ? formatNumber(stores.total) : "Indisponível",
      hint: stores ? "Lojas cadastradas" : "Consulta não concluída",
      icon: "bi-shop",
      color: "#1b9be8",
      unavailable: !stores,
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
            Dashboard
          </h1>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            Visão geral calculada com os dados disponíveis no banco.
          </p>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.75rem",
              margin: "0.25rem 0 0",
            }}
          >
            Referência: {referenceLabel} · atualizado em{" "}
            {formatDateTime(data.fetchedAt)}
          </p>
        </div>

        <button
          type="button"
          className="btn-df-ghost"
          onClick={reload}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-1" />
          {loading ? "Atualizando..." : "Atualizar dados"}
        </button>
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

      {failedDatasets.length > 0 && (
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
            Consultas não concluídas
          </div>
          <div
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.8rem",
              marginTop: 4,
            }}
          >
            Não foi possível carregar:{" "}
            {failedDatasets.map((key) => DATASET_LABELS[key] ?? key).join(", ")}.
            Os indicadores disponíveis refletem apenas as consultas concluídas.
          </div>
        </div>
      )}

      <div className="row g-3 mb-4">
        {metricCards.map((metric) => (
          <div className="col-6 col-xl-3" key={metric.label}>
            <MetricCard {...metric} />
          </div>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <SectionCard title="Atividade recente">
            {summary.recentActivity === null ? (
              <EmptyState icon="bi-database-exclamation">
                Nenhuma fonte de atividade pôde ser consultada.
              </EmptyState>
            ) : summary.recentActivity.length === 0 ? (
              <EmptyState icon="bi-clock-history">
                Nenhum registro com data de criação foi encontrado.
              </EmptyState>
            ) : (
              <>
                {summary.recentActivity.map((item, index) => {
                  const visual = ACTIVITY_ICONS[item.type] ?? {
                    icon: "bi-dot",
                    color: "#888",
                  };

                  return (
                    <div
                      key={`${item.type}-${item.date}-${index}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.6rem 0",
                        borderBottom:
                          index < summary.recentActivity.length - 1
                            ? "1px solid rgba(255,255,255,0.04)"
                            : "none",
                      }}
                    >
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: "50%",
                          background: `${visual.color}22`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <i
                          className={`bi ${visual.icon}`}
                          aria-hidden="true"
                          style={{ color: visual.color, fontSize: "0.9rem" }}
                        />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: "0.82rem",
                            color: "white",
                            fontWeight: 500,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                          title={item.title}
                        >
                          {item.title}
                        </div>
                        <div
                          style={{
                            fontSize: "0.72rem",
                            color: "var(--df-text-muted)",
                          }}
                        >
                          {item.detail}
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: "0.72rem",
                          color: "var(--df-text-muted)",
                          flexShrink: 0,
                        }}
                        title={formatDateTime(item.date)}
                      >
                        {formatRelativeTime(item.date, now)}
                      </div>
                    </div>
                  );
                })}
                {summary.recentActivityPartial && (
                  <p
                    style={{
                      color: "var(--df-text-muted)",
                      fontSize: "0.72rem",
                      marginTop: "0.75rem",
                      marginBottom: 0,
                    }}
                  >
                    Atividade parcial: uma ou mais fontes não puderam ser
                    consultadas.
                  </p>
                )}
              </>
            )}
          </SectionCard>
        </div>

        <div className="col-lg-5">
          <SectionCard
            title="Distribuição por plataforma"
            style={{ marginBottom: "1rem" }}
          >
            {summary.platformDistribution === null ? (
              <EmptyState icon="bi-database-exclamation">
                Consulta de plataformas indisponível.
              </EmptyState>
            ) : summary.platformDistribution.length === 0 ? (
              <EmptyState icon="bi-pc-display">
                Nenhum jogo ativo com plataforma cadastrada.
              </EmptyState>
            ) : (
              <>
                {summary.platformDistribution.map((platform, index) => {
                  const colors = [
                    "#61aef7",
                    "#52d952",
                    "#ffc107",
                    "#c36ffa",
                    "#ff6b9d",
                    "#ff8000",
                  ];
                  const color = colors[index % colors.length];
                  const width = Math.min(
                    100,
                    Math.max(0, platform.percentage),
                  );

                  return (
                    <div key={platform.platformName} className="mb-2">
                      <div
                        className="d-flex justify-content-between mb-1"
                        style={{ fontSize: "0.8rem" }}
                      >
                        <span
                          style={{
                            color: "var(--df-text-secondary)",
                            fontWeight: 600,
                          }}
                        >
                          {platform.platformName}
                        </span>
                        <span style={{ color: "white", fontWeight: 700 }}>
                          {formatPercent(platform.percentage, 1)}
                        </span>
                      </div>
                      <div
                        style={{
                          height: 6,
                          background: "var(--df-surface)",
                          borderRadius: 3,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${width}%`,
                            background: color,
                            borderRadius: 3,
                            transition: "width 0.5s",
                          }}
                        />
                      </div>
                      <div
                        style={{
                          color: "var(--df-text-muted)",
                          fontSize: "0.7rem",
                          marginTop: 2,
                        }}
                      >
                        {formatNumber(platform.gameCount)}{" "}
                        {platform.gameCount === 1 ? "jogo ativo" : "jogos ativos"}
                      </div>
                    </div>
                  );
                })}
                <p
                  style={{
                    color: "var(--df-text-muted)",
                    fontSize: "0.72rem",
                    marginTop: "0.75rem",
                    marginBottom: 0,
                  }}
                >
                  Um jogo pode estar em mais de uma plataforma; por isso, a soma
                  pode passar de 100%.
                </p>
              </>
            )}
          </SectionCard>

          <SectionCard title="Lojas com mais ofertas ativas">
            {summary.topStores === null ? (
              <EmptyState icon="bi-database-exclamation">
                Consulta de ofertas indisponível.
              </EmptyState>
            ) : summary.topStores.length === 0 ? (
              <EmptyState icon="bi-shop">
                Nenhuma oferta ativa cadastrada.
              </EmptyState>
            ) : (
              <>
                {summary.topStores.map((store, index) => (
                  <div
                    key={`${store.storeId ?? store.storeName}-${index}`}
                    className="d-flex justify-content-between align-items-center"
                    style={{
                      padding: "0.45rem 0",
                      borderBottom:
                        index < summary.topStores.length - 1
                          ? "1px solid rgba(255,255,255,0.04)"
                          : "none",
                      gap: "0.75rem",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          color: "white",
                          fontWeight: 600,
                          fontSize: "0.82rem",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {store.storeName}
                      </div>
                      <div
                        style={{
                          color: "var(--df-text-muted)",
                          fontSize: "0.72rem",
                        }}
                      >
                        {formatNumber(store.distinctGames)} jogos distintos
                      </div>
                    </div>
                    <span
                      style={{
                        color: "var(--df-orange)",
                        fontWeight: 800,
                        fontSize: "0.9rem",
                        flexShrink: 0,
                      }}
                    >
                      {formatNumber(store.activeOffers)}
                    </span>
                  </div>
                ))}
                <p
                  style={{
                    color: "var(--df-text-muted)",
                    fontSize: "0.72rem",
                    marginTop: "0.75rem",
                    marginBottom: 0,
                  }}
                >
                  Quantidade de ofertas ativas. Não representa vendas, receita
                  ou comissão.
                </p>
              </>
            )}
          </SectionCard>
        </div>

        <div className="col-12">
          <SectionCard title="Ações rápidas">
            <div className="d-flex flex-wrap gap-2">
              {QUICK_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="btn-df-ghost"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    textDecoration: "none",
                  }}
                >
                  <i className={`bi ${link.icon}`} aria-hidden="true" />
                  {link.label}
                </Link>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
