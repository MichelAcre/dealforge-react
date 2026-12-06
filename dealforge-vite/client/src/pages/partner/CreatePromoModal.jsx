import { useState } from "react";
import { api } from "../../services/api";

const initialFormData = {
  code: "",
  discount_percentage: "",
  game_id: "",
  store_ids: [],
  usage_conditions: "",
  expires_at: "",
  max_uses: "",
};

const getGameName = (game) =>
  game?.title || game?.name || game?.game_name || "Jogo";

function StoreLogo({ logoSrc, storeName }) {
  const [broken, setBroken] = useState(false);

  if (!logoSrc || broken) {
    return <i className="bi bi-shop text-white" />;
  }

  return (
    <img
      src={logoSrc}
      alt={storeName}
      onError={() => setBroken(true)}
      style={{
        width: "24px",
        height: "24px",
        objectFit: "contain",
      }}
    />
  );
}

export default function CreatePromoModal({
  isOpen,
  onClose,
  onCreated,
  games = [],
  stores = [],
  loadingStores = false,
  storeError = "",
}) {
  const [formData, setFormData] = useState(initialFormData);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleStoreChange = (e) => {
    const storeId = Number(e.target.value);
    setFormData((prev) => ({
      ...prev,
      store_ids: e.target.checked
        ? [...prev.store_ids, storeId]
        : prev.store_ids.filter((id) => id !== storeId),
    }));
  };

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.store_ids.length === 0) {
      alert("Selecione pelo menos uma loja.");
      return;
    }

    setSubmitting(true);

    try {
      await api.createPromoCode({
        ...formData,
        code: formData.code.trim().toUpperCase(),
        game_id: Number(formData.game_id),
        discount_percentage: Number(formData.discount_percentage),
        max_uses: Number(formData.max_uses),
        store_ids: formData.store_ids,
      });

      setFormData(initialFormData);
      onClose();
      if (onCreated) {
        await onCreated();
      }
      alert("Promo Code criado com sucesso!");
    } catch (error) {
      console.error("Erro ao criar Promo Code:", error);
      alert(error.message || "Não foi possível criar o Promo Code.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={handleClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0,0,0,0.75)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "650px",
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#171717",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "16px",
          padding: "1.5rem",
          boxShadow: "0 20px 80px rgba(0,0,0,0.5)",
        }}
      >
        <div className="d-flex justify-content-between align-items-start mb-4">
          <div>
            <h3 className="df-title mb-1" style={{ fontSize: "1.3rem" }}>
              Criar novo Promo Code
            </h3>
            <p
              className="mb-0"
              style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}
            >
              Preencha as informações da sua promoção.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="btn"
            style={{
              color: "white",
              fontSize: "1.3rem",
              padding: "0 0.4rem",
              border: "none",
            }}
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label text-white">Código promocional</label>
              <input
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
              <label className="form-label text-white">Desconto (%)</label>
              <input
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
              <label className="form-label text-white">
                Limite de utilizações
              </label>
              <input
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
              <label className="form-label text-white">Jogo</label>
              <select
                name="game_id"
                className="form-select"
                value={formData.game_id}
                onChange={handleChange}
                required
              >
                <option value="">Selecione um jogo</option>
                {games.map((game) => (
                  <option key={game.id} value={game.id}>
                    {getGameName(game)}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12">
              <label className="form-label text-white mb-2">
                Lojas participantes
              </label>

              <div
                style={{
                  background: "rgba(255,255,255,0.035)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "10px",
                  padding: "1rem",
                }}
              >
                {loadingStores ? (
                  <div
                    style={{
                      color: "var(--df-text-muted)",
                      fontSize: "0.85rem",
                    }}
                  >
                    <i className="bi bi-arrow-repeat me-2" />
                    Carregando lojas...
                  </div>
                ) : storeError ? (
                  <div style={{ color: "#ff7777", fontSize: "0.85rem" }}>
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
                                : "rgba(255,255,255,0.035)",
                              border: checked
                                ? "1px solid var(--df-orange)"
                                : "1px solid rgba(255,255,255,0.07)",
                            }}
                          >
                            <input
                              type="checkbox"
                              className="form-check-input m-0"
                              value={storeId}
                              checked={checked}
                              onChange={handleStoreChange}
                            />

                            <StoreLogo
                              logoSrc={logoSrc}
                              storeName={store.name}
                            />

                            <span style={{ color: "white", fontSize: "0.85rem" }}>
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
              <label className="form-label text-white">Data de expiração</label>
              <input
                type="date"
                name="expires_at"
                className="form-control"
                min={new Date().toLocaleDateString("en-CA")}
                value={formData.expires_at}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-12">
              <label className="form-label text-white">
                Condições de utilização
              </label>
              <textarea
                name="usage_conditions"
                className="form-control"
                rows="3"
                placeholder="Descreva as condições para utilizar este código..."
                value={formData.usage_conditions}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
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
                  Criando...
                </>
              ) : (
                <>
                  <i className="bi bi-plus-lg me-1" />
                  Criar Promo Code
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}