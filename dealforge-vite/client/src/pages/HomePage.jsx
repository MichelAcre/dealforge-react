<<<<<<< HEAD

=======
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38
import { useState, useEffect, useRef } from "react";
import { api } from "../services/api";
import GameCard from "../components/GameCard/GameCard";
import GameDetailModal from "../components/GameDetailModal/GameDetailModal";
import PromoCard from "../components/PromoCard/PromoCard";
import Footer from "../components/Footer/Footer";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import Chat from "../components/Chat/Chat";
<<<<<<< HEAD
=======
import { useNotification } from "../context/NotificationContext";
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38

const PLATFORMS = [
  "Todos",
  "steam",
  "xbox",
  "playstation",
  "nintendo",
  "gog",
];

<<<<<<< HEAD
export default function HomePage({ search, setSearch }) {
  const { user, profile } = useAuth();
=======
export default function HomePage() {
  const { user, profile } = useAuth();
  const { showNotification } = useNotification();
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38

  const [allGames, setAllGames] = useState([]);
  const [games, setGames] = useState([]);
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
<<<<<<< HEAD
=======

>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38

  // Carregar jogos, destaques e códigos promocionais
  useEffect(() => {
<<<<<<< HEAD
  const load = async () => {
    // Carregar jogos
    try {
      const gamesRes = await api.getGames();

      const lista = Array.isArray(gamesRes)
        ? gamesRes
        : Array.isArray(gamesRes?.data)
          ? gamesRes.data
          : [];

      console.log("JOGOS CARREGADOS NA HOMEPAGE:", lista);

      setAllGames(lista);
      setGames(lista);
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
      const featuredRes = await api.getFeaturedGames();

      const destaques = Array.isArray(featuredRes)
        ? featuredRes
        : Array.isArray(featuredRes?.data)
          ? featuredRes.data
          : [];

      setFeatured(destaques);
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

      setPromos(codigos.filter((promo) => promo.isActive));
    } catch (err) {
      console.error("Erro ao carregar promos:", err);
    }
  };

  load();
}, []);
=======
    const load = async () => {
      try {
        const gamesRes = await api.getGames();
        const lista = Array.isArray(gamesRes)
          ? gamesRes
          : Array.isArray(gamesRes?.data)
            ? gamesRes.data
            : [];

        console.log("JOGOS CARREGADOS NA HOMEPAGE:", lista);
        setAllGames(lista);
        setGames(lista);
      } catch (err) {
        console.error("Erro ao carregar jogos:", err);
      } finally {
        setLoading(false);
      }

      try {
        const featuredRes = await api.getFeaturedGames();
        const destaques = Array.isArray(featuredRes)
          ? featuredRes
          : Array.isArray(featuredRes?.data)
            ? featuredRes.data
            : [];
        setFeatured(destaques);
      } catch (err) {
        console.error("Erro ao carregar destaques:", err);
      }

      try {
        const promoRes = await api.getPromoCodes();
        const codigos = Array.isArray(promoRes)
          ? promoRes
          : Array.isArray(promoRes?.data)
            ? promoRes.data
            : [];
        setPromos(codigos.filter((promo) => promo.isActive));
      } catch (err) {
        console.error("Erro ao carregar promos:", err);
      }
    };

    load();
  }, []);

  useEffect(() => {
    const termo = search.trim().toLowerCase();

    const filtrados = allGames.filter((game) => {
      const nomeJogo = (game.title || game.name || "").toLowerCase();
      const bateBusca = !termo || nomeJogo.includes(termo);

      const batePlataforma =
        platform === "Todos" ||
        game.platform?.toLowerCase() === platform.toLowerCase() ||
        Boolean(game.platforms?.[platform.toLowerCase()]) ||
        game.platforms?.some?.(
          (p) => (p?.name || p)?.toLowerCase?.() === platform.toLowerCase(),
        );

      const bateGenero =
        genre === "Todos" ||
        (Array.isArray(game.genre)
          ? game.genre.some((g) => g.toLowerCase() === genre.toLowerCase())
          : game.genre?.toLowerCase() === genre.toLowerCase()) ||
        game.genres?.some?.(
          (g) => (g?.name || g)?.toLowerCase?.() === genre.toLowerCase(),
        );

      return bateBusca && batePlataforma && bateGenero;
    });

    setGames(filtrados);
  }, [search, platform, genre, allGames]);
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38

  // Aplicar filtros de busca, plataforma e gênero
  useEffect(() => {
    const termo = (search || "").trim().toLowerCase();

    const filtrados = allGames.filter((game) => {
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

    setGames(filtrados);
  }, [search, platform, selectedGenres, allGames]);

  // Configuração do Socket.IO
  const socketRef = useRef(null);
  const [roomId, setRoomId] = useState(null);

  useEffect(() => {
    socketRef.current = io("http://192.168.1.171:3001/");

    if (user) {
      const username =
<<<<<<< HEAD
        [profile?.first_name, profile?.last_name]
          .filter(Boolean)
          .join(" ") ||
        user.email ||
        "Anônimo";

=======
        [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
        user.email ||
        "Anônimo";
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38
      socketRef.current.emit("set_username", username);
    }

    socketRef.current.on("connect", () => {
      const id = `private-${socketRef.current.id}`;
      setRoomId(id);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.off("connect");
        socketRef.current.disconnect();
      }
    };
  }, [user, profile]);

  // Copiar código promocional
  const copyCode = (code) => {
    navigator.clipboard.writeText(code).catch(() => {});

    setCopiedCode(code);

    setTimeout(() => setCopiedCode(""), 2000);
  };

  const activePromos = promos.slice(0, 3);

  return (
    <div>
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

              <button
                type="button"
                onClick={() => {}}
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <i
                  className="bi bi-search"
                  style={{
                    color: "var(--df-orange)",
                    fontSize: "1.1rem",
                  }}
                />
              </button>
            </div>
<<<<<<< HEAD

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
=======
            <button type="button" className="df-search-btn" onClick={() => {}}>
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38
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
        {/* Promo Codes */}
        {activePromos.length > 0 && (
          <div className="mb-4">
            <div className="df-section-title">
              🏷️ Códigos <span>Exclusivos</span>
            </div>

            <div className="row g-3">
              {socketRef.current && (
                <div className="col-12">
                  <Chat socket={socketRef.current} roomId={roomId} />
                </div>
              )}

              {activePromos.map((promo) => (
                <div className="col-md-4" key={promo.id}>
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
<<<<<<< HEAD
                  p === "Todos"
                    ? p
                    : p.charAt(0).toUpperCase() + p.slice(1);
=======
                  p === "Todos" ? p : p.charAt(0).toUpperCase() + p.slice(1);
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38

                return (
                  <button
                    key={p}
                    type="button"
<<<<<<< HEAD
                    className={`df-pill ${
                      platform === p ? "active" : ""
                    }`}
=======
                    className={`df-pill ${platform === p ? "active" : ""}`}
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38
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
<<<<<<< HEAD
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
=======
              {GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`df-pill ${genre === g ? "active" : ""}`}
                  onClick={() => setGenre(g)}
                >
                  {g}
                </button>
              ))}
>>>>>>> 3d25a4a10650c0dbd089d12b2eb97304a350af38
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
        <div className="mb-4">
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