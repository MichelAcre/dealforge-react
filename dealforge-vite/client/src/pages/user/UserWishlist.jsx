import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "../../context/CartContext";


const UserWishlist = () => {
  const { wishlist, loading, error, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  if (loading) {
    return <div className="p-4">Carregando lista de desejos...</div>;
  }

  if (error) {
    return (
      <div className="p-4">
        Erro ao carregar lista de desejos: {error.message}
      </div>
    );
  }

  return (
    <div>
      <h1 className="df-title" style={{ fontSize: "1.6rem", marginBottom: 8 }}>
        Lista de Desejos
      </h1>
      <p style={{ color: "var(--df-text-muted)" }}>
        Itens reais da tabela wishlist
      </p>

      <div className="row g-3 mt-2">
        {wishlist.map((item) => (
          <div className="col-12" key={item.id}>
            <div
              className="d-flex justify-content-between align-items-stretch gap-3"
              style={{ padding: "1rem", backgroundColor: "#4A1A26" }}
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
                    `https://placehold.co/400x160/333/666?text=${encodeURIComponent(item.game?.title)}`
                  }
                  alt={item.game?.title}
                  style={{
                    width: "311px",
                    height: "136px",
                    objectFit: "cover",
                    flexShrink: 0,
                  }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = `https://placehold.co/400x160/333/666?text=${encodeURIComponent(item.game?.title)}`;
                  }}
                />

                <div className="d-flex flex-column">
                  <div
                    style={{
                      fontFamily: "var(--df-font-display)",
                      fontWeight: 700,
                      color: "white",
                      fontSize: 30,
                    }}
                  >
                    {item.game?.name || item.game?.title}
                  </div>
                  <div className="genreDisplay">
                    {item.game?.game_genres?.slice(0, 3).map((g) => (
                      <span key={g.genre_id} className="genreDisplays">
                        {g.genres?.name}
                      </span>
                    ))}
                  </div>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--df-text-muted)",
                      marginBottom: 12,
                    }}
                  >
                    {item.game?.developer}
                  </div>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      marginBottom: 8,
                    }}
                  >
                    Data de lançamento:{" "}
                    <span style={{ color: "var(--df-text-muted)" }}>
                      {item.game?.release_date
                        ? new Date(item.game.release_date).toLocaleDateString(
                            "pt-BR")
                        : "Data não informada"}
                    </span>
                  </div>
                                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--df-text-muted)"
                    }}
                  >
                    Adicionado em{" "}
                      {item.created_at
                        ? new Date(item.created_at).toLocaleDateString(
                            "pt-BR")
                        : "Data não informada"}
                  </div>
                </div>
              </div>
              <div className="d-flex flex-column justify-content-between">
                <button
                  className="btn-df-ghost align-self-end"
                  onClick={() => removeFromWishlist(item.game)}
                >
                  Remover <i className="bi bi-trash-fill"></i>
                </button>

                <div className="wishlistPrice">
                  <div>
                    R$ {(item.game?.bestPrice?.value ?? item.game.best_price).toFixed(2)}
                  </div>
                <button
                    className="AddCartUserBtn"
                    onClick={() => {
                      addToCart({ game: item.game });
                    }}
                    >
                    +Carrinho <i className="bi bi-cart-fill"></i>
                  </button>
                 </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {wishlist.length === 0 && (
        <div
          className="text-center py-4"
          style={{ color: "var(--df-text-muted)" }}
        >
          Nenhum jogo salvo.
        </div>
      )}
    </div>
  );
};

export default UserWishlist;
