import { useState, useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../services/api";
import GameCard from "../components/GameCard/GameCard";
import GameDetailModal from "../components/GameDetailModal/GameDetailModal";
import PromoCard from "../components/PromoCard/PromoCard";
import Footer from "../components/Footer/Footer";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import Chat from "../components/Chat/Chat";
import { createSupportSocket, supportRoomFor } from "../services/supportSocket";

const PLATFORMS = [
  "Todos",
  "steam",
  "xbox",
  "playstation",
  "nintendo",
  "gog",
];

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const { showWarning } = useNotification();
  const location = useLocation();

  const [allGames, setAllGames] = useState([]);
  const [search, setSearch] = useState("");
  const [featured, setFeatured] = useState([]);
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Gêneros carregados diretamente do Supabase
  const [genres, setGenres] = useState(["Todos"]);

  const [platform, setPlatform] = useState("Todos");
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [draftGenres, setDraftGenres] = useState([]);
  const [showGenreFilter, setShowGenreFilter] = useState(false);

  const [selectedGame, setSelectedGame] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");

  // Links do rodapé usam hash (#jogos) e precisam rolar até a seção.
  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.hash]);

  // Carregar jogos, destaques e códigos promocionais
  useEffect(() => {
    const load = async () => {
      // Carregar jogos
      try {
        const gamesRes = await api.getGames();

        const lista = Array.isArray(gamesRes)
          ? gamesRes
          : Array.isArray(gamesRes?.data)
            ? gamesRes.data
            : [];

        setAllGames(lista);
      } catch (err) {
        console.error("Erro ao carregar jogos:", err);
      } finally {
        setLoading(false);
      }

      // Carregar gêneros
      try {
        const genresRes = await api.getGenres();

        setGenres([
          "Todos",
          ...genresRes.map((genre) => genre.name),
        ]);
      } catch (err) {
        console.error("Erro ao carregar gêneros:", err);
      }

      // Carregar destaques
      try {
        if (typeof api.getFeaturedGames === "function") {
          const featuredRes = await api.getFeaturedGames();

          const destaques = Array.isArray(featuredRes)
            ? featuredRes
            : Array.isArray(featuredRes?.data)
              ? featuredRes.data
              : [];

          setFeatured(destaques);
        }
      } catch (err) {
        console.error("Erro ao carregar destaques:", err);
      }

      // Carregar promoções
      try {
        const promoRes = await api.getPromoCodes();

        const codigos = Array.isArray(promoRes)
          ? promoRes
          : Array.isArray(promoRes?.data)
            ? promoRes.data
            : [];

        const now = Date.now();
        const ativas = codigos.filter((promo) => {
          // Status ausente significa desconhecido, não ativo.
          if (promo.isActive !== true) return false;

          const expiryDate = promo.expiresAt || promo.expiry;
          if (!expiryDate) return true;

          const parsedExpiry = new Date(expiryDate).getTime();
          return Number.isFinite(parsedExpiry) && parsedExpiry >= now;
        });

        setPromos(ativas);
      } catch (err) {
        console.error("Erro ao carregar promos:", err);
      }
    };

    load();
  }, []);

  const games = useMemo(() => {
    const termo = (search || "").trim().toLowerCase();

    return allGames.filter((game) => {
      const nomeJogo = (game.title || game.name || "").toLowerCase();

      const bateBusca =
        !termo || nomeJogo.includes(termo);

      const batePlataforma =
        platform === "Todos" ||
        game.platform?.toLowerCase() === platform.toLowerCase() ||
        Boolean(game.platforms?.[platform.toLowerCase()]) ||
        game.platforms?.some?.(
          (p) =>
            (p?.name || p)?.toLowerCase?.() ===
            platform.toLowerCase()
        );

      const generosDoJogo = [
        ...(Array.isArray(game.genre)
          ? game.genre
          : game.genre
            ? [game.genre]
            : []),

        ...(Array.isArray(game.genres)
          ? game.genres
          : game.genres
            ? [game.genres]
            : []),
      ].map((g) =>
        (g?.name || g || "").toString().toLowerCase()
      );

      const bateGenero =
        selectedGenres.length === 0 ||
        selectedGenres.some((g) =>
          generosDoJogo.includes(g.toLowerCase())
        );

      return bateBusca && batePlataforma && bateGenero;
    });
  }, [search, platform, selectedGenres, allGames]);

  const [supportSocket, setSupportSocket] = useState(null);

  useEffect(() => {
    if (authLoading || !user) return;

    const socket = createSupportSocket();

    const handleConnect = () => setSupportSocket(socket);
    const handleDisconnect = () => setSupportSocket(null);

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.disconnect();
    };
  }, [user, authLoading]);

  // Copiar código promocional
  const copyCode = async (code) => {
    if (!navigator.clipboard?.writeText) {
      showWarning(
        "Não foi possível copiar automaticamente. Selecione o código e copie manualmente.",
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(""), 2000);
    } catch (clipboardError) {
      console.error("Erro ao copiar código promocional:", clipboardError);
      showWarning(
        "Não foi possível copiar automaticamente. Selecione o código e copie manualmente.",
      );
    }
  };

  const activePromos = promos.slice(0, 6);

  return (
    <div id="inicio">
      {/* Hero */}
      <div className="df-hero">
        <div className="position-relative" style={{ zIndex: 1 }}>
          <div
            style={{
              marginBottom: "0.25rem",
              fontSize: "0.8rem",
              fontFamily: "var(--df-font-display)",
              fontWeight: 700,
              color: "rgba(255,255,255,0.7)",
              textTransform: "uppercase",
              letterSpacing: "1px",
            }}
          >
            🔥 Melhores Ofertas do Dia
          </div>

          <h1
            style={{
              fontFamily: "var(--df-font-display)",
              fontWeight: 900,
              fontSize: "clamp(1.5rem, 4vw, 2.2rem)",
              color: "white",
              marginBottom: "0.5rem",
              lineHeight: 1.1,
            }}
          >
            Compare preços.
            <br />
            Economize mais.
          </h1>

          <p
            style={{
              color: "rgba(255,255,255,0.8)",
              fontSize: "0.9rem",
              maxWidth: 480,
              marginBottom: "1.25rem",
            }}
          >
            Encontre o menor preço para seus jogos favoritos entre todas as
            plataformas digitais.
          </p>

          {/* Search */}
          <div className="d-flex gap-2" style={{ maxWidth: 500 }}>
            <div className="position-relative flex-grow-1">
              <input
                className="df-search"
                placeholder="Seu próximo jogo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                  }
                }}
                style={{ paddingRight: "3rem" }}
              />

              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  pointerEvents: "none",
                }}
              >
                <i
                  className="bi bi-search"
                  style={{
                    color: "var(--df-orange)",
                    fontSize: "1.1rem",
                  }}
                />
              </span>
            </div>

            {/* Botão do filtro avançado */}
            <button
              type="button"
              className="df-search-btn"
              onClick={() => {
                setDraftGenres(selectedGenres);
                setShowGenreFilter(true);
              }}
              title="Filtrar por gênero"
              style={{ position: "relative" }}
            >
              <i className="bi bi-sliders" />

              {selectedGenres.length > 0 && (
                <span className="df-filter-count">
                  {selectedGenres.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div style={{ padding: "1.5rem" }}>
        {supportSocket && user && (
          <div className="col-12">
            <Chat
              socket={supportSocket}
              roomId={supportRoomFor(user.id)}
              currentUserId={user.id}
            />
          </div>
        )}

        {/* Promo Codes */}
        {activePromos.length > 0 && (
          <div className="mb-4">
            <div className="df-section-title">
              🏷️ Códigos <span>Exclusivos</span>
            </div>

            <div className="row g-3">
              {activePromos.map((promo) => (
                <div className="col-12 col-md-4" key={promo.id || promo.code}>
                  <PromoCard
                    promo={promo}
                    copiedCode={copiedCode === promo.code}
                    onCopy={copyCode}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="mb-3 d-flex flex-wrap gap-3 align-items-center">
          {/* Filtro de plataforma */}
          <div>
            <div
              style={{
                fontSize: "0.7rem",
                color: "var(--df-text-muted)",
                fontWeight: 700,
                marginBottom: 6,
              }}
            >
              PLATAFORMA
            </div>

            <div className="df-filter-pill">
              {PLATFORMS.map((p) => {
                const label =
                  p === "Todos"
                    ? p
                    : p.charAt(0).toUpperCase() + p.slice(1);

                return (
                  <button
                    key={p}
                    type="button"
                    className={`df-pill ${
                      platform === p ? "active" : ""
                    }`}
                    onClick={() => setPlatform(p)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filtro rápido de gênero */}
          <div>
            <div
              style={{
                fontSize: "0.7rem",
                color: "var(--df-text-muted)",
                fontWeight: 700,
                marginBottom: 6,
              }}
            >
              GÊNERO
            </div>

            <div className="df-filter-pill">
              {genres.map((g) => {
                const isActive =
                  g === "Todos"
                    ? selectedGenres.length === 0
                    : selectedGenres.includes(g);

                return (
                  <button
                    key={g}
                    type="button"
                    className={`df-pill ${isActive ? "active" : ""}`}
                    onClick={() => {
                      setSelectedGenres(
                        g === "Todos" ? [] : [g]
                      );
                    }}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Featured */}
        {featured.length > 0 &&
          search === "" &&
          platform === "Todos" &&
          selectedGenres.length === 0 && (
            <div className="mb-4">
              <div className="df-section-title">
                ⭐ Em <span>Destaque</span>
              </div>

              <div className="row g-3">
                {featured.map((game) => (
                  <div className="col-sm-6 col-lg-4 col-xl-3" key={game.id}>
                    <GameCard
                      game={game}
                      onClick={setSelectedGame}
                      startFlipped={true}
                      flipEnabled={true}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

        {/* All Games */}
        <div className="mb-4" id="jogos" style={{ scrollMarginTop: "88px" }}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="df-section-title">
              🎮 <span>Todos</span> os Jogos
            </div>

            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--df-text-muted)",
              }}
            >
              {games.length} jogos encontrados
            </span>
          </div>

          {loading ? (
            <div className="row g-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div className="col-sm-6 col-lg-4 col-xl-3" key={i}>
                  <div
                    style={{
                      borderRadius: "var(--df-radius)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      className="df-skeleton"
                      style={{ height: 160 }}
                    />

                    <div
                      style={{
                        background: "var(--df-bg-card)",
                        padding: "1rem",
                      }}
                    >
                      <div
                        className="df-skeleton"
                        style={{
                          height: 16,
                          marginBottom: 8,
                          width: "70%",
                        }}
                      />

                      <div
                        className="df-skeleton"
                        style={{ height: 12, width: "40%" }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : games.length === 0 ? (
            <div
              className="text-center py-5"
              style={{ color: "var(--df-text-muted)" }}
            >
              <i
                className="bi bi-search"
                style={{
                  fontSize: "3rem",
                  display: "block",
                  marginBottom: "1rem",
                }}
              />

              <div
                style={{
                  fontFamily: "var(--df-font-display)",
                  fontWeight: 700,
                  fontSize: "1.1rem",
                  marginBottom: "0.5rem",
                }}
              >
                Nenhum jogo encontrado
              </div>

              <div style={{ fontSize: "0.85rem" }}>
                Tente ajustar os filtros ou pesquisar por outro termo.
              </div>
            </div>
          ) : (
            <div className="row g-3">
              {games.map((game) => (
                <div className="col-sm-6 col-lg-4 col-xl-3" key={game.id}>
                  <GameCard
                    game={game}
                    onClick={setSelectedGame}
                    startFlipped={false}
                    flipEnabled={false}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal de filtro avançado */}
      {showGenreFilter && (
        <div
          className="df-filter-overlay"
          onClick={() => setShowGenreFilter(false)}
        >
          <div
            className="df-filter-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="df-filter-header">
              <div>
                <h5>Filtrar jogos</h5>
                <span>Escolha os gêneros desejados</span>
              </div>

              <button
                type="button"
                className="df-filter-close"
                onClick={() => setShowGenreFilter(false)}
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>

            <div className="df-filter-content">
              <div className="df-filter-label">
                GÊNEROS
              </div>

              <div className="df-genre-options">
                {genres.filter((g) => g !== "Todos").map((g) => (
                  <label
                    key={g}
                    className={`df-genre-option ${
                      draftGenres.includes(g) ? "selected" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={draftGenres.includes(g)}
                      onChange={() => {
                        setDraftGenres((current) =>
                          current.includes(g)
                            ? current.filter((item) => item !== g)
                            : [...current, g]
                        );
                      }}
                    />

                    <span className="df-custom-checkbox">
                      <i className="bi bi-check-lg" />
                    </span>

                    {g}
                  </label>
                ))}
              </div>

              <div className="df-filter-selected">
                {draftGenres.length === 0
                  ? "Nenhum gênero selecionado"
                  : `${draftGenres.length} gênero(s) selecionado(s)`}
              </div>
            </div>

            <div className="df-filter-actions">
              <button
                type="button"
                className="df-filter-clear"
                onClick={() => setDraftGenres([])}
              >
                Limpar
              </button>

              <button
                type="button"
                className="df-filter-apply"
                onClick={() => {
                  setSelectedGenres(draftGenres);
                  setShowGenreFilter(false);
                }}
              >
                Aplicar filtros
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de detalhes do jogo */}
      {selectedGame && (
        <GameDetailModal
          game={selectedGame}
          onClose={() => setSelectedGame(null)}
        />
      )}

      <Footer />
    </div>
  );
}