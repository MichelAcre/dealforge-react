import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useNotification } from "../../context/NotificationContext";
import { formatCurrency } from "../../services/formatting";
import { getCartPlatformLabel } from "../../services/cartUtils";

const getGameBrlPrice = (game) => {
  const bestPrice = game?.bestPrice;

  if (bestPrice?.currency && bestPrice.currency !== "BRL") {
    return null;
  }

  const value = bestPrice?.value ?? game?.best_price;

  return value === null || value === undefined || !Number.isFinite(Number(value))
    ? null
    : Number(value);
};

const UserCart = () => {
  const {
    cart,
    loading,
    error,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    platformSupported,
  } = useCart();
  const { showWarning } = useNotification();

  const runAction = async (action, fallbackMessage) => {
    try {
      await action();
    } catch (actionError) {
      console.error("Erro ao atualizar o carrinho:", actionError);
      showWarning(fallbackMessage);
    }
  };

  const pricedItemCount = cart.filter(
    (item) => getGameBrlPrice(item.game) !== null,
  ).length;
  const unpricedItemCount = cart.length - pricedItemCount;
  const total = cart.reduce((sum, item) => {
    const price = getGameBrlPrice(item.game);
    return price === null ? sum : sum + price * item.quantity;
  }, 0);

  if (loading) {
    return (
      <div className="p-4" role="status">
        Carregando carrinho...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 alert alert-danger" role="alert">
        Não foi possível carregar o carrinho:{" "}
        {error.message || "erro desconhecido"}.
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <h1
            className="df-title"
            style={{ fontSize: "1.6rem", marginBottom: 8 }}
          >
            Carrinho
          </h1>
          <p style={{ color: "var(--df-text-muted)", margin: 0 }}>
            Jogos salvos no carrinho. O total usa o menor preço em BRL
            disponível para cada jogo.
          </p>
        </div>
        <div className="text-end">
          <div
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.8rem",
              textTransform: "uppercase",
              letterSpacing: "1px",
            }}
          >
            Total estimado
          </div>
          <h1
            style={{
              fontFamily: "var(--df-font-display)",
              fontWeight: 900,
              color: "var(--df-text-primary)",
              fontSize: "1.5rem",
              margin: 0,
            }}
          >
            {pricedItemCount > 0 ? formatCurrency(total, "BRL") : "Indisponível"}
          </h1>
        </div>
      </div>

      {platformSupported === false && (
        <div className="alert alert-warning mt-3" role="status">
          A plataforma escolhida ainda não é gravada no banco porque a migration
          <code className="mx-1">20261208120000_cart_platform.sql</code>
          não foi aplicada. Os itens continuam salvos no carrinho, mas a
          plataforma pode ser perdida ao recarregar a página.
        </div>
      )}

      {unpricedItemCount > 0 && (
        <p className="text-warning mt-3" role="status">
          {unpricedItemCount} item(ns) não possui(em) oferta ativa em BRL e não
          entra(m) no total.
        </p>
      )}

      <div className="row g-3 mt-2">
        {cart.map((item) => {
          const price = getGameBrlPrice(item.game);

          return (
            <div className="col-12" key={item.id}>
              <div
                className="d-flex justify-content-between align-items-center gap-3 flex-wrap"
                style={{ padding: "1rem", backgroundColor: "var(--df-surface)" }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <img
                    src={
                      item.game?.coverImage ||
                      item.game?.cover_image_url ||
                      item.game?.cover_image ||
                      `https://placehold.co/400x160/333/666?text=${encodeURIComponent(
                        item.game?.title || item.game?.name || "Jogo",
                      )}`
                    }
                    alt={item.game?.title || item.game?.name || "Capa do jogo"}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = `https://placehold.co/400x160/333/666?text=${encodeURIComponent(
                        item.game?.title || item.game?.name || "Jogo",
                      )}`;
                    }}
                    style={{
                      width: "120px",
                      height: "70px",
                      objectFit: "cover",
                      borderRadius: "6px",
                      flexShrink: 0,
                    }}
                  />

                  <div>
                    <div
                      style={{
                        fontFamily: "var(--df-font-display)",
                        fontWeight: 900,
                        color: "var(--df-text-primary)",
                      }}
                    >
                      {item.game?.name || item.game?.title || "Jogo indisponível"}
                    </div>
                    <div
                      style={{
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        color: "var(--df-orange)",
                        marginTop: 2,
                      }}
                    >
                      <i className="bi bi-controller me-1" />
                      {getCartPlatformLabel(item)}
                    </div>
                    <div className="genreDisplay">
                      {Array.isArray(item.game?.genre) &&
                        item.game?.genre.slice(0, 3).map((g) => (
                          <span key={g} className="genreDisplay">
                            {g}
                          </span>
                        ))}
                    </div>

                    <div
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--df-text-muted)",
                      }}
                    >
                      {item.game?.developer || "Desenvolvedora não informada"}
                    </div>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <div
                    style={{
                      fontFamily: "var(--df-font-display)",
                      fontWeight: 900,
                      color: "var(--df-text-primary)",
                      minWidth: 120,
                      textAlign: "right",
                    }}
                  >
                    {price === null
                      ? "Sem oferta em BRL"
                      : formatCurrency(price * item.quantity, "BRL")}
                  </div>
                  <button
                    type="button"
                    className="btn-df-ghost"
                    aria-label="Diminuir quantidade"
                    onClick={() =>
                      runAction(
                        () => decreaseQuantity({ item }),
                        "Não foi possível diminuir a quantidade. Tente novamente.",
                      )
                    }
                  >
                    -
                  </button>
                  <span
                    style={{
                      color: "var(--df-text-primary)",
                      minWidth: 24,
                      textAlign: "center",
                    }}
                  >
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="btn-df-ghost"
                    aria-label="Aumentar quantidade"
                    onClick={() =>
                      runAction(
                        () => increaseQuantity({ item }),
                        "Não foi possível aumentar a quantidade. Tente novamente.",
                      )
                    }
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="btn-df-ghost"
                    style={{ color: "var(--df-alert-danger-text)" }}
                    onClick={() =>
                      runAction(
                        () => removeFromCart({ item }),
                        "Não foi possível remover o item. Tente novamente.",
                      )
                    }
                  >
                    Remover
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {cart.length === 0 && (
        <div
          className="text-center py-5"
          style={{ color: "var(--df-text-muted)" }}
        >
          <i
            className="bi bi-cart"
            aria-hidden="true"
            style={{ fontSize: "2.5rem", display: "block", marginBottom: 12 }}
          />
          <p>Seu carrinho está vazio.</p>
          <Link to="/" className="btn-df-primary">
            Explorar jogos
          </Link>
        </div>
      )}
    </div>
  );
};

export default UserCart;
