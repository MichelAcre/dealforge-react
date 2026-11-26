import { useCart } from "../../context/CartContext";

const UserCart = () => {
  const {
    cart,
    loading,
    error,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
  } = useCart();

  if (loading) {
    return <div className="p-4">Carregando carrinho...</div>;
  }

  if (error) {
    return (
      <div className="p-4">Erro ao carregar carrinho: {error.message}</div>
    );
  }

  return (
    <div>
      <h1 className="df-title" style={{ fontSize: "1.6rem", marginBottom: 8 }}>
        Carrinho
      </h1>
      <p style={{ color: "var(--df-text-muted)" }}>
        Itens reais da tabela cart
      </p>

      <div className="row g-3 mt-2">
        {cart.map((item) => (
          <div className="col-12" key={item.id}>
            <div
              className="df-promo-card d-flex justify-content-between align-items-center gap-3"
              style={{ padding: "1rem" }}
            >
              <div>
                <div
                  style={{
                    fontFamily: "var(--df-font-display)",
                    fontWeight: 900,
                    color: "white",
                  }}
                >
                  {item.game?.name || item.game?.title}
                </div>
                <div
                  style={{ fontSize: "0.85rem", color: "var(--df-text-muted)" }}
                >
                  {item.game?.developer}
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <button
                  className="btn-df-ghost"
                  onClick={() => decreaseQuantity({ game: item.game })}
                >
                  -
                </button>
                <span
                  style={{ color: "white", minWidth: 24, textAlign: "center" }}
                >
                  {item.quantity}
                </span>
                <button
                  className="btn-df-ghost"
                  onClick={() => increaseQuantity({ game: item.game })}
                >
                  +
                </button>
                <button
                  className="btn-df-ghost"
                  style={{ color: "#ff4444" }}
                  onClick={() => removeFromCart({ game: item.game })}
                >
                  Remover
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {cart.length === 0 && (
        <div
          className="text-center py-4"
          style={{ color: "var(--df-text-muted)" }}
        >
          Carrinho vazio.
        </div>
      )}
    </div>
  );
};

export default UserCart;
