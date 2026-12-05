import { useState, useEffect } from "react";
import { api } from "../../services/api";

export default function AdminGames() {
  const [games, setGames] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [activeRequirementTab, setActiveRequirementTab] = useState("windows");
  const [systemRequirements, setSystemRequirements] = useState({
    windows: {
      minimum: {
        os_version: "",
        processor: "",
        memory: "",
        graphics_card: "",
        storage: "",
        additional_information: "",
      },
      recommended: {
        os_version: "",
        processor: "",
        memory: "",
        graphics_card: "",
        storage: "",
        additional_information: "",
      },
    },
    macos: {
      minimum: {
        os_version: "",
        processor: "",
        memory: "",
        graphics_card: "",
        storage: "",
        additional_information: "",
      },
      recommended: {
        os_version: "",
        processor: "",
        memory: "",
        graphics_card: "",
        storage: "",
        additional_information: "",
      },
    },
    linux: {
      minimum: {
        os_version: "",
        processor: "",
        memory: "",
        graphics_card: "",
        storage: "",
        additional_information: "",
      },
      recommended: {
        os_version: "",
        processor: "",
        memory: "",
        graphics_card: "",
        storage: "",
        additional_information: "",
      },
    },
    steamos: {
      minimum: {
        os_version: "",
        processor: "",
        memory: "",
        graphics_card: "",
        storage: "",
        additional_information: "",
      },
      recommended: {
        os_version: "",
        processor: "",
        memory: "",
        graphics_card: "",
        storage: "",
        additional_information: "",
      },
    },
  });
  const updateRequirementField = (so, type, field, value) => {
    setSystemRequirements((prev) => ({
      ...prev, // 1. Copia o estado inteiro
      [so]: {
        ...prev[so], // 2. Copia o SO selecionado (ex: windows)
        [type]: {
          ...prev[so][type], // 3. Copia a subchave (ex: minimum)
          [field]: value, // 4. Atualiza só o campo alterado (ex: processor)
        },
      },
    }));
  };
  const filtered = games.filter(
    (g) =>
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      g.developer.toLowerCase().includes(search.toLowerCase()),
  );

  const handleCreateGame = async () => {
    try {
      await api.createGame(formData);
      await loadGames();

      alert("Jogo criado com sucesso!");

      setShowModal(false);

      setFormData({
        title: "",
        slug: "",
        description: "",
        developer: "",
        publisher: "",
        release_date: "",
        cover_image_url: "",
        banner_image_url: "",
        metacritic_score: "",
        age_rating: "",
        trailer_url: "",
      });
    } catch (error) {
      console.log(error.code);
      console.log(error.message);
      console.log(error.details);
      console.log(error.hint);

      alert(error.message);
    }
  };

  const loadGames = async () => {
    try {
      const result = await api.getGames();

      setGames(result.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadGames();
  }, []);

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    description: "",
    developer: "",
    publisher: "",
    release_date: "",
    cover_image_url: "",
    banner_image_url: "",
    metacritic_score: "",
    age_rating: "",
    trailer_url: "",
    best_price: "",
  });

  const generateSlug = (text) => {
    return text
      .toLowerCase()
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // remove acentos
      .replace(/[^\w\s-]/g, "") // remove símbolos
      .replace(/\s+/g, "-") // espaços -> hífen
      .replace(/-+/g, "-"); // remove hífens duplicados
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
            Jogos
          </h1>
          <p
            style={{
              color: "var(--df-text-muted)",
              fontSize: "0.85rem",
              margin: 0,
            }}
          >
            {games.length} jogos cadastrados
          </p>
        </div>
        <button
          className="btn-df-primary"
          style={{ fontSize: "0.85rem" }}
          onClick={() => setShowModal(true)}
        >
          <i className="bi bi-plus-lg" /> Adicionar Jogo
        </button>
      </div>

      <div className="mb-3">
        <div className="position-relative" style={{ maxWidth: 400 }}>
          <input
            className="df-form-control"
            placeholder="Buscar jogo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: "2.25rem" }}
          />
          <i
            className="bi bi-search position-absolute"
            style={{
              left: "0.75rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--df-text-muted)",
            }}
          />
        </div>
      </div>

      <div className="df-table">
        <table>
          <thead>
            <tr>
              <th>Jogo</th>
              <th className="d-none d-md-table-cell">Desenvolvedor</th>
              <th className="d-none d-sm-table-cell">Gênero</th>
              <th>Melhor Preço</th>
              <th className="d-none d-md-table-cell">Plataformas</th>
              <th className="d-none d-sm-table-cell">Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((g) => (
              <tr key={g.id}>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <img
                      src={g.coverImage}
                      alt={g.title}
                      style={{
                        width: 48,
                        height: 32,
                        objectFit: "cover",
                        borderRadius: 6,
                      }}
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                    <span style={{ fontWeight: 700, fontSize: "0.88rem" }}>
                      {g.title}
                    </span>
                  </div>
                </td>
                <td
                  className="d-none d-md-table-cell"
                  style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}
                >
                  {g.developer}
                </td>
                <td className="d-none d-sm-table-cell">
                  <div className="d-flex gap-1 flex-wrap">
                    {(g.genre || []).slice(0, 2).map((genre) => (
                      <span
                        key={genre}
                        className="platform-badge"
                        style={{ fontSize: "0.62rem" }}
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <div
                    style={{
                      fontFamily: "var(--df-font-display)",
                      fontWeight: 900,
                      color: "var(--df-orange)",
                      fontSize: "0.9rem",
                    }}
                  >
                    R$ {g.best_price}
                  </div>
                  {g.bestPrice?.discount > 0 && (
                    <div style={{ fontSize: "0.7rem", color: "#52d952" }}>
                      -{g.bestPrice.discount}%
                    </div>
                  )}
                </td>
                <td
                  className="d-none d-md-table-cell"
                  style={{ fontSize: "0.78rem", color: "var(--df-text-muted)" }}
                >
                  {Object.keys(g.platforms || {}).join(", ")}
                </td>
                <td className="d-none d-sm-table-cell">
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: g.isOnSale
                        ? "var(--df-orange)"
                        : "var(--df-text-muted)",
                      fontWeight: 700,
                    }}
                  >
                    {g.isOnSale ? "🔥 Em Promoção" : "Normal"}
                  </span>
                </td>
                <td>
                  <div className="d-flex gap-1">
                    <button
                      className="btn-df-ghost"
                      style={{ padding: "0.3rem 0.5rem" }}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className="btn-df-ghost"
                      style={{ padding: "0.3rem 0.5rem", color: "#ff4444" }}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Novo Jogo</h2>

            <div className="input-delado">
              <div className="mb-1">
                <p>Nome do jogo</p>

                <input
                  className="form-control"
                  value={formData.title}
                  onChange={(e) => {
                    const title = e.target.value;

                    setFormData({
                      ...formData,
                      title,
                      slug: generateSlug(title),
                    });
                  }}
                />
              </div>

              <div className="mb-1">
                <p>Slug</p>

                <input
                  className="form-control"
                  value={formData.slug}
                  readOnly /* só dá para ler e não dá pra editar */
                />
              </div>
            </div>

            <div className="input-delado">
              <div className="mb-1">
                <p>Desenvolvedora</p>

                <input
                  className="form-control"
                  value={formData.developer}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      developer: e.target.value,
                    })
                  }
                />
              </div>

              <div className="mb-1">
                <p>Publisher</p>

                <input
                  className="form-control"
                  value={formData.publisher}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      publisher: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="input-delado">
              <div className="mb-1">
                <p>Data de lançamento</p>

                <input
                  type="date"
                  className="form-control"
                  value={formData.release_date}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      release_date: e.target.value,
                    })
                  }
                />
              </div>

              <div className="mb-1">
                <p>Metacritic Score</p>

                <input
                  type="number"
                  className="form-control"
                  value={formData.metacritic_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      metacritic_score: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="input-delado">
              <div className="mb-1">
                <p>Classificação Indicativa</p>

                <select
                  className="form-control"
                  value={formData.age_rating}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      age_rating: e.target.value,
                    })
                  }
                >
                  <option value="">Selecione</option>

                  <option value="E">E (Everyone)</option>

                  <option value="E10+">E10+ (Everyone 10+)</option>

                  <option value="T">T (Teen)</option>

                  <option value="M">M (Mature 17+)</option>

                  <option value="AO">AO (Adults Only)</option>
                </select>
              </div>

              <div className="mb-1">
                <p>Trailer (YouTube)</p>

                <input
                  className="form-control"
                  value={formData.trailer_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      trailer_url: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="input-delado">
              <div className="mb-1">
                <p>URL da capa do jogo</p>

                <input
                  className="form-control"
                  value={formData.cover_image_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cover_image_url: e.target.value,
                    })
                  }
                />
              </div>

              <div className="mb-1">
                <p>Melhor Preço</p>

                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={formData.best_price}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      best_price: e.target.value,
                    })
                  }
                />
              </div>

              <div className="mb-1">
                <p>URL do banner</p>

                <input
                  className="form-control"
                  value={formData.banner_image_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      banner_image_url: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="mb-1">
              <p>Descrição</p>

              <textarea
                className="form-control"
                rows="5"
                value={formData.description}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    description: e.target.value,
                  })
                }
              />
            </div>
            <div className="mb-3">
              <p style={{ fontWeight: 700, marginBottom: "0.5rem" }}>
                Requisitos de Sistema
              </p>
              <div className="d-flex gap-2 mb-3">
                <button
                  type="button"
                  className={`btn btn-sm ${activeRequirementTab === "windows" ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={() => setActiveRequirementTab("windows")}
                >
                  Windows
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${activeRequirementTab === "macos" ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={() => setActiveRequirementTab("macos")}
                >
                  macOS
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${activeRequirementTab === "linux" ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={() => setActiveRequirementTab("linux")}
                >
                  Linux
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${activeRequirementTab === "steamos" ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={() => setActiveRequirementTab("steamos")}
                >
                  SteamOS
                </button>
              </div>
            </div>
            <div className="d-flex gap-2 justify-content-end">
              <button
                className="btn btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancelar
              </button>

              <button className="btn btn-primary" onClick={handleCreateGame}>
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
