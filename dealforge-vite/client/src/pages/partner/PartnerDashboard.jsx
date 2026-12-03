
import { useState, useEffect } from "react";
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

const getArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

export default function PartnerDashboard() {
  const [codes, setCodes] = useState([]);
  const [games, setGames] = useState([]);
  const [stores, setStores] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStores, setLoadingStores] = useState(true);
  const [storeError, setStoreError] = useState("");

  const [formData, setFormData] = useState(initialFormData);

  const loadCodes = async () => {
    const response = await api.getPromoCodes();
    setCodes(getArray(response));
  };

  useEffect(() => {
    const loadData = async () => {
      const [codesResult, gamesResult, storesResult] =
        await Promise.allSettled([
          api.getPromoCodes(),
          api.getGames(),
          api.getPartners(),
        ]);

      if (codesResult.status === "fulfilled") {
        setCodes(getArray(codesResult.value));
      } else {
        console.error("Erro ao carregar Promo Codes:", codesResult.reason);
      }

      if (gamesResult.status === "fulfilled") {
        setGames(getArray(gamesResult.value));
      } else {
        console.error("Erro ao carregar jogos:", gamesResult.reason);
      }

      if (storesResult.status === "fulfilled") {
        const storeList = getArray(storesResult.value);

        setStores(
          storeList.map((store) => ({
            ...store,
            id: Number(store.id),
          }))
        );

        if (storeList.length === 0) {
          setStoreError("Nenhuma loja foi encontrada no banco de dados.");
        }
      } else {
        console.error("Erro ao carregar lojas:", storesResult.reason);
        setStoreError(
          storesResult.reason?.message || "Não foi possível carregar as lojas."
        );
      }

      setLoadingStores(false);
    };

    loadData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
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

  const closeModal = () => {
    if (loading) return;
    setShowForm(false);
  };

  const handleCreatePromo = async (e) => {
    e.preventDefault();

    if (formData.store_ids.length === 0) {
      alert("Selecione pelo menos uma loja.");
      return;
    }

    setLoading(true);

    try {
      await api.createPromoCode({
        ...formData,
        code: formData.code.trim().toUpperCase(),
        game_id: Number(formData.game_id),
        discount_percentage: Number(formData.discount_percentage),
        max_uses: Number(formData.max_uses),
        store_ids: formData.store_ids,
      });

      await loadCodes();

      setFormData(initialFormData);
      setShowForm(false);

      alert("Promo Code criado com sucesso!");
    } catch (error) {
      console.error("Erro ao criar Promo Code:", error);
      alert(error.message || "Não foi possível criar o Promo Code.");
    } finally {
      setLoading(false);
    }
  };

  const getGameName = (game) =>
    game?.name || game?.title || game?.game_name || "Jogo";

  const getCodeStores = (code) => {
    if (Array.isArray(code.stores) && code.stores.length > 0) {
      return code.stores
        .map((store) =>
          typeof store === "string" ? store : store.name
        )
        .filter(Boolean);
    }

    if (Array.isArray(code.storeNames) && code.storeNames.length > 0) {
      return code.storeNames;
    }

    if (code.store) return [code.store];

    return [];
  };

  const formatDate = (date) => {
    if (!date) return "Não informado";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Não informado";

    return parsedDate.toLocaleDateString("pt-BR");
  };

  return (
    <div>
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1
            className="df-title"
            style={{ fontSize: "1.6rem", margin: 0 }}
          >
            Dashboard Parceiro
          </h1>

          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            Gerencie suas promoções e códigos
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        {[
          {
            label: "Meus Códigos",
            value: codes.length,
            icon: "bi-ticket-perforated-fill",
            color: "var(--df-orange)",
          },
          {
            label: "Usos Totais",
            value: codes.reduce(
              (sum, code) => sum + (Number(code.uses) || 0),
              0
            ),
            icon: "bi-graph-up",
            color: "#52d952",
          },
          {
            label: "Promoções Ativas",
            value: codes.filter((code) => code.isActive).length,
            icon: "bi-tag-fill",
            color: "#61aef7",
          },
          {
            label: "Comissão do Mês",
            value: "—",
            icon: "bi-cash-stack",
            color: "#c36ffa",
          },
        ].map((stat, index) => (
          <div className="col-6 col-md-3" key={index}>
            <div className="df-stat-card">
              <div
                className="stat-icon"
                style={{ background: stat.color + "22" }}
              >
                <i
                  className={`bi ${stat.icon}`}
                  style={{ color: stat.color }}
                />
              </div>

              <div
                className="stat-value"
                style={{ fontSize: "1.4rem" }}
              >
                {stat.value}
              </div>

              <div className="stat-label">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Wallet */}
      <div className="df-wallet-card mb-4">
        <div className="d-flex justify-content-between align-items-start">
          <div>
            <div
              style={{
                fontSize: "0.75rem",
                fontFamily: "var(--df-font-display)",
                fontWeight: 700,
                color: "rgba(255,255,255,0.7)",
                textTransform: "uppercase",
              }}
            >
              Saldo DealForge
            </div>

            <div
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 900,
                fontSize: "1rem",
                color: "white",
              }}
            >
              —
            </div>

            <div
              style={{
                fontSize: "0.8rem",
                color: "rgba(255,255,255,0.7)",
              }}
            >
              Informações financeiras indisponíveis
            </div>
          </div>
        </div>
      </div>

      {/* My Codes */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div
          style={{
            fontFamily: "var(--df-font-display)",
            fontWeight: 800,
            fontSize: "1.1rem",
            color: "white",
          }}
        >
          🎟️ Meus Códigos
        </div>

        <button
          className="btn-df-primary"
          onClick={() => setShowForm(true)}
        >
          <i className="bi bi-plus-lg me-1" />
          Criar Promo Code
        </button>
      </div>

      {/* Promo Codes List */}
      <div className="row g-3">
        {codes.map((code) => {
          const codeStores = getCodeStores(code);

          return (
            <div className="col-12 col-md-6 col-xl-4" key={code.id || code.code}>
              <div
                className="df-stat-card h-100"
                style={{
                  padding: "1.25rem",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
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
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      padding: "0.35rem 0.65rem",
                      borderRadius: "20px",
                      background: code.isActive
                        ? "rgba(82,217,82,0.12)"
                        : "rgba(255,255,255,0.08)",
                      color: code.isActive ? "#52d952" : "#aaa",
                    }}
                  >
                    {code.isActive ? "Ativo" : "Inativo"}
                  </span>
                </div>

                <div className="mb-3">
                  <div
                    style={{
                      fontSize: "1.7rem",
                      fontWeight: 900,
                      color: "white",
                    }}
                  >
                    {code.discountPercentage ?? code.discount ?? 0}%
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
                    {code.game?.name ||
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
                    <i className="bi bi-people me-2" />
                    Usos: {code.uses || 0} / {code.maxUses || 0}
                  </div>

                  <div>
                    <i className="bi bi-calendar-event me-2" />
                    Expira em: {formatDate(code.expiresAt || code.expiry)}
                  </div>
                </div>

                {code.usageConditions && (
                  <div
                    className="mt-3 pt-3"
                    style={{
                      borderTop: "1px solid rgba(255,255,255,0.08)",
                      fontSize: "0.8rem",
                      color: "var(--df-text-muted)",
                    }}
                  >
                    <strong style={{ color: "white" }}>
                      Condições de uso:
                    </strong>

                    <p className="mb-0 mt-1">
                      {code.usageConditions}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {codes.length === 0 && (
          <div className="col-12">
            <div
              className="df-stat-card text-center"
              style={{ padding: "2rem" }}
            >
              <i
                className="bi bi-ticket-perforated"
                style={{
                  fontSize: "2rem",
                  color: "var(--df-text-muted)",
                }}
              />

              <p
                className="mt-3 mb-0"
                style={{ color: "var(--df-text-muted)" }}
              >
                Você ainda não possui Promo Codes.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Creation Modal */}
      {showForm && (
        <div
          onClick={closeModal}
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
            {/* Modal Header */}
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div>
                <h3
                  className="df-title mb-1"
                  style={{ fontSize: "1.3rem" }}
                >
                  Criar novo Promo Code
                </h3>

                <p
                  className="mb-0"
                  style={{
                    color: "var(--df-text-muted)",
                    fontSize: "0.85rem",
                  }}
                >
                  Preencha as informações da sua promoção.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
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

            {/* Form */}
            <form onSubmit={handleCreatePromo}>
              <div className="row g-3">
                {/* Code */}
                <div className="col-12">
                  <label className="form-label text-white">
                    Código promocional
                  </label>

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

                {/* Discount */}
                <div className="col-md-6">
                  <label className="form-label text-white">
                    Desconto (%)
                  </label>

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

                {/* Max Uses */}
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

                {/* Game */}
                <div className="col-12">
                  <label className="form-label text-white">
                    Jogo
                  </label>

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

                {/* Stores */}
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
                      <div
                        style={{
                          color: "#ff7777",
                          fontSize: "0.85rem",
                        }}
                      >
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
                        Nenhuma loja disponível.
                      </div>
                    ) : (
                      <div className="row g-2">
                        {stores.map((store) => (
                          <div className="col-12 col-sm-6" key={store.id}>
                            <label
                              className="d-flex align-items-center gap-2"
                              style={{
                                cursor: "pointer",
                                padding: "0.65rem",
                                borderRadius: "8px",
                                background: formData.store_ids.includes(
                                  Number(store.id)
                                )
                                  ? "rgba(255,140,0,0.12)"
                                  : "rgba(255,255,255,0.035)",
                                border: formData.store_ids.includes(
                                  Number(store.id)
                                )
                                  ? "1px solid var(--df-orange)"
                                  : "1px solid rgba(255,255,255,0.07)",
                              }}
                            >
                              <input
                                type="checkbox"
                                className="form-check-input m-0"
                                value={store.id}
                                checked={formData.store_ids.includes(
                                  Number(store.id)
                                )}
                                onChange={handleStoreChange}
                              />

                              {store.logoUrl ? (
                                <img
                                  src={store.logoUrl}
                                  alt=""
                                  style={{
                                    width: "24px",
                                    height: "24px",
                                    objectFit: "contain",
                                  }}
                                />
                              ) : (
                                <i className="bi bi-shop text-white" />
                              )}

                              <span
                                style={{
                                  color: "white",
                                  fontSize: "0.85rem",
                                }}
                              >
                                {store.name}
                              </span>
                            </label>
                          </div>
                        ))}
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

                {/* Expiration */}
                <div className="col-12">
                  <label className="form-label text-white">
                    Data de expiração
                  </label>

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

                {/* Conditions */}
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

              {/* Modal Footer */}
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={closeModal}
                  disabled={loading}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-df-primary"
                  disabled={
                    loading ||
                    loadingStores ||
                    stores.length === 0
                  }
                >
                  {loading ? (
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
      )}
    </div>
  );
}
