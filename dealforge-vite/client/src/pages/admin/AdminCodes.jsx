import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../services/api";
import CreatePromoModal from "../partner/CreatePromoModal";
import PromoDeleteDialog from "../../components/PromoDeleteDialog/PromoDeleteDialog";
import { useAuth } from "../../context/AuthContext";
import { useNotification } from "../../context/NotificationContext";
import {
  PROMO_STATUS,
  getPromoStatus,
  getPromoStatusLabel,
  isGlobalPromo,
  summarizePromoCodes,
} from "../../services/promoCodeUtils";
import { formatDate, formatNumber } from "../../services/formatting";

const statusStyle = (status) => {
  if (status === PROMO_STATUS.ACTIVE) {
    return { color: "#52d952", borderColor: "rgba(82,217,82,0.45)" };
  }
  if (status === PROMO_STATUS.EXPIRED) {
    return { color: "#ffc107", borderColor: "rgba(255,193,7,0.45)" };
  }
  if (status === PROMO_STATUS.INACTIVE) {
    return { color: "#ff8a8a", borderColor: "rgba(255,107,107,0.45)" };
  }
  return { color: "var(--df-text-secondary)", borderColor: "var(--df-border)" };
};

const toNumberOrNull = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const shortCreator = (createdBy) => {
  const value = String(createdBy ?? "");
  return value.length > 12 ? `${value.slice(0, 8)}…` : value || "Não informado";
};

const getPlatformNames = (code) =>
  (Array.isArray(code.platforms) ? code.platforms : [])
    .map((platform) => (typeof platform === "string" ? platform : platform.name))
    .filter(Boolean);

export default function AdminCodes() {
  const { user } = useAuth();
  const { showSuccess, showWarning } = useNotification();
  const [codes, setCodes] = useState([]);
  const [games, setGames] = useState([]);
  const [stores, setStores] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [error, setError] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const [copied, setCopied] = useState("");
  const [copyError, setCopyError] = useState("");
  const [editingPromo, setEditingPromo] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deletingPromo, setDeletingPromo] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const copyTimerRef = useRef(null);

  const loadCodes = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.getPromoCodes();
      setCodes(Array.isArray(response) ? response : []);
    } catch (loadError) {
      console.error("Erro ao carregar códigos promocionais:", loadError);
      setCodes([]);
      setError(
        loadError?.message ||
          "Não foi possível carregar os códigos promocionais.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError("");

    const [gamesResult, storesResult, platformsResult] = await Promise.allSettled([
      api.getGames(),
      api.getStores(),
      api.getPlatforms(),
    ]);

    if (gamesResult.status === "fulfilled") {
      setGames(getArray(gamesResult.value));
    }
    if (storesResult.status === "fulfilled") {
      setStores(
        getArray(storesResult.value).map((store) => ({
          ...store,
          id: Number(store.id),
        })),
      );
    }
    if (platformsResult.status === "fulfilled") {
      setPlatforms(
        getArray(platformsResult.value).map((platform) => ({
          ...platform,
          id: Number(platform.id),
        })),
      );
    }

    const failures = [gamesResult, storesResult, platformsResult].filter(
      (result) => result.status === "rejected",
    );

    if (failures.length > 0) {
      console.error(
        "Falha ao carregar catálogo de cupons:",
        failures.map((result) => result.reason),
      );
      setCatalogError(
        "Parte do catálogo (jogos, lojas ou plataformas) não foi carregada. O formulário pode ficar incompleto.",
      );
    }

    setCatalogLoading(false);
  }, []);

  useEffect(() => {
    // As consultas são assíncronas; os estados são atualizados na resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCodes();
  }, [loadCodes]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCatalog();
  }, [loadCatalog]);

  useEffect(
    () => () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  const resetCopyFeedback = () => {
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
    }

    copyTimerRef.current = window.setTimeout(() => {
      setCopied("");
      setCopyError("");
    }, 2000);
  };

  const copyCode = async (code) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Área de transferência indisponível.");
      }

      await navigator.clipboard.writeText(code);
      setCopied(code);
      setCopyError("");
    } catch (clipboardError) {
      console.error("Erro ao copiar código promocional:", clipboardError);
      setCopied("");
      setCopyError(code);
    } finally {
      resetCopyFeedback();
    }
  };

  const openCreate = () => {
    setEditingPromo(null);
    setShowForm(true);
  };

  const openEdit = (promo) => {
    setEditingPromo(promo);
    setShowForm(true);
  };

  const handleDelete = async () => {
    if (!deletingPromo) return;

    setDeleting(true);
    try {
      await api.deletePromoCode(deletingPromo.id);
      setDeletingPromo(null);
      await loadCodes();
      showSuccess("Código promocional excluído com sucesso.");
    } catch (deleteError) {
      console.error("Erro ao excluir código promocional:", deleteError);
      showWarning(
        deleteError?.message ||
          "Não foi possível excluir o código promocional. Tente novamente.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const summary = summarizePromoCodes(codes);
  const unreportedStatuses =
    summary.inactive + summary.invalidDate + summary.unknown;

  const stats = [
    {
      label: "Total de Códigos",
      value: formatNumber(summary.total, "0"),
      color: "var(--df-orange)",
      icon: "bi-ticket-perforated-fill",
    },
    {
      label: "Ativos",
      value: formatNumber(summary.active, "0"),
      color: "#52d952",
      icon: "bi-check-circle-fill",
    },
    {
      label: "Expirados",
      value: formatNumber(summary.expired, "0"),
      color: "#ffc107",
      icon: "bi-clock-history",
    },
    {
      label: "Usos registrados",
      value: formatNumber(summary.totalUses, "0"),
      color: "#61aef7",
      icon: "bi-graph-up",
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 gap-3 flex-wrap">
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
            Visão administrativa dos cupons cadastrados no Supabase.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn-df-ghost"
            onClick={loadCodes}
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1" />
            {loading ? "Atualizando..." : "Atualizar"}
          </button>
          <button type="button" className="btn-df-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" /> Novo cupom
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}{" "}
          <button
            type="button"
            className="btn btn-sm btn-outline-light ms-2"
            onClick={loadCodes}
            disabled={loading}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {catalogError && (
        <div className="alert alert-warning" role="status">
          {catalogError}{" "}
          <button
            type="button"
            className="btn btn-sm btn-outline-dark ms-2"
            onClick={loadCatalog}
            disabled={catalogLoading}
          >
            Recarregar catálogo
          </button>
        </div>
      )}

      <div className="row g-3 mb-3">
        {stats.map((stat) => (
          <div className="col-6 col-md-3" key={stat.label}>
            <div className="df-stat-card">
              <div
                className="stat-icon"
                style={{ background: `${stat.color}22` }}
              >
                <i
                  className={`bi ${stat.icon}`}
                  aria-hidden="true"
                  style={{ color: stat.color }}
                />
              </div>
              <div className="stat-value" style={{ fontSize: "1.5rem" }}>
                {stat.value}
              </div>
              <div className="stat-label">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {unreportedStatuses > 0 && !loading && !error && (
        <p
          style={{ color: "var(--df-text-muted)", fontSize: "0.8rem" }}
          role="status"
        >
          {unreportedStatuses} cupom(ns) está(ão) inativo(s), com validade
          inválida ou sem status confirmado e não entra(m) na contagem de
          ativos.
        </p>
      )}

      {loading ? (
        <div className="p-4 text-center" role="status">
          Carregando códigos promocionais...
        </div>
      ) : codes.length === 0 ? (
        <div
          className="df-stat-card text-center"
          style={{ padding: "2rem" }}
          role="status"
        >
          <i
            className="bi bi-ticket-perforated"
            aria-hidden="true"
            style={{ fontSize: "2rem", color: "var(--df-text-muted)" }}
          />
          <p className="mt-3 mb-0" style={{ color: "var(--df-text-muted)" }}>
            Nenhum código promocional cadastrado.
          </p>
        </div>
      ) : (
        <div className="row g-3">
          {codes.map((code) => {
            const status = getPromoStatus(code);
            const used = toNumberOrNull(code.uses);
            const limit = toNumberOrNull(code.maxUses);
            const discount = toNumberOrNull(code.discountPercentage);
            const usageWidth =
              used !== null && limit !== null && limit > 0
                ? Math.min((used / limit) * 100, 100)
                : 0;
            const progressMax =
              limit !== null && limit > 0
                ? limit
                : Math.max(used ?? 0, 1);
            const progressNow = Math.min(used ?? 0, progressMax);
            const global = isGlobalPromo(code);
            const platformNames = getPlatformNames(code);
            const isOwn = String(code.createdBy) === String(user?.id);

            return (
              <div className="col-md-6 col-xl-4" key={code.id || code.code}>
                <div
                  style={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    padding: "1.25rem",
                    borderRadius: "var(--df-radius)",
                    background: "var(--df-bg-card)",
                    border: "1px solid var(--df-border)",
                    opacity:
                      status === PROMO_STATUS.ACTIVE ||
                      status === PROMO_STATUS.EXPIRED
                        ? 1
                        : 0.75,
                  }}
                >
                  <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
                    <div>
                      <div
                        style={{
                          fontFamily: "var(--df-font-display)",
                          fontWeight: 900,
                          fontSize: "1.15rem",
                          color: "var(--df-orange)",
                        }}
                      >
                        {discount === null
                          ? "Desconto não informado"
                          : `${formatNumber(discount)}% OFF`}
                      </div>
                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: "var(--df-text-muted)",
                          marginTop: 2,
                        }}
                      >
                        {global
                          ? "Cupom global (qualquer jogo)"
                          : code.game?.title ||
                            code.game?.name ||
                            code.description ||
                            "Jogo não informado"}
                      </div>
                    </div>
                    <div className="d-flex flex-column align-items-end gap-1">
                      <span
                        className="df-badge"
                        style={{
                          ...statusStyle(status),
                          border: "1px solid",
                          background: "var(--df-surface)",
                        }}
                      >
                        {getPromoStatusLabel(status)}
                      </span>
                      <span
                        style={{
                          fontSize: "0.68rem",
                          color: "var(--df-text-muted)",
                          textAlign: "right",
                        }}
                      >
                        {code.stores?.length
                          ? code.stores.map((store) => store.name).join(", ")
                          : code.platform || "Sem loja informada"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label={`Copiar código ${code.code}`}
                    onClick={() => copyCode(code.code)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.25rem",
                      width: "100%",
                      marginBottom: "0.5rem",
                      padding: "0.55rem 0.75rem",
                      borderRadius: "8px",
                      border: "1px dashed var(--df-border)",
                      background: "var(--df-surface)",
                      color: "var(--df-text-primary)",
                      fontFamily: "monospace",
                      fontWeight: 700,
                      letterSpacing: "1px",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <i
                      className={`bi ${
                        copyError === code.code
                          ? "bi-exclamation-triangle"
                          : "bi-clipboard"
                      }`}
                      aria-hidden="true"
                    />
                    <span aria-live="polite">
                      {copied === code.code ? "✓ COPIADO!" : code.code}
                    </span>
                  </button>

                  {copyError === code.code && (
                    <div
                      role="alert"
                      style={{
                        color: "var(--df-alert-danger-text)",
                        fontSize: "0.7rem",
                        marginTop: "-0.4rem",
                        marginBottom: "0.6rem",
                      }}
                    >
                      Falha ao copiar. Selecione o código acima e copie
                      manualmente.
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: "0.72rem",
                      color: "var(--df-text-muted)",
                      marginBottom: "0.5rem",
                    }}
                  >
                    <i className="bi bi-person-badge me-1" />
                    Criado por: {isOwn ? "Você" : shortCreator(code.createdBy)}
                    <span className="d-block">
                      <i className="bi bi-controller me-1" />
                      Plataformas:{" "}
                      {platformNames.length > 0
                        ? platformNames.join(", ")
                        : "Todas"}
                    </span>
                  </div>

                  <div className="mb-2">
                    <div
                      className="d-flex justify-content-between mb-1"
                      style={{
                        fontSize: "0.7rem",
                        color: "var(--df-text-muted)",
                      }}
                    >
                      <span>
                        {used === null
                          ? "Usos não informados"
                          : `${formatNumber(used)} usos`}
                      </span>
                      <span>
                        {limit === null
                          ? "Sem limite"
                          : `${formatNumber(limit)} máx.`}
                      </span>
                    </div>
                    <div
                      style={{
                        height: 4,
                        background: "var(--df-border)",
                        borderRadius: 2,
                        overflow: "hidden",
                      }}
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={progressMax}
                      aria-valuenow={progressNow}
                      aria-label={`Uso do código ${code.code}`}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${usageWidth}%`,
                          background:
                            used !== null && limit !== null && used >= limit
                              ? "#ff4444"
                              : "var(--df-orange)",
                          borderRadius: 2,
                        }}
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: "0.7rem",
                      color: "var(--df-text-muted)",
                    }}
                  >
                    Expira:{" "}
                    {code.expiresAt
                      ? formatDate(code.expiresAt, "Validade inválida")
                      : "Sem validade"}
                  </div>

                  <div
                    className="d-flex gap-2 mt-3 pt-3 flex-wrap"
                    style={{
                      borderTop: "1px solid var(--df-border)",
                      marginTop: "auto",
                    }}
                  >
                    <button
                      type="button"
                      className="btn-df-ghost"
                      onClick={() => openEdit(code)}
                    >
                      <i className="bi bi-pencil-square me-1" /> Editar
                    </button>
                    <button
                      type="button"
                      className="btn-df-ghost"
                      style={{ color: "var(--df-alert-danger-text)" }}
                      onClick={() => setDeletingPromo(code)}
                    >
                      <i className="bi bi-trash me-1" /> Excluir
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <CreatePromoModal
          isOpen
          onClose={() => {
            setShowForm(false);
            setEditingPromo(null);
          }}
          onSaved={loadCodes}
          promo={editingPromo}
          games={games}
          stores={stores}
          platforms={platforms}
          loadingStores={catalogLoading}
          loadingPlatforms={catalogLoading}
        />
      )}

      <PromoDeleteDialog
        promo={deletingPromo}
        busy={deleting}
        onCancel={() => setDeletingPromo(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
