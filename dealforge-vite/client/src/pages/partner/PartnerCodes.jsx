import { useState } from "react";
import CreatePromoModal from "./CreatePromoModal";
import PromoDeleteDialog from "../../components/PromoDeleteDialog/PromoDeleteDialog";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useNotification } from "../../context/NotificationContext";
import {
  canManagePromo,
  getPromoStatus,
  getPromoStatusLabel,
  isGlobalPromo,
} from "../../services/promoCodeUtils";
import { formatDate, formatNumber, formatPercent } from "../../services/formatting";

const getCodeStores = (code) => {
  if (Array.isArray(code.stores) && code.stores.length > 0) {
    return code.stores
      .map((store) => (typeof store === "string" ? store : store.name))
      .filter(Boolean);
  }
  if (Array.isArray(code.storeNames) && code.storeNames.length > 0) {
    return code.storeNames;
  }
  if (typeof code.storeNames === "string" && code.storeNames) {
    return code.storeNames.split(",").map((s) => s.trim());
  }
  if (code.store) return [code.store.name || code.store];
  return [];
};

const getCodePlatforms = (code) => {
  if (!Array.isArray(code.platforms)) return [];
  return code.platforms
    .map((platform) => (typeof platform === "string" ? platform : platform.name))
    .filter(Boolean);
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
  return { color: "var(--df-text-secondary)", background: "var(--df-surface)" };
};

const toNullableNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export default function PartnerCodes({
  codes = [],
  games = [],
  stores = [],
  platforms = [],
  loadingCodes = false,
  codesError = "",
  loadingStores = false,
  storeError = "",
  loadingPlatforms = false,
  platformError = "",
  onReloadCodes,
}) {
  const { user } = useAuth();
  const { showSuccess, showWarning } = useNotification();
  const [showForm, setShowForm] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);
  const [deletingPromo, setDeletingPromo] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingPromo(null);
    setShowForm(true);
  };

  const openEdit = (promo) => {
    setEditingPromo(promo);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingPromo(null);
  };

  const handleDelete = async () => {
    if (!deletingPromo) return;

    setDeleting(true);
    try {
      await api.deletePromoCode(deletingPromo.id);
      setDeletingPromo(null);
      if (onReloadCodes) await onReloadCodes();
      showSuccess("Código promocional excluído com sucesso.");
    } catch (error) {
      console.error("Erro ao excluir Promo Code:", error);
      showWarning(
        error?.message ||
          "Não foi possível excluir o código promocional. Tente novamente.",
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loadingCodes && codes.length === 0) {
    return (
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
            Códigos indisponíveis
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
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
            🎟️ Meus Códigos
          </h1>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            Crie, edite e gerencie os códigos promocionais exibidos para os usuários
          </p>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          {onReloadCodes && (
            <button
              type="button"
              className="btn-df-ghost"
              onClick={onReloadCodes}
            >
              <i className="bi bi-arrow-clockwise me-1" />
              Atualizar
            </button>
          )}
          <button
            type="button"
            className="btn-df-primary"
            onClick={openCreate}
          >
            <i className="bi bi-plus-lg me-1" />
            Criar Promo Code
          </button>
        </div>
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
          <div style={{ color: "var(--df-alert-warning-text)", fontWeight: 700, fontSize: "0.85rem" }}>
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
            {codesError} A lista abaixo reflete a última consulta concluída.
          </div>
        </div>
      )}

      <div className="row g-3">
        {codes.map((code) => {
          const codeStores = getCodeStores(code);
          const codePlatforms = getCodePlatforms(code);
          const status = getPromoStatus(code);
          const uses = toNullableNumber(code.uses ?? code.used_count);
          const limit = toNullableNumber(code.maxUses ?? code.max_uses);
          const discount = toNullableNumber(
            code.discountPercentage ?? code.discount_percentage,
          );
          const expiresAt = code.expiresAt ?? code.expiry;
          const global = isGlobalPromo(code);
          const manageable = canManagePromo(code, {
            userId: user?.id,
            role: "partner",
          });

          return (
            <div className="col-12 col-md-6 col-xl-4" key={code.id || code.code}>
              <div
                className="df-stat-card h-100 d-flex flex-column"
                style={{ padding: "1.25rem" }}
              >
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div>
                    <div
                      style={{
                        color: "var(--df-text-muted)",
                        fontSize: "0.75rem",
                        marginBottom: "0.35rem",
                      }}
                    >
                      CÓDIGO PROMOCIONAL
                    </div>

                    <div
                      style={{
                        fontFamily: "var(--df-font-display)",
                        fontWeight: 900,
                        fontSize: "1.25rem",
                        color: "var(--df-orange)",
                        letterSpacing: "1px",
                      }}
                    >
                      {code.code}
                    </div>
                  </div>

                  <span
                    style={{
                      ...statusStyle(status),
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      padding: "0.35rem 0.65rem",
                      borderRadius: "20px",
                    }}
                  >
                    {getPromoStatusLabel(status)}
                  </span>
                </div>

                <div className="mb-3">
                  <div
                    style={{
                      fontSize: "1.7rem",
                      fontWeight: 900,
                      color: "var(--df-text-primary)",
                    }}
                  >
                    {discount === null
                      ? "Não informado"
                      : formatPercent(discount, 1)}
                    <span
                      style={{
                        fontSize: "0.8rem",
                        fontWeight: 500,
                        color: "var(--df-text-muted)",
                        marginLeft: "0.4rem",
                      }}
                    >
                      de desconto
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--df-text-muted)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.65rem",
                  }}
                >
                  <div>
                    <i className="bi bi-controller me-2" />
                    {global
                      ? "Cupom global (qualquer jogo)"
                      : code.game?.title ||
                        code.game?.name ||
                        code.game ||
                        "Jogo não informado"}
                  </div>

                  <div>
                    <i className="bi bi-shop me-2" />
                    {codeStores.length > 0
                      ? codeStores.join(", ")
                      : "Lojas não informadas"}
                  </div>

                  <div>
                    <i className="bi bi-controller me-2" />
                    {codePlatforms.length > 0
                      ? codePlatforms.join(", ")
                      : "Todas as plataformas"}
                  </div>

                  <div>
                    <i className="bi bi-people me-2" />
                    Usos:{" "}
                    {uses === null ? "Não informado" : formatNumber(uses)} /{" "}
                    {limit === null ? "Não informado" : formatNumber(limit)}
                  </div>

                  <div>
                    <i className="bi bi-calendar-event me-2" />
                    Expira em:{" "}
                    {expiresAt
                      ? formatDate(expiresAt, "Data inválida")
                      : "Sem validade"}
                  </div>
                </div>

                {code.usageConditions && (
                  <div
                    className="mt-3 pt-3"
                    style={{
                      borderTop: "1px solid var(--df-border)",
                      fontSize: "0.8rem",
                      color: "var(--df-text-muted)",
                    }}
                  >
                    <strong style={{ color: "var(--df-text-primary)" }}>
                      Condições de uso:
                    </strong>
                    <p className="mb-0 mt-1">{code.usageConditions}</p>
                  </div>
                )}

                {manageable && (
                  <div
                    className="d-flex gap-2 mt-3 pt-3 flex-wrap"
                    style={{ borderTop: "1px solid var(--df-border)", marginTop: "auto" }}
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
                )}
              </div>
            </div>
          );
        })}

        {codes.length === 0 && (
          <div className="col-12">
            <div className="df-stat-card text-center" style={{ padding: "2rem" }}>
              <i
                className="bi bi-ticket-perforated"
                style={{ fontSize: "2rem", color: "var(--df-text-muted)" }}
              />
              <p className="mt-3 mb-0" style={{ color: "var(--df-text-muted)" }}>
                Você ainda não possui Promo Codes.
              </p>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <CreatePromoModal
          isOpen
          onClose={closeForm}
          onSaved={onReloadCodes}
          promo={editingPromo}
          games={games}
          stores={stores}
          platforms={platforms}
          loadingStores={loadingStores}
          storeError={storeError}
          loadingPlatforms={loadingPlatforms}
          platformError={platformError}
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
