import { useWishlist } from "../../context/WishlistContext";

const UserWishlist = () => {
  const { wishlist, loading, error, removeFromWishlist } = useWishlist();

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
              className="df-promo-card d-flex justify-content-between align-items-center gap-3"
              style={{ padding: "1rem" }}
            >
              <img
                src={
                  item.game?.coverImage ||
                  item.game?.cover_image_url ||
                  item.game?.cover_image ||
                  `https://placehold.co/400x160/333/666?text=${encodeURIComponent(item.game?.title)}`
                }
                alt={item.game?.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = `https://placehold.co/400x160/333/666?text=${encodeURIComponent(item.game?.title)}`;
                }}
              />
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
                style={{
                  fontSize: "0.85rem",
                  color: "var(--df-text-muted)",
                  marginBottom: 12,
                }}
              >
                {item.game?.developer}
              </div>
              <button
                className="btn-df-ghost"
                onClick={() => removeFromWishlist(item.game)}
              >
                Remover
              </button>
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
