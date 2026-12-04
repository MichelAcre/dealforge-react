import { useState } from "react";
import PlatformDropdown from "../../components/PlatformDropdown";
import { useCart } from "../../context/CartContext";
import { useBadges } from "../../context/BadgesContext";

const UserCart = () => {
  const {
    cart,
    loading,
    error,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
  } = useCart();
  const { unlockBadge } = useBadges();

  const handleCompletePurchase = async () => {
    try {
      await unlockBadge("Volte sempre!");
    } catch (error) {
      console.error("Erro ao concluir compra:", error);
    }
  };

  const total = cart.reduce((sum, item) => {
    const price = item.game?.best_price ?? item.game?.bestPrice?.value;

    return sum + price * item.quantity;
  }, 0);
  const [selectedPlatform, setSelectedPlatform] = useState("Steam");
  const [platformsByGame, setPlatformsByGame] = useState({});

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
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <h1
            className="df-title"
            style={{ fontSize: "1.6rem", marginBottom: 8 }}
          >
            Carrinho
          </h1>
          <p style={{ color: "var(--df-text-muted)" }}>
            Itens reais da tabela cart
          </p>
        </div>
        <h1>Total: R${total.toFixed(2)}</h1>
      </div>
      <PlatformDropdown
        selectedPlatform={selectedPlatform}
        onChange={setSelectedPlatform}
      />
      <button onClick={handleCompletePurchase}>Concluir compra</button>

      <div className="row g-3 mt-2">
        {cart.map((item) => (
          <div className="col-12" key={item.id}>
            <div
              className="df-promo-card d-flex justify-content-between align-items-center gap-3"
              style={{ padding: "1rem" }}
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
                      item.game?.title,
                    )}`
                  }
                  alt={item.game?.title}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = `https://placehold.co/400x160/333/666?text=${encodeURIComponent(
                      item.game?.title,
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
                      color: "white",
                    }}
                  >
                    {item.game?.name || item.game?.title}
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
                    {item.game?.developer}
                  </div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                <PlatformDropdown
                  selectedPlatform={
                    platformsByGame[item.id] || selectedPlatform
                  }
                  onChange={(platform) => {
                    setPlatformsByGame((current) => ({
                      ...current,
                      [item.id]: platform,
                    }));
                  }}
                />
                <div
                  style={{
                    fontFamily: "var(--df-font-display)",
                    fontWeight: 900,
                    color: "white",
                  }}
                >
                  R${" "}
                  {(
                    (item.game?.best_price ?? item.game?.bestPrice?.value) *
                    item.quantity
                  )?.toFixed(2)}
                </div>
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
