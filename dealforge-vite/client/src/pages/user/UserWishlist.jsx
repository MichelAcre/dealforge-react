import { useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "../../context/WishlistContext";
import { useNotification } from "../../context/NotificationContext";
import GameDetailModal from "../../components/GameDetailModal/GameDetailModal";
import { api } from "../../services/api";
import { formatCurrency, formatDate } from "../../services/formatting";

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

const UserWishlist = () => {
  const { wishlist, loading, error, removeFromWishlist } = useWishlist();
  const { showWarning } = useNotification();
  const [selectedGame, setSelectedGame] = useState(null);
  const [openingGameId, setOpeningGameId] = useState(null);

  const openGame = async (game) => {
    if (!game?.id) return;
    setOpeningGameId(game.id);

    try {
      const fullGame = await api.getGameById(game.id);
      setSelectedGame(fullGame ?? game);
    } catch (loadError) {
      console.error("Erro ao carregar detalhes do jogo:", loadError);
      setSelectedGame(game);
      showWarning(
        "Não foi possível carregar ofertas e plataformas atualizadas deste jogo.",
      );
    } finally {
      setOpeningGameId(null);
    }
  };

  const runAction = async (action, fallbackMessage) => {
    try {
      await action();
    } catch (actionError) {
      console.error("Erro ao atualizar a lista de desejos:", actionError);
      showWarning(fallbackMessage);
    }
  };

  if (loading) {
    return (
      <div className="p-4" role="status">
        Carregando lista de desejos...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 alert alert-danger" role="alert">
        Não foi possível carregar a lista de desejos:{" "}
        {error.message || "erro desconhecido"}.
      </div>
    );
  }

  return (
    <div>
      <h1 className="df-title" style={{ fontSize: "1.6rem", marginBottom: 8 }}>
        Lista de Desejos
      </h1>
      <p style={{ color: "var(--df-text-muted)" }}>
        Jogos que você salvou para acompanhar o menor preço em BRL.
      </p>

      <div className="row g-3 mt-2">
        {wishlist.map((item) => {
          const price = getGameBrlPrice(item.game);
          const title =
            item.game?.name || item.game?.title || "Jogo indisponível";

          return (
            <div className="col-12" key={item.id}>
              <div
                className="d-flex justify-content-between align-items-stretch gap-3 flex-wrap"
                style={{ padding: "1rem", backgroundColor: "var(--df-surface)" }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                    minWidth: 0,
                  }}
                >
                  <img
                    src={
                      item.game?.coverImage ||
                      item.game?.cover_image_url ||
                      item.game?.cover_image ||
                      `https://placehold.co/400x160/333/666?text=${encodeURIComponent(title)}`
                    }
                    alt={`Capa de ${title}`}
                    style={{
                      width: "min(311px, 100%)",
                      height: "auto",
                      aspectRatio: "311 / 136",
                      objectFit: "cover",
                      borderRadius: "6px",
                      flexShrink: 0,
                    }}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = `https://placehold.co/400x160/333/666?text=${encodeURIComponent(title)}`;
                    }}
                  />

                  <div className="d-flex flex-column">
                    <div
                      style={{
                        fontFamily: "var(--df-font-display)",
                        fontWeight: 700,
                        color: "var(--df-text-primary)",
                        fontSize: "clamp(1.2rem, 2.4vw, 1.8rem)",
                      }}
                    >
                      {title}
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
                      {item.game?.developer || "Desenvolvedora não informada"}
                    </div>
                    <div
                      style={{
                        fontSize: "0.85rem",
                        marginBottom: 8,
                      }}
                    >
                      Data de lançamento:{" "}
                      <span style={{ color: "var(--df-text-muted)" }}>
                        {formatDate(
                          item.game?.release_date,
                          "Data não informada",
                        )}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--df-text-muted)",
                      }}
                    >
                      Adicionado em{" "}
                      {formatDate(item.created_at, "Data não informada")}
                    </div>
                  </div>
                </div>
                <div className="d-flex flex-column justify-content-between gap-3">
                  <button
                    type="button"
                    className="btn-df-ghost align-self-end"
                    onClick={() =>
                      runAction(
                        () => removeFromWishlist(item.game),
                        "Não foi possível remover o jogo da lista. Tente novamente.",
                      )
                    }
                  >
                    Remover <i className="bi bi-trash-fill" aria-hidden="true" />
                  </button>

                  <div className="wishlistPrice">
                    <div>
                      {price === null
                        ? "Sem oferta ativa em BRL"
                        : formatCurrency(price, "BRL")}
                    </div>
                    <button
                      type="button"
                      className="AddCartUserBtn"
                      disabled={openingGameId === item.game?.id}
                      onClick={() => openGame(item.game)}
                    >
                      {openingGameId === item.game?.id
                        ? "Carregando..."
                        : "+Carrinho"}{" "}
                      <i className="bi bi-cart-fill" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {wishlist.length === 0 && (
        <div
          className="text-center py-5"
          style={{ color: "var(--df-text-muted)" }}
        >
          <i
            className="bi bi-heart"
            aria-hidden="true"
            style={{ fontSize: "2.5rem", display: "block", marginBottom: 12 }}
          />
          <p>Nenhum jogo salvo ainda.</p>
          <Link to="/" className="btn-df-primary">
            Explorar jogos
          </Link>
        </div>
      )}

      {selectedGame && (
        <GameDetailModal
          game={selectedGame}
          onClose={() => setSelectedGame(null)}
        />
      )}
    </div>
  );
};

export default UserWishlist;
