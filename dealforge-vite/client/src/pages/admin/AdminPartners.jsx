import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../services/api";

const emptyForm = () => ({
  id: null,
  name: "",
  slug: "",
  logo_url: "",
  website_url: "",
});

const suggestedSlug = (value) =>
  String(value ?? "")
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "");

const isHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const formatDate = (value) => {
  if (!value) return "Não informada";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Não informada" : date.toLocaleString("pt-BR");
};

function StoreLogo({ store, size = 56 }) {
  const [failed, setFailed] = useState(false);
  if (!store.logo_url || failed) {
    return (
      <div
        aria-label={`Logo não disponível para ${store.name}`}
        style={{
          width: size,
          height: size,
          display: "grid",
          placeItems: "center",
          borderRadius: 12,
          background: "rgba(255,255,255,0.08)",
          color: "var(--df-orange)",
          fontSize: size * 0.45,
        }}
      >
        <i className="bi bi-shop" />
      </div>
    );
  }

  return (
    <img
      src={store.logo_url}
      alt={`Logo de ${store.name}`}
      onError={() => setFailed(true)}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        borderRadius: 12,
        background: "rgba(255,255,255,0.08)",
        padding: 5,
      }}
    />
  );
}

export default function AdminPartners() {
  const [stores, setStores] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingStore, setEditingStore] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [statsStore, setStatsStore] = useState(null);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  const loadStores = useCallback(async () => {
    try {
      const rows = await api.getAdminStores();
      setStores(rows);
      setError("");
    } catch (loadError) {
      setError(loadError?.message || "Não foi possível carregar as lojas.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // A chamada faz consultas assíncronas; os estados são atualizados após a resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadStores();
  }, [loadStores]);

  const visibleStores = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return stores;
    return stores.filter((store) =>
      `${store.name} ${store.slug}`.toLowerCase().includes(term),
    );
  }, [stores, search]);

  const totals = useMemo(() => stores.reduce(
    (result, store) => ({
      offers: result.offers + store.stats.totalOffers,
      activeOffers: result.activeOffers + store.stats.activeOffers,
    }),
    { offers: 0, activeOffers: 0 },
  ), [stores]);

  const startCreate = () => {
    setEditingStore(null);
    setFormData(emptyForm());
    setSlugManuallyEdited(false);
    setFormError("");
    setShowForm(true);
  };

  const startEdit = (store) => {
    setEditingStore(store);
    setFormData({
      id: store.id,
      name: store.name ?? "",
      slug: store.slug ?? "",
      logo_url: store.logo_url ?? "",
      website_url: store.website_url ?? "",
    });
    setSlugManuallyEdited(false);
    setFormError("");
    setShowForm(true);
  };

  const openStats = async (store) => {
    setStatsStore(store);
    setStats(null);
    setStatsError("");
    setStatsLoading(true);
    try {
      setStats(await api.getAdminStoreStats(store.id));
    } catch (statsLoadError) {
      setStatsError(statsLoadError?.message || "Não foi possível carregar as métricas da loja.");
    } finally {
      setStatsLoading(false);
    }
  };

  const validateForm = () => {
    if (!formData.name.trim()) return "Informe o nome da loja.";
    if (formData.name.trim().length > 255) return "O nome deve ter até 255 caracteres.";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(formData.slug)) {
      return "Use um slug único em minúsculas, com letras, números e hífens.";
    }
    if (!isHttpUrl(formData.logo_url.trim())) return "Informe uma URL HTTP/HTTPS válida para o logotipo.";
    if (!isHttpUrl(formData.website_url.trim())) return "Informe uma URL HTTP/HTTPS válida para o website.";
    return "";
  };

  const saveStore = async (event) => {
    event.preventDefault();
    const validationError = validateForm();
    setFormError(validationError);
    if (validationError) return;

    setSaving(true);
    try {
      await api.saveStore({
        ...formData,
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        logo_url: formData.logo_url.trim(),
        website_url: formData.website_url.trim(),
      });
      setShowForm(false);
      setNotice(editingStore ? "Loja atualizada." : "Loja adicionada.");
      setRefreshing(true);
      await loadStores();
    } catch (saveError) {
      setFormError(saveError?.code === "23505"
        ? "Este slug já está sendo usado por outra loja."
        : saveError?.message || "Não foi possível salvar a loja.");
    } finally {
      setSaving(false);
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    await loadStores();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>Lojas digitais</h1>
          <p style={{ color: "var(--df-text-muted)", fontSize: "0.85rem", margin: 0 }}>
            Cadastro de lojas vinculadas às ofertas e cupons.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn-df-ghost" type="button" onClick={refresh} disabled={refreshing} aria-label="Atualizar lojas">
            <i className={`bi ${refreshing ? "bi-arrow-repeat" : "bi-arrow-clockwise"}`} />
          </button>
          <button className="btn-df-primary" type="button" style={{ fontSize: "0.85rem" }} onClick={startCreate}>
            <i className="bi bi-plus-lg" /> Adicionar loja
          </button>
        </div>
      </div>

      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      {!loading && !error && (
        <div className="row g-3 mb-4">
          <div className="col-12 col-sm-4"><div className="df-partner-card"><strong>{stores.length}</strong><div>Lojas cadastradas</div></div></div>
          <div className="col-12 col-sm-4"><div className="df-partner-card"><strong>{totals.offers}</strong><div>Ofertas cadastradas</div></div></div>
          <div className="col-12 col-sm-4"><div className="df-partner-card"><strong>{totals.activeOffers}</strong><div>Ofertas marcadas ativas</div></div></div>
        </div>
      )}

      <div className="mb-3" style={{ maxWidth: 460 }}>
        <input
          className="df-form-control"
          type="search"
          placeholder="Buscar por nome ou slug..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Buscar lojas"
        />
      </div>

      {loading ? (
        <div className="p-4 text-center" role="status">Carregando lojas...</div>
      ) : error ? null : visibleStores.length === 0 ? (
        <div className="p-4 text-center" style={{ color: "var(--df-text-muted)" }}>
          {stores.length ? "Nenhuma loja corresponde à busca." : "Nenhuma loja cadastrada."}
        </div>
      ) : (
        <div className="row g-3">
          {visibleStores.map((store) => (
            <div className="col-sm-6 col-xl-4" key={store.id}>
              <article className="df-partner-card h-100">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <StoreLogo key={`${store.id}-${store.logo_url}`} store={store} />
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ fontFamily: "var(--df-font-display)", fontWeight: 900, fontSize: "1.05rem", color: "white", margin: 0, overflowWrap: "anywhere" }}>{store.name}</h2>
                    <div style={{ fontSize: "0.78rem", color: "var(--df-text-muted)", overflowWrap: "anywhere" }}>{store.slug}</div>
                  </div>
                </div>

                {isHttpUrl(store.website_url) ? (
                  <a href={store.website_url} target="_blank" rel="noopener noreferrer" style={{ display: "block", marginBottom: "0.75rem", overflowWrap: "anywhere" }}>
                    <i className="bi bi-box-arrow-up-right me-1" />{store.website_url}
                  </a>
                ) : (
                  <div className="text-muted small mb-3">Website não informado ou inválido.</div>
                )}

                <div className="d-flex flex-wrap gap-3 mb-3" aria-label="Contagens de ofertas cadastradas">
                  <div><strong>{store.stats.totalOffers}</strong><div className="text-muted small">Ofertas totais</div></div>
                  <div><strong>{store.stats.activeOffers}</strong><div className="text-muted small">Marcadas ativas</div></div>
                  <div><strong>{store.stats.distinctGames}</strong><div className="text-muted small">Jogos distintos</div></div>
                </div>

                <div className="small text-muted mb-3">
                  <div>Cadastrada: {formatDate(store.created_at)}</div>
                  <div>Atualizada: {formatDate(store.updated_at)}</div>
                </div>

                <div className="d-flex gap-2 mt-auto">
                  <button className="btn-df-ghost" type="button" style={{ flex: 1, fontSize: "0.8rem" }} onClick={() => startEdit(store)}>
                    <i className="bi bi-pencil me-1" />Editar
                  </button>
                  <button className="btn-df-ghost" type="button" style={{ flex: 1, fontSize: "0.8rem" }} onClick={() => openStats(store)}>
                    <i className="bi bi-bar-chart me-1" />Stats
                  </button>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="modal-overlay" role="presentation">
          <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="store-form-title" style={{ width: "min(680px, 94vw)", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 id="store-form-title" className="mb-0">{editingStore ? "Editar loja" : "Adicionar loja"}</h2>
              <button type="button" className="btn-df-ghost" aria-label="Fechar" disabled={saving} onClick={() => setShowForm(false)}>✕</button>
            </div>
            {formError && <div className="alert alert-danger" role="alert">{formError}</div>}
            <form onSubmit={saveStore}>
              <fieldset disabled={saving}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="store-name">Nome *</label>
                  <input id="store-name" className="form-control" required maxLength={255} value={formData.name} onChange={(event) => {
                    const name = event.target.value;
                    setFormData((current) => ({ ...current, name, slug: slugManuallyEdited ? current.slug : suggestedSlug(name) }));
                  }} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="store-slug">Slug *</label>
                  <input id="store-slug" className="form-control" required maxLength={255} value={formData.slug} onChange={(event) => {
                    setSlugManuallyEdited(true);
                    setFormData((current) => ({ ...current, slug: event.target.value.toLowerCase() }));
                  }} />
                  <small className="text-muted">Sugestão gerada pelo nome; pode editar. O banco garante a unicidade.</small>
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="store-logo">URL do logotipo *</label>
                  <input id="store-logo" className="form-control" type="url" required value={formData.logo_url} onChange={(event) => setFormData((current) => ({ ...current, logo_url: event.target.value }))} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="store-website">Website *</label>
                  <input id="store-website" className="form-control" type="url" required value={formData.website_url} onChange={(event) => setFormData((current) => ({ ...current, website_url: event.target.value }))} />
                </div>
              </fieldset>
              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => setShowForm(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Salvando..." : "Salvar loja"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {statsStore && (
        <div className="modal-overlay" role="presentation" onClick={() => setStatsStore(null)}>
          <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="store-stats-title" onClick={(event) => event.stopPropagation()} style={{ width: "min(520px, 94vw)" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 id="store-stats-title" className="mb-0">Estatísticas: {statsStore.name}</h2>
              <button type="button" className="btn-df-ghost" aria-label="Fechar estatísticas" onClick={() => setStatsStore(null)}>✕</button>
            </div>
            {statsLoading ? <p role="status">Consultando ofertas...</p> : statsError ? <div className="alert alert-danger" role="alert">{statsError}</div> : stats && (
              <div className="row g-3">
                <div className="col-12 col-sm-4"><div className="df-partner-card"><strong>{stats.totalOffers}</strong><div>Total de ofertas</div></div></div>
                <div className="col-12 col-sm-4"><div className="df-partner-card"><strong>{stats.activeOffers}</strong><div>Marcadas ativas</div></div></div>
                <div className="col-12 col-sm-4"><div className="df-partner-card"><strong>{stats.distinctGames}</strong><div>Jogos distintos</div></div></div>
                <div className="col-12"><small className="text-muted">Contagens de registros da tabela offers. Não representam vendas, cliques ou receita.</small></div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
