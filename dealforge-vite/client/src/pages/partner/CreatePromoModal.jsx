import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { useNotification } from "../../context/NotificationContext";

const buildInitialFormData = (promo = null) => ({
  code: promo?.code ?? "",
  discount_percentage:
    promo?.discountPercentage ?? promo?.discount_percentage ?? "",
  game_id: promo?.gameId ?? promo?.game_id ?? "",
  store_ids: (promo?.stores ?? [])
    .map((store) => Number(store.id))
    .filter(Number.isInteger),
  platform_ids: (promo?.platforms ?? [])
    .map((platform) => Number(platform.id))
    .filter(Number.isInteger),
  usage_conditions: promo?.usageConditions ?? promo?.usage_conditions ?? "",
  expires_at: promo?.expiresAt ? String(promo.expiresAt).slice(0, 10) : "",
  max_uses: promo?.maxUses ?? promo?.max_uses ?? "",
  is_active: promo?.isActive ?? promo?.is_active ?? true,
});

const getGameName = (game) =>
  game?.title || game?.name || game?.game_name || "Jogo";

const toggleId = (values, id) =>
  values.includes(id)
    ? values.filter((value) => value !== id)
    : [...values, id];

function StoreLogo({ logoSrc, storeName }) {
  const [broken, setBroken] = useState(false);

  if (!logoSrc || broken) {
    return <i className="bi bi-shop" aria-hidden="true" />;
  }

  return (
    <img
      src={logoSrc}
      alt={storeName}
      onError={() => setBroken(true)}
      style={{ width: "24px", height: "24px", objectFit: "contain" }}
    />
  );
}

export default function CreatePromoModal({
  isOpen,
  onClose,
  onCreated,
  onSaved,
  promo = null,
  games = [],
  stores = [],
  platforms = [],
  loadingStores = false,
  storeError = "",
  loadingPlatforms = false,
  platformError = "",
}) {
  const [formData, setFormData] = useState(() => buildInitialFormData(promo));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const { showSuccess } = useNotification();
  const isEditing = Boolean(promo?.id);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key !== "Escape" || submitting) return;
      onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleStoreChange = (storeId) => {
    setFormData((previous) => ({
      ...previous,
      store_ids: toggleId(previous.store_ids, storeId),
    }));
  };

  const handlePlatformChange = (platformId) => {
    setFormData((previous) => ({
      ...previous,
      platform_ids: toggleId(previous.platform_ids, platformId),
    }));
  };

  const handleClose = () => {
    if (submitting) return;
    setFormData(buildInitialFormData(promo));
    setFormError("");
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (formData.store_ids.length === 0) {
      setFormError("Selecione pelo menos uma loja.");
      return;
    }

    setSubmitting(true);
    setFormError("");

    try {
      const expiresAt = formData.expires_at
        ? new Date(`${formData.expires_at}T23:59:59`).toISOString()
        : null;

      const payload = {
        code: formData.code.trim().toUpperCase(),
        discount_percentage: Number(formData.discount_percentage),
        game_id: formData.game_id === "" ? null : Number(formData.game_id),
        max_uses: Number(formData.max_uses),
        expires_at: expiresAt,
        store_ids: formData.store_ids,
        platform_ids: formData.platform_ids,
        usage_conditions: formData.usage_conditions.trim() || null,
        is_active: formData.is_active === true,
      };

      if (isEditing) {
        await api.updatePromoCode(promo.id, payload);
      } else {
        await api.createPromoCode(payload);
      }
    } catch (error) {
      console.error("Erro ao salvar Promo Code:", error);
      setFormError(
        error?.message ||
          (isEditing
            ? "Não foi possível atualizar o código promocional."
            : "Não foi possível criar o código promocional."),
      );
      setSubmitting(false);
      return;
    }

    showSuccess(
      isEditing
        ? "Código promocional atualizado com sucesso."
        : "Código promocional criado com sucesso.",
    );
    setSubmitting(false);
    onClose();

    const notifySaved = onSaved ?? onCreated;
    if (notifySaved) {
      try {
        await notifySaved();
      } catch (reloadError) {
        console.error("Erro ao recarregar códigos promocionais:", reloadError);
      }
    }
  };

  return (
    <div
      onClick={handleClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "var(--df-overlay)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        overflowY: "auto",
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-form-title"
        style={{
          width: "100%",
          maxWidth: "680px",
          maxHeight: "min(92vh, 900px)",
          overflowY: "auto",
          background: "var(--df-bg-card)",
          color: "var(--df-text-primary)",
          border: "1px solid var(--df-border)",
          borderRadius: "16px",
          padding: "1.5rem",
          boxShadow: "var(--df-shadow-soft)",
        }}
      >
        <div className="d-flex justify-content-between align-items-start mb-4 gap-2">
          <div>
            <h3
              id="promo-form-title"
              className="df-title mb-1"
              style={{ fontSize: "1.3rem" }}
            >
              {isEditing ? "Editar Promo Code" : "Criar novo Promo Code"}
            </h3>
            <p
              className="mb-0"
              style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}
            >
              {isEditing
                ? "Atualize as informações e os vínculos deste cupom."
                : "Preencha as informações da sua promoção."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="btn"
            aria-label="Fechar formulário"
            style={{
              color: "var(--df-text-primary)",
              fontSize: "1.3rem",
              padding: "0 0.4rem",
              border: "none",
              background: "transparent",
            }}
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {formError && (
            <div className="alert alert-danger" role="alert">
              {formError}
            </div>
          )}

          <div className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="promo-code">
                Código promocional
              </label>
              <input
                id="promo-code"
                type="text"
                name="code"
                className="form-control"
                placeholder="Ex: DEALFORGE20"
                value={formData.code}
                onChange={handleChange}
                required
                style={{ textTransform: "uppercase" }}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label" htmlFor="promo-discount">
                Desconto (%)
              </label>
              <input
                id="promo-discount"
                type="number"
                name="discount_percentage"
                className="form-control"
                placeholder="Ex: 20"
                min="1"
                max="100"
                value={formData.discount_percentage}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-6">
              <label className="form-label" htmlFor="promo-max-uses">
                Limite de utilizações
              </label>
              <input
                id="promo-max-uses"
                type="number"
                name="max_uses"
                className="form-control"
                placeholder="Ex: 100"
                min="1"
                value={formData.max_uses}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="promo-game">
                Jogo
              </label>
              <select
                id="promo-game"
                name="game_id"
                className="form-select"
                value={formData.game_id}
                onChange={handleChange}
              >
                <option value="">Cupom global (qualquer jogo)</option>
                {games.map((game) => (
                  <option key={game.id} value={game.id}>
                    {getGameName(game)}
                  </option>
                ))}
              </select>
              <small style={{ color: "var(--df-text-muted)" }}>
                Deixe em “Cupom global” para valer em qualquer jogo.
              </small>
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="promo-expires">
                Data de expiração
              </label>
              <input
                id="promo-expires"
                type="date"
                name="expires_at"
                className="form-control"
                value={formData.expires_at}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-12">
              <span className="form-label d-block mb-2">
                Lojas participantes
              </span>

              <div
                style={{
                  background: "var(--df-surface)",
                  border: "1px solid var(--df-border)",
                  borderRadius: "10px",
                  padding: "1rem",
                }}
              >
                {loadingStores ? (
                  <div
                    role="status"
                    style={{
                      color: "var(--df-text-muted)",
                      fontSize: "0.85rem",
                    }}
                  >
                    <i className="bi bi-arrow-repeat me-2" />
                    Carregando lojas...
                  </div>
                ) : storeError ? (
                  <div role="alert" style={{ color: "var(--df-alert-danger-text)", fontSize: "0.85rem" }}>
                    <i className="bi bi-exclamation-circle me-2" />
                    {storeError}
                  </div>
                ) : stores.length === 0 ? (
                  <div
                    style={{
                      color: "var(--df-text-muted)",
                      fontSize: "0.85rem",
                    }}
                  >
                    Nenhuma loja disponível na tabela stores.
                  </div>
                ) : (
                  <div className="row g-2">
                    {stores.map((store) => {
                      const storeId = Number(store.id);
                      const checked = formData.store_ids.includes(storeId);
                      const logoSrc = store.logo_url || store.logoUrl;

                      return (
                        <div className="col-12 col-sm-6" key={storeId}>
                          <label
                            className="d-flex align-items-center gap-2"
                            style={{
                              cursor: "pointer",
                              padding: "0.65rem",
                              borderRadius: "8px",
                              background: checked
                                ? "rgba(255,140,0,0.12)"
                                : "var(--df-surface)",
                              border: checked
                                ? "1px solid var(--df-orange)"
                                : "1px solid var(--df-border)",
                            }}
                          >
                            <input
                              type="checkbox"
                              className="form-check-input m-0"
                              value={storeId}
                              checked={checked}
                              onChange={() => handleStoreChange(storeId)}
                            />

                            <StoreLogo
                              logoSrc={logoSrc}
                              storeName={store.name}
                            />

                            <span style={{ fontSize: "0.85rem" }}>
                              {store.name}
                            </span>
                          </label>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <small
                style={{
                  color: "var(--df-text-muted)",
                  display: "block",
                  marginTop: "0.5rem",
                }}
              >
                Você pode selecionar mais de uma loja.
              </small>
            </div>

            <div className="col-12">
              <span className="form-label d-block mb-2">
                Plataformas (opcional)
              </span>

              {loadingPlatforms ? (
                <p
                  role="status"
                  style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}
                >
                  Carregando plataformas...
                </p>
              ) : platformError ? (
                <p
                  role="alert"
                  style={{ color: "var(--df-alert-danger-text)", fontSize: "0.85rem" }}
                >
                  {platformError}
                </p>
              ) : platforms.length === 0 ? (
                <p style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}>
                  Nenhuma plataforma cadastrada.
                </p>
              ) : (
                <div className="d-flex flex-wrap gap-2">
                  {platforms.map((platform) => {
                    const platformId = Number(platform.id);
                    const selected =
                      formData.platform_ids.includes(platformId);

                    return (
                      <button
                        key={platformId}
                        type="button"
                        className={
                          selected ? "btn-df-primary" : "btn-df-ghost"
                        }
                        aria-pressed={selected}
                        onClick={() => handlePlatformChange(platformId)}
                        style={{ padding: "0.45rem 0.85rem" }}
                      >
                        <i className="bi bi-controller me-1" aria-hidden="true" />
                        {platform.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <small
                style={{
                  color: "var(--df-text-muted)",
                  display: "block",
                  marginTop: "0.5rem",
                }}
              >
                Sem plataformas selecionadas, o cupom vale para todas.
              </small>
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="promo-conditions">
                Condições de utilização
              </label>
              <textarea
                id="promo-conditions"
                name="usage_conditions"
                className="form-control"
                rows="3"
                placeholder="Descreva as condições para utilizar este código..."
                value={formData.usage_conditions}
                onChange={handleChange}
              />
            </div>

            <div className="col-12">
              <label
                className="d-flex align-items-center gap-2"
                style={{ cursor: "pointer" }}
              >
                <input
                  type="checkbox"
                  name="is_active"
                  className="form-check-input m-0"
                  checked={formData.is_active}
                  onChange={handleChange}
                />
                <span>
                  Cupom ativo
                  <small
                    className="d-block"
                    style={{ color: "var(--df-text-muted)" }}
                  >
                    Cupons inativos deixam de aparecer para os usuários.
                  </small>
                </span>
              </label>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4 flex-wrap">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={handleClose}
              disabled={submitting}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="btn-df-primary"
              disabled={submitting || loadingStores || stores.length === 0}
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  {isEditing ? "Salvando..." : "Criando..."}
                </>
              ) : (
                <>
                  <i className={`bi ${isEditing ? "bi-check2" : "bi-plus-lg"} me-1`} />
                  {isEditing ? "Salvar alterações" : "Criar Promo Code"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
