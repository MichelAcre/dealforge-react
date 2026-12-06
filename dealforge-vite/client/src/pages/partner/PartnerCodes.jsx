import { useState } from "react";
import CreatePromoModal from "./CreatePromoModal";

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

const formatDate = (date) => {
  if (!date) return "Não informado";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "Não informado"
    : parsedDate.toLocaleDateString("pt-BR");
};

export default function PartnerCodes({
  codes = [],
  games = [],
  stores = [],
  loadingStores = false,
  storeError = "",
  onReloadCodes,
}) {
  const [showForm, setShowForm] = useState(false);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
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
            Crie e gerencie os códigos promocionais exibidos para os usuários
          </p>
        </div>

        <button
          type="button"
          className="btn-df-primary"
          onClick={() => setShowForm(true)}
        >
          <i className="bi bi-plus-lg me-1" />
          Criar Promo Code
        </button>
      </div>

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
                    {code.game?.title ||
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
                    <p className="mb-0 mt-1">{code.usageConditions}</p>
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

      <CreatePromoModal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onCreated={onReloadCodes}
        games={games}
        stores={stores}
        loadingStores={loadingStores}
        storeError={storeError}
      />
    </div>
  );
}