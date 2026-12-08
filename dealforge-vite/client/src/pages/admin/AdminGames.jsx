import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../services/api";

const OPERATING_SYSTEMS = [
  { key: "windows", code: 1, label: "Windows" },
  { key: "macos", code: 2, label: "macOS" },
  { key: "linux", code: 3, label: "Linux" },
  { key: "steamos", code: 4, label: "SteamOS" },
];

const REQUIREMENT_TYPES = [
  { key: "minimum", code: 1, label: "Mínimos" },
  { key: "recommended", code: 2, label: "Recomendados" },
];

const REQUIREMENT_FIELDS = [
  ["os_version", "Versão do sistema operacional"],
  ["processor", "Processador"],
  ["memory", "Memória RAM"],
  ["graphics_card", "Placa de vídeo"],
  ["storage", "Armazenamento"],
  ["additional_information", "Informação adicional"],
];

const makeEmptyRequirements = () =>
  Object.fromEntries(
    OPERATING_SYSTEMS.map(({ key }) => [
      key,
      Object.fromEntries(
        REQUIREMENT_TYPES.map(({ key: typeKey }) => [
          typeKey,
          Object.fromEntries(REQUIREMENT_FIELDS.map(([field]) => [field, ""])),
        ]),
      ),
    ]),
  );

const makeEmptyOffer = () => ({
  key: `${Date.now()}-${Math.random()}`,
  id: null,
  store_id: "",
  platform_id: "",
  initial_platform_id: "",
  original_price: "",
  discounted_price: "",
  currency: "BRL",
  offer_url: "",
  affiliate_url: "",
  is_active: true,
  expires_at: "",
});

const makeEmptyMultiplayer = () => ({
  supports_online_coop: false,
  supports_local_coop: false,
  min_players: "",
  max_players: "",
  crossplay_status: "unknown",
  crossplay_groups: [],
  notes: "",
  source_reference: "",
});

const makeEmptyForm = () => ({
  id: null,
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
  is_active: true,
  genreIds: [],
  platformIds: [],
  systemRequirements: makeEmptyRequirements(),
  offers: [],
  multiplayer: null,
});

const generateSlug = (value) =>
  String(value ?? "")
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "");

const isHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const parseDateInput = (value) => String(value ?? "").slice(0, 10);

const parseDateTimeInput = (value) =>
  String(value ?? "").replace(" ", "T").slice(0, 16);

const hasRequirementValue = (requirement) =>
  REQUIREMENT_FIELDS.some(([field]) => String(requirement?.[field] ?? "").trim());

const OFFER_VALUE_FIELDS = [
  "store_id",
  "platform_id",
  "original_price",
  "discounted_price",
  "offer_url",
  "affiliate_url",
  "expires_at",
];

const hasOfferValue = (offer) =>
  OFFER_VALUE_FIELDS.some((field) => String(offer?.[field] ?? "").trim());

const toFormData = (game) => {
  const form = makeEmptyForm();
  form.id = game.id;
  form.title = game.title ?? "";
  form.slug = game.slug ?? "";
  form.description = game.description ?? "";
  form.developer = game.developer ?? "";
  form.publisher = game.publisher ?? "";
  form.release_date = parseDateInput(game.release_date);
  form.cover_image_url = game.cover_image_url ?? game.coverImage ?? "";
  form.banner_image_url = game.banner_image_url ?? game.bannerImage ?? "";
  form.metacritic_score = game.metacritic_score ?? game.rating ?? "";
  form.age_rating = game.age_rating ?? game.ageRating ?? "";
  form.trailer_url = game.trailer_url ?? game.trailerUrl ?? "";
  form.is_active = game.is_active !== false && game.isActive !== false;
  form.genreIds = (game.genreIds ?? []).map(Number);
  form.platformIds = (game.platformIds ?? []).map(Number);

  for (const requirement of game.systemRequirements ?? []) {
    const system = OPERATING_SYSTEMS.find((item) => item.code === Number(requirement.osCode));
    const type = REQUIREMENT_TYPES.find((item) => item.code === Number(requirement.requirementTypeCode));
    if (!system || !type) continue;
    form.systemRequirements[system.key][type.key] = {
      id: requirement.id,
      os_version: requirement.osVersion ?? "",
      processor: requirement.processor ?? "",
      memory: requirement.memory ?? "",
      graphics_card: requirement.graphicsCard ?? "",
      storage: requirement.storage ?? "",
      additional_information: requirement.additionalInformation ?? "",
    };
  }

  form.offers = (game.adminOffers ?? game.allOffers ?? []).map((offer) => {
    const savedPlatformId = String(offer.platformId ?? offer.offerPlatform?.id ?? "");

    return {
      key: `saved-${offer.id}`,
      id: offer.id,
      store_id: String(offer.storeId ?? offer.store?.id ?? ""),
      platform_id: savedPlatformId,
      initial_platform_id: savedPlatformId,
      original_price: offer.originalPrice ?? "",
      discounted_price: offer.discountedPrice ?? "",
      currency: offer.currency ?? "BRL",
      offer_url: offer.offerUrl ?? "",
      affiliate_url: offer.affiliateUrl ?? "",
      is_active: offer.isActive !== false,
      expires_at: parseDateTimeInput(offer.expiresAt),
    };
  });
  form.multiplayer = game.multiplayer
    ? {
        supports_online_coop: game.multiplayer.supportsOnlineCoop === true,
        supports_local_coop: game.multiplayer.supportsLocalCoop === true,
        min_players: game.multiplayer.minPlayers ?? "",
        max_players: game.multiplayer.maxPlayers ?? "",
        crossplay_status: game.multiplayer.crossplayStatus ?? "unknown",
        crossplay_groups: (game.multiplayer.crossplayGroups ?? []).map((group) => group.map(String)),
        notes: game.multiplayer.notes ?? "",
        source_reference: game.multiplayer.sourceReference ?? "",
      }
    : null;

  return form;
};

const formatBrl = (value) =>
  value === null || value === undefined || !Number.isFinite(Number(value))
    ? "—"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));

function RequirementEditor({ osKey, typeKey, requirement, onChange, onRemove }) {
  const typeLabel = REQUIREMENT_TYPES.find((type) => type.key === typeKey)?.label;
  const hasSavedValues = Boolean(requirement.id) || hasRequirementValue(requirement);

  return (
    <fieldset className="border rounded p-3 mb-3">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <legend className="fs-6 fw-bold mb-0">{typeLabel}</legend>
        {hasSavedValues && (
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRemove}>
            Remover requisitos
          </button>
        )}
      </div>
      <div className="row g-2">
        {REQUIREMENT_FIELDS.map(([field, label]) => (
          <div className="col-12 col-md-6" key={`${osKey}-${typeKey}-${field}`}>
            <label className="form-label" htmlFor={`${osKey}-${typeKey}-${field}`}>{label}</label>
            <input
              id={`${osKey}-${typeKey}-${field}`}
              className="form-control"
              value={requirement[field] ?? ""}
              onChange={(event) => onChange(field, event.target.value)}
              maxLength={field === "additional_information" ? undefined : 255}
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function MultiplayerEditor({
  value,
  platforms,
  selectedPlatformIds,
  onEnable,
  onChange,
  onModeChange,
  onStatusChange,
  onAddGroup,
  onRemoveGroup,
  onToggleGroupPlatform,
}) {
  const availablePlatforms = platforms.filter((platform) =>
    selectedPlatformIds.includes(Number(platform.id)),
  );

  return (
    <section className="mt-4 border rounded p-3" aria-labelledby="multiplayer-heading">
      <h3 id="multiplayer-heading" className="fs-5">Coop e crossplay</h3>
      <label className="form-check d-flex align-items-center gap-2 mb-2">
        <input className="form-check-input" type="checkbox" checked={Boolean(value)} onChange={(event) => onEnable(event.target.checked)} />
        Há dados multiplayer cadastrados para este jogo
      </label>
      {!value ? (
        <p className="text-muted mb-0">Compatibilidade cooperativa não cadastrada. Sem esses dados, o jogo não será recomendado.</p>
      ) : (
        <>
          <div className="d-flex flex-wrap gap-3 mb-3">
            <label className="form-check d-flex align-items-center gap-2">
              <input className="form-check-input" type="checkbox" checked={value.supports_online_coop} onChange={(event) => onModeChange("supports_online_coop", event.target.checked)} />
              Coop online
            </label>
            <label className="form-check d-flex align-items-center gap-2">
              <input className="form-check-input" type="checkbox" checked={value.supports_local_coop} onChange={(event) => onModeChange("supports_local_coop", event.target.checked)} />
              Coop local
            </label>
          </div>
          <div className="row g-2">
            <div className="col-6 col-md-3">
              <label className="form-label" htmlFor="multiplayer-min">Mínimo de jogadores</label>
              <input id="multiplayer-min" className="form-control" type="number" min="1" step="1" value={value.min_players} onChange={(event) => onChange("min_players", event.target.value)} />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label" htmlFor="multiplayer-max">Máximo de jogadores</label>
              <input id="multiplayer-max" className="form-control" type="number" min="1" step="1" value={value.max_players} onChange={(event) => onChange("max_players", event.target.value)} />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="multiplayer-crossplay">Status de crossplay</label>
              <select id="multiplayer-crossplay" className="form-control" value={value.crossplay_status} onChange={(event) => onStatusChange(event.target.value)}>
                <option value="unknown">Desconhecido / não verificado</option>
                <option value="supported">Suportado e cadastrado</option>
                <option value="not_supported">Não suportado</option>
              </select>
            </div>
          </div>

          {value.supports_online_coop && value.crossplay_status === "supported" && (
            <div className="mt-3">
              <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                <div>
                  <strong>Grupos explícitos de crossplay</strong>
                  <div className="small text-muted">Plataformas do mesmo grupo podem combinar; grupos diferentes nunca são combinados.</div>
                </div>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={onAddGroup}>Adicionar grupo</button>
              </div>
              {availablePlatforms.length === 0 && <p className="small text-warning">Associe plataformas ao jogo antes de cadastrar grupos.</p>}
              {value.crossplay_groups.map((group, groupIndex) => (
                <fieldset className="border rounded p-2 mb-2" key={`crossplay-group-${groupIndex}`}>
                  <div className="d-flex justify-content-between align-items-center">
                    <legend className="fs-6 mb-1">Grupo {groupIndex + 1}</legend>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onRemoveGroup(groupIndex)}>Remover grupo</button>
                  </div>
                  <div className="d-flex flex-wrap gap-3">
                    {availablePlatforms.map((platform) => (
                      <label className="form-check d-flex align-items-center gap-2" key={platform.id}>
                        <input
                          className="form-check-input"
                          type="checkbox"
                          checked={group.map(String).includes(String(platform.id))}
                          onChange={() => onToggleGroupPlatform(groupIndex, platform.id)}
                        />
                        {platform.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {value.crossplay_groups.length === 0 && <p className="small text-muted">Sem grupos, somente participantes com uma plataforma comum poderão ser recomendados.</p>}
            </div>
          )}

          <div className="row g-2 mt-2">
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="multiplayer-notes">Observação exibida ao usuário</label>
              <textarea id="multiplayer-notes" className="form-control" rows="2" maxLength={4000} value={value.notes} onChange={(event) => onChange("notes", event.target.value)} />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="multiplayer-source">Referência interna de verificação (somente admin)</label>
              <textarea id="multiplayer-source" className="form-control" rows="2" maxLength={2000} value={value.source_reference} onChange={(event) => onChange("source_reference", event.target.value)} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function OfferPlatformField({ offer, platforms, selectedPlatformIds, onChange }) {
  const availablePlatforms = platforms.filter((platform) =>
    selectedPlatformIds.includes(Number(platform.id)));
  const offerPlatformId = String(offer.platform_id ?? "");
  const offerPlatform = platforms.find((platform) => String(platform.id) === offerPlatformId) ?? null;
  const platformRemoved = Boolean(offerPlatformId) && !availablePlatforms.some(
    (platform) => String(platform.id) === offerPlatformId);
  const pendingPlatform = Boolean(offer.id) && !offerPlatformId;

  return (
    <div className="col-12 col-md-3">
      <label className="form-label" htmlFor={`offer-platform-${offer.key}`}>Plataforma *</label>
      <select
        id={`offer-platform-${offer.key}`}
        className={`form-control${platformRemoved ? " is-invalid" : ""}`}
        value={offer.platform_id}
        onChange={(event) => onChange("platform_id", event.target.value)}
      >
        <option value="">Selecione uma plataforma</option>
        {platformRemoved && (
          <option value={offer.platform_id}>
            {offerPlatform?.name ?? `Plataforma ${offer.platform_id}`} (removida do jogo)
          </option>
        )}
        {availablePlatforms.map((platform) => (
          <option key={platform.id} value={platform.id}>{platform.name}</option>
        ))}
      </select>
      {platformRemoved && (
        <div className="form-text text-danger">Esta plataforma não está mais associada ao jogo. Escolha outra ou remova a oferta.</div>
      )}
      {pendingPlatform && (
        <div className="form-text text-warning">Oferta legada sem plataforma; associe uma quando possível.</div>
      )}
    </div>
  );
}

export default function AdminGames() {
  const [games, setGames] = useState([]);
  const [genres, setGenres] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [stores, setStores] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [activeRequirementTab, setActiveRequirementTab] = useState("windows");
  const [formData, setFormData] = useState(makeEmptyForm);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [gameRows, genreRows, platformRows, storeRows] = await Promise.all([
        api.getAdminGames(),
        api.getGenres(),
        api.getPlatforms(),
        api.getStores(),
      ]);
      setLoadError("");
      setGames(gameRows);
      setGenres(genreRows);
      setPlatforms(platformRows);
      setStores(storeRows);
    } catch (error) {
      setLoadError(error?.message || "Não foi possível carregar o catálogo administrativo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // A chamada carrega dados de forma assíncrona; os estados são atualizados após as requisições.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const filteredGames = useMemo(() => games.filter((game) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term ||
      String(game.title ?? "").toLowerCase().includes(term) ||
      String(game.developer ?? "").toLowerCase().includes(term) ||
      String(game.slug ?? "").toLowerCase().includes(term);
    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "active" ? game.isActive : !game.isActive);
    return matchesSearch && matchesStatus;
  }), [games, search, statusFilter]);

  const startCreate = () => {
    setEditingId(null);
    setFormData(makeEmptyForm());
    setSlugManuallyEdited(false);
    setActiveRequirementTab("windows");
    setFormError("");
    setNotice("");
    setShowModal(true);
  };

  const startEdit = (game) => {
    setEditingId(game.id);
    setFormData(toFormData(game));
    setSlugManuallyEdited(false);
    setActiveRequirementTab("windows");
    setFormError("");
    setNotice("");
    setShowModal(true);
  };

  const updateFormField = (field, value) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const updateRequirement = (osKey, typeKey, field, value) => {
    setFormData((current) => ({
      ...current,
      systemRequirements: {
        ...current.systemRequirements,
        [osKey]: {
          ...current.systemRequirements[osKey],
          [typeKey]: {
            ...current.systemRequirements[osKey][typeKey],
            [field]: value,
          },
        },
      },
    }));
  };

  const updateOffer = (key, field, value) => {
    setFormData((current) => ({
      ...current,
      offers: current.offers.map((offer) =>
        offer.key === key ? { ...offer, [field]: value } : offer,
      ),
    }));
  };

  const setMultiplayerEnabled = (enabled) => {
    updateFormField("multiplayer", enabled ? makeEmptyMultiplayer() : null);
  };

  const updateMultiplayer = (field, value) => {
    setFormData((current) => current.multiplayer
      ? { ...current, multiplayer: { ...current.multiplayer, [field]: value } }
      : current);
  };

  const updateMultiplayerMode = (field, value) => {
    setFormData((current) => {
      if (!current.multiplayer) return current;
      return {
        ...current,
        multiplayer: {
          ...current.multiplayer,
          [field]: value,
          ...(field === "supports_online_coop" && !value
            ? { crossplay_status: "unknown", crossplay_groups: [] }
            : {}),
        },
      };
    });
  };

  const updateCrossplayStatus = (value) => {
    setFormData((current) => current.multiplayer
      ? {
          ...current,
          multiplayer: {
            ...current.multiplayer,
            crossplay_status: value,
            ...(value !== "supported" ? { crossplay_groups: [] } : {}),
          },
        }
      : current);
  };

  const addCrossplayGroup = () => {
    setFormData((current) => current.multiplayer
      ? { ...current, multiplayer: { ...current.multiplayer, crossplay_groups: [...current.multiplayer.crossplay_groups, []] } }
      : current);
  };

  const removeCrossplayGroup = (groupIndex) => {
    setFormData((current) => current.multiplayer
      ? { ...current, multiplayer: { ...current.multiplayer, crossplay_groups: current.multiplayer.crossplay_groups.filter((_, index) => index !== groupIndex) } }
      : current);
  };

  const toggleCrossplayPlatform = (groupIndex, platformId) => {
    const id = String(platformId);
    setFormData((current) => {
      if (!current.multiplayer) return current;
      const groups = current.multiplayer.crossplay_groups.map((group, index) => {
        if (index !== groupIndex) return group;
        const selected = new Set(group.map(String));
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        return [...selected];
      });
      return { ...current, multiplayer: { ...current.multiplayer, crossplay_groups: groups } };
    });
  };

  const toggleSelection = (field, id) => {
    const numericId = Number(id);
    setFormData((current) => {
      const selected = new Set(current[field]);
      const removing = selected.has(numericId);
      if (removing) selected.delete(numericId);
      else selected.add(numericId);
      const next = { ...current, [field]: [...selected] };
      if (field === "platformIds" && removing && current.multiplayer) {
        next.multiplayer = {
          ...current.multiplayer,
          crossplay_groups: current.multiplayer.crossplay_groups
            .map((group) => group.filter((platformId) => String(platformId) !== String(numericId)))
            .filter((group) => group.length > 0),
        };
      }
      return next;
    });
  };

  const validateForm = () => {
    if (!formData.title.trim()) return "Informe o título do jogo.";
    if (!formData.slug.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(formData.slug)) {
      return "Informe um slug válido, usando letras minúsculas, números e hífens.";
    }
    if (!formData.developer.trim() || !formData.publisher.trim()) {
      return "Informe desenvolvedora e publisher.";
    }
    if (!formData.release_date || Number.isNaN(Date.parse(`${formData.release_date}T00:00:00`))) {
      return "Informe uma data de lançamento válida.";
    }
    if (!formData.cover_image_url.trim() || !isHttpUrl(formData.cover_image_url.trim())) {
      return "Informe uma URL HTTP/HTTPS válida para a capa.";
    }
    if (!formData.banner_image_url.trim() || !isHttpUrl(formData.banner_image_url.trim())) {
      return "Informe uma URL HTTP/HTTPS válida para o banner.";
    }
    if (formData.trailer_url.trim() && !isHttpUrl(formData.trailer_url.trim())) {
      return "A URL do trailer deve usar HTTP ou HTTPS.";
    }
    if (formData.metacritic_score !== "") {
      const score = Number(formData.metacritic_score);
      if (!Number.isFinite(score) || score < 0 || score > 100) {
        return "A nota Metacritic deve estar entre 0 e 100.";
      }
    }
    if (formData.multiplayer) {
      const metadata = formData.multiplayer;
      const minPlayers = Number(metadata.min_players);
      const maxPlayers = Number(metadata.max_players);
      if (!metadata.supports_online_coop && !metadata.supports_local_coop) {
        return "Selecione coop online, coop local ou ambos; ou desative os dados multiplayer.";
      }
      if (!Number.isInteger(minPlayers) || minPlayers < 1 || !Number.isInteger(maxPlayers) || maxPlayers < minPlayers) {
        return "Informe uma faixa válida de jogadores (mínimo ≥ 1 e máximo ≥ mínimo).";
      }
      if (!["supported", "not_supported", "unknown"].includes(metadata.crossplay_status)) {
        return "Selecione um status válido de crossplay.";
      }
      if (metadata.crossplay_status !== "supported" && metadata.crossplay_groups.length > 0) {
        return "Remova os grupos: crossplay só pode ter grupos cadastrados quando o status é supported.";
      }
      if (!metadata.supports_online_coop && metadata.crossplay_groups.length > 0) {
        return "Grupos de crossplay só se aplicam a coop online.";
      }
      const selectedPlatformIds = new Set(formData.platformIds.map(String));
      for (const group of metadata.crossplay_groups) {
        if (!group.length || new Set(group.map(String)).size !== group.length) {
          return "Cada grupo de crossplay precisa ter plataformas válidas e sem duplicatas.";
        }
        if (group.some((platformId) => !selectedPlatformIds.has(String(platformId)))) {
          return "Os grupos de crossplay só podem usar plataformas associadas a este jogo.";
        }
      }
      if (metadata.notes.length > 4000 || metadata.source_reference.length > 2000) {
        return "Notas devem ter até 4.000 caracteres e a referência até 2.000.";
      }
    }

    const selectedPlatformIds = new Set(formData.platformIds.map(String));
    const knownPlatformIds = new Set(platforms.map((platform) => String(platform.id)));
    for (const offer of formData.offers) {
      if (!hasOfferValue(offer)) continue;

      const offerPlatformId = String(offer.platform_id ?? "").trim();
      const isNewOffer = offer.id === null || offer.id === undefined || offer.id === "";
      const hadPlatform = String(offer.initial_platform_id ?? "").trim() !== "";

      if (!offerPlatformId) {
        if (isNewOffer) return "Selecione a plataforma de cada nova oferta.";
        if (hadPlatform) return "Selecione a plataforma de cada oferta preenchida.";
      } else {
        if (!knownPlatformIds.has(offerPlatformId)) {
          return "Uma oferta usa uma plataforma que não existe no cadastro.";
        }
        if (!selectedPlatformIds.has(offerPlatformId)) {
          return "Uma oferta usa uma plataforma removida do jogo. Reatribua ou remova a oferta antes de salvar.";
        }
      }
      if (!offer.store_id) return "Selecione uma loja para cada oferta preenchida.";
      if (offer.original_price === "" || !Number.isFinite(Number(offer.original_price)) || Number(offer.original_price) < 0) {
        return "O preço original de cada oferta deve ser um valor não negativo.";
      }
      if (offer.discounted_price !== "") {
        const discounted = Number(offer.discounted_price);
        if (!Number.isFinite(discounted) || discounted < 0 || discounted > Number(offer.original_price)) {
          return "O preço com desconto deve ser não negativo e não pode superar o preço original.";
        }
      }
      if (!/^[A-Z]{3}$/.test(String(offer.currency).toUpperCase())) {
        return "Informe a moeda da oferta com o código de três letras, como BRL.";
      }
      if (!offer.offer_url.trim() || !isHttpUrl(offer.offer_url.trim())) {
        return "Cada oferta precisa de uma URL HTTP/HTTPS válida.";
      }
      if (offer.affiliate_url.trim() && !isHttpUrl(offer.affiliate_url.trim())) {
        return "A URL afiliada deve usar HTTP ou HTTPS.";
      }
      if (offer.expires_at && Number.isNaN(Date.parse(offer.expires_at))) {
        return "Informe uma validade correta para a oferta.";
      }
    }
    return "";
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError("");
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const systemRequirements = [];
    for (const system of OPERATING_SYSTEMS) {
      for (const type of REQUIREMENT_TYPES) {
        const requirement = formData.systemRequirements[system.key][type.key];
        if (!hasRequirementValue(requirement)) continue;
        systemRequirements.push({
          id: requirement.id ?? null,
          os: system.code,
          requirement_type: type.code,
          ...Object.fromEntries(REQUIREMENT_FIELDS.map(([field]) => [field, requirement[field] ?? ""])),
        });
      }
    }

    const offers = formData.offers
      .filter(hasOfferValue)
      .map((offer) => ({
        ...offer,
        platform_id: offer.platform_id === "" || offer.platform_id === null || offer.platform_id === undefined
          ? null
          : Number(offer.platform_id),
        original_price: Number(offer.original_price),
        discounted_price: offer.discounted_price === "" ? "" : Number(offer.discounted_price),
        currency: String(offer.currency).toUpperCase(),
        offer_url: offer.offer_url.trim(),
        affiliate_url: offer.affiliate_url.trim(),
        expires_at: offer.expires_at || null,
      }));

    setSaving(true);
    try {
      await api.saveGame({
        ...formData,
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        description: formData.description,
        developer: formData.developer.trim(),
        publisher: formData.publisher.trim(),
        release_date: `${formData.release_date}T00:00:00`,
        cover_image_url: formData.cover_image_url.trim(),
        banner_image_url: formData.banner_image_url.trim(),
        trailer_url: formData.trailer_url.trim(),
        metacritic_score: formData.metacritic_score === "" ? null : Number(formData.metacritic_score),
        systemRequirements,
        offers,
      });
      await loadData();
      setShowModal(false);
      setNotice(editingId ? "Jogo atualizado com sucesso." : "Jogo cadastrado com sucesso.");
    } catch (error) {
      setFormError(error?.code === "23505"
        ? "Este slug já está sendo usado por outro jogo."
        : error?.message || "Não foi possível salvar o jogo.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (game) => {
    const nextState = !game.isActive;
    setNotice("");
    try {
      await api.setGameActive(game.id, nextState);
      await loadData();
      setNotice(nextState ? "Jogo reativado." : "Jogo desativado; ele deixa de aparecer na listagem pública.");
    } catch (error) {
      setLoadError(error?.message || "Não foi possível atualizar o estado do jogo.");
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>Jogos</h1>
          <p style={{ color: "var(--df-text-muted)", fontSize: "0.85rem", margin: 0 }}>
            {games.length} jogos cadastrados
          </p>
        </div>
        <button className="btn-df-primary" style={{ fontSize: "0.85rem" }} onClick={startCreate}>
          <i className="bi bi-plus-lg" /> Adicionar Jogo
        </button>
      </div>

      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}

      <div className="d-flex flex-wrap gap-2 mb-3">
        <input
          className="df-form-control"
          placeholder="Buscar por jogo, slug ou desenvolvedora..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ maxWidth: 420 }}
        />
        <select className="df-form-control" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} style={{ maxWidth: 190 }}>
          <option value="all">Ativos e inativos</option>
          <option value="active">Somente ativos</option>
          <option value="inactive">Somente inativos</option>
        </select>
      </div>

      {loading ? (
        <div className="p-4 text-center" role="status">Carregando jogos...</div>
      ) : filteredGames.length === 0 ? (
        <div className="p-4 text-center" style={{ color: "var(--df-text-muted)" }}>
          {games.length ? "Nenhum jogo corresponde aos filtros." : "Nenhum jogo cadastrado."}
        </div>
      ) : (
        <div className="df-table">
          <table>
            <thead>
              <tr>
                <th>Jogo</th>
                <th className="d-none d-md-table-cell">Desenvolvedora</th>
                <th className="d-none d-sm-table-cell">Gêneros</th>
                <th>Menor oferta BRL</th>
                <th className="d-none d-md-table-cell">Plataformas</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredGames.map((game) => (
                <tr key={game.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img src={game.coverImage} alt="" style={{ width: 48, height: 32, objectFit: "cover", borderRadius: 6 }} />
                      <span style={{ fontWeight: 700, fontSize: "0.88rem" }}>{game.title}</span>
                    </div>
                  </td>
                  <td className="d-none d-md-table-cell">{game.developer}</td>
                  <td className="d-none d-sm-table-cell">{(game.genre ?? []).join(", ") || "—"}</td>
                  <td>{formatBrl(game.best_price)}</td>
                  <td className="d-none d-md-table-cell">{Object.values(game.platforms ?? {}).map((platform) => platform.name).join(", ") || "—"}</td>
                  <td>{game.isActive ? "Ativo" : "Inativo"}</td>
                  <td>
                    <div className="d-flex gap-1">
                      <button className="btn-df-ghost" type="button" title="Editar jogo" aria-label={`Editar ${game.title}`} onClick={() => startEdit(game)}>
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        className="btn-df-ghost"
                        type="button"
                        title={game.isActive ? "Desativar jogo" : "Reativar jogo"}
                        aria-label={game.isActive ? `Desativar ${game.title}` : `Reativar ${game.title}`}
                        onClick={() => handleToggleActive(game)}
                      >
                        <i className={`bi ${game.isActive ? "bi-eye-slash" : "bi-arrow-counterclockwise"}`} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" role="presentation">
          <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="admin-game-title" style={{ width: "min(1100px, 96vw)", maxHeight: "92vh", overflowY: "auto" }}>
            <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
              <h2 id="admin-game-title" className="mb-0">{editingId ? "Editar jogo" : "Novo jogo"}</h2>
              <button type="button" className="btn-df-ghost" aria-label="Fechar formulário" onClick={() => setShowModal(false)}>✕</button>
            </div>

            {formError && <div className="alert alert-danger" role="alert">{formError}</div>}

            <form onSubmit={handleSave}>
              <fieldset disabled={saving}>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="game-title">Título *</label>
                    <input id="game-title" className="form-control" required maxLength={255} value={formData.title} onChange={(event) => {
                      const title = event.target.value;
                      setFormData((current) => ({ ...current, title, slug: slugManuallyEdited ? current.slug : generateSlug(title) }));
                    }} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="game-slug">Slug *</label>
                    <input id="game-slug" className="form-control" required maxLength={255} value={formData.slug} onChange={(event) => {
                      setSlugManuallyEdited(true);
                      updateFormField("slug", event.target.value.toLowerCase());
                    }} />
                    <small className="text-muted">Gerado pelo título; pode ser corrigido manualmente. Deve ser único.</small>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="game-developer">Desenvolvedora *</label>
                    <input id="game-developer" className="form-control" required maxLength={255} value={formData.developer} onChange={(event) => updateFormField("developer", event.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="game-publisher">Publisher *</label>
                    <input id="game-publisher" className="form-control" required maxLength={255} value={formData.publisher} onChange={(event) => updateFormField("publisher", event.target.value)} />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor="game-release-date">Data de lançamento *</label>
                    <input id="game-release-date" className="form-control" type="date" required value={formData.release_date} onChange={(event) => updateFormField("release_date", event.target.value)} />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor="game-score">Nota Metacritic</label>
                    <input id="game-score" className="form-control" type="number" min="0" max="100" step="1" value={formData.metacritic_score} onChange={(event) => updateFormField("metacritic_score", event.target.value)} />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor="game-rating">Classificação indicativa</label>
                    <select id="game-rating" className="form-control" value={formData.age_rating} onChange={(event) => updateFormField("age_rating", event.target.value)}>
                      <option value="">Não informada</option>
                      <option value="E">E</option><option value="E10+">E10+</option><option value="T">T</option><option value="M">M</option><option value="AO">AO</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="game-description">Descrição</label>
                    <textarea id="game-description" className="form-control" rows="4" value={formData.description} onChange={(event) => updateFormField("description", event.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="game-cover">URL da capa *</label>
                    <input id="game-cover" className="form-control" type="url" required value={formData.cover_image_url} onChange={(event) => updateFormField("cover_image_url", event.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="game-banner">URL do banner *</label>
                    <input id="game-banner" className="form-control" type="url" required value={formData.banner_image_url} onChange={(event) => updateFormField("banner_image_url", event.target.value)} />
                  </div>
                  <div className="col-12 col-md-8">
                    <label className="form-label" htmlFor="game-trailer">URL do trailer</label>
                    <input id="game-trailer" className="form-control" type="url" value={formData.trailer_url} onChange={(event) => updateFormField("trailer_url", event.target.value)} />
                  </div>
                  <div className="col-12 col-md-4 d-flex align-items-end">
                    <label className="form-check-label d-flex align-items-center gap-2 mb-2">
                      <input className="form-check-input" type="checkbox" checked={formData.is_active} onChange={(event) => updateFormField("is_active", event.target.checked)} />
                      Jogo ativo na listagem pública
                    </label>
                  </div>
                </div>

                <section className="mt-4" aria-labelledby="genres-heading">
                  <h3 id="genres-heading" className="fs-5">Gêneros</h3>
                  {genres.length === 0 ? <p className="text-muted">Nenhum gênero disponível no cadastro.</p> : (
                    <div className="d-flex flex-wrap gap-3">
                      {genres.map((genre) => (
                        <label className="form-check d-flex align-items-center gap-2" key={genre.id}>
                          <input className="form-check-input" type="checkbox" checked={formData.genreIds.includes(Number(genre.id))} onChange={() => toggleSelection("genreIds", genre.id)} />
                          {genre.name}
                        </label>
                      ))}
                    </div>
                  )}
                </section>

                <section className="mt-4" aria-labelledby="platforms-heading">
                  <h3 id="platforms-heading" className="fs-5">Plataformas disponíveis</h3>
                  {platforms.length === 0 ? <p className="text-muted">Nenhuma plataforma disponível no cadastro.</p> : (
                    <div className="d-flex flex-wrap gap-3">
                      {platforms.map((platform) => (
                        <label className="form-check d-flex align-items-center gap-2" key={platform.id}>
                          <input className="form-check-input" type="checkbox" checked={formData.platformIds.includes(Number(platform.id))} onChange={() => toggleSelection("platformIds", platform.id)} />
                          {platform.name}
                        </label>
                      ))}
                    </div>
                  )}
                </section>

                <MultiplayerEditor
                  value={formData.multiplayer}
                  platforms={platforms}
                  selectedPlatformIds={formData.platformIds}
                  onEnable={setMultiplayerEnabled}
                  onChange={updateMultiplayer}
                  onModeChange={updateMultiplayerMode}
                  onStatusChange={updateCrossplayStatus}
                  onAddGroup={addCrossplayGroup}
                  onRemoveGroup={removeCrossplayGroup}
                  onToggleGroupPlatform={toggleCrossplayPlatform}
                />

                <section className="mt-4" aria-labelledby="requirements-heading">
                  <h3 id="requirements-heading" className="fs-5">Requisitos de sistema</h3>
                  <div className="d-flex flex-wrap gap-2 mb-3" role="tablist" aria-label="Sistema operacional">
                    {OPERATING_SYSTEMS.map((system) => (
                      <button key={system.key} type="button" role="tab" aria-selected={activeRequirementTab === system.key} className={`btn btn-sm ${activeRequirementTab === system.key ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setActiveRequirementTab(system.key)}>
                        {system.label}
                      </button>
                    ))}
                  </div>
                  {REQUIREMENT_TYPES.map((type) => (
                    <RequirementEditor
                      key={`${activeRequirementTab}-${type.key}`}
                      osKey={activeRequirementTab}
                      typeKey={type.key}
                      requirement={formData.systemRequirements[activeRequirementTab][type.key]}
                      onChange={(field, value) => updateRequirement(activeRequirementTab, type.key, field, value)}
                      onRemove={() => updateFormField("systemRequirements", {
                        ...formData.systemRequirements,
                        [activeRequirementTab]: {
                          ...formData.systemRequirements[activeRequirementTab],
                          [type.key]: Object.fromEntries(REQUIREMENT_FIELDS.map(([field]) => [field, ""])),
                        },
                      })}
                    />
                  ))}
                </section>

                <section className="mt-4" aria-labelledby="offers-heading">
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <div>
                      <h3 id="offers-heading" className="fs-5 mb-0">Ofertas por loja</h3>
                      <small className="text-muted">A moeda é salva por oferta; valores em moedas diferentes não são convertidos nem comparados entre si.</small>
                    </div>
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setFormData((current) => ({ ...current, offers: [...current.offers, makeEmptyOffer()] }))}>
                      Adicionar oferta
                    </button>
                  </div>
                  {formData.offers.length === 0 && <p className="text-muted">Nenhuma oferta cadastrada. Adicione uma loja e um link verificável para registrar um preço.</p>}
                  {formData.platformIds.length === 0 && formData.offers.length > 0 && (
                    <p className="small text-warning">Associe pelo menos uma plataforma ao jogo antes de cadastrar ofertas.</p>
                  )}
                  {formData.offers.map((offer, index) => (
                    <fieldset className="border rounded p-3 mb-3" key={offer.key}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <legend className="fs-6 fw-bold mb-0">Oferta {index + 1}</legend>
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setFormData((current) => ({ ...current, offers: current.offers.filter((item) => item.key !== offer.key) }))}>Remover oferta</button>
                      </div>
                      <div className="row g-2">
                        <div className="col-12 col-md-3">
                          <label className="form-label" htmlFor={`offer-store-${offer.key}`}>Loja *</label>
                          <select id={`offer-store-${offer.key}`} className="form-control" value={offer.store_id} onChange={(event) => updateOffer(offer.key, "store_id", event.target.value)}>
                            <option value="">Selecione uma loja</option>
                            {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
                          </select>
                        </div>
                        <OfferPlatformField
                          offer={offer}
                          platforms={platforms}
                          selectedPlatformIds={formData.platformIds}
                          onChange={(field, value) => updateOffer(offer.key, field, value)}
                        />
                        <div className="col-6 col-md-2">
                          <label className="form-label" htmlFor={`offer-original-${offer.key}`}>Preço original *</label>
                          <input id={`offer-original-${offer.key}`} className="form-control" type="number" min="0" step="0.01" value={offer.original_price} onChange={(event) => updateOffer(offer.key, "original_price", event.target.value)} />
                        </div>
                        <div className="col-6 col-md-2">
                          <label className="form-label" htmlFor={`offer-discounted-${offer.key}`}>Com desconto</label>
                          <input id={`offer-discounted-${offer.key}`} className="form-control" type="number" min="0" step="0.01" value={offer.discounted_price} onChange={(event) => updateOffer(offer.key, "discounted_price", event.target.value)} />
                        </div>
                        <div className="col-6 col-md-1">
                          <label className="form-label" htmlFor={`offer-currency-${offer.key}`}>Moeda *</label>
                          <input id={`offer-currency-${offer.key}`} className="form-control" maxLength={3} value={offer.currency} onChange={(event) => updateOffer(offer.key, "currency", event.target.value.toUpperCase())} />
                        </div>
                        <div className="col-6 col-md-1 d-flex align-items-end">
                          <div className="form-check mb-2">
                            <input id={`offer-active-${offer.key}`} className="form-check-input" type="checkbox" checked={offer.is_active} onChange={(event) => updateOffer(offer.key, "is_active", event.target.checked)} />
                            <label className="form-check-label" htmlFor={`offer-active-${offer.key}`}>Ativa</label>
                          </div>
                        </div>
                        <div className="col-12 col-md-6">
                          <label className="form-label" htmlFor={`offer-url-${offer.key}`}>URL da oferta *</label>
                          <input id={`offer-url-${offer.key}`} className="form-control" type="url" value={offer.offer_url} onChange={(event) => updateOffer(offer.key, "offer_url", event.target.value)} />
                        </div>
                        <div className="col-12 col-md-6">
                          <label className="form-label" htmlFor={`offer-affiliate-${offer.key}`}>URL afiliada (opcional)</label>
                          <input id={`offer-affiliate-${offer.key}`} className="form-control" type="url" value={offer.affiliate_url} onChange={(event) => updateOffer(offer.key, "affiliate_url", event.target.value)} />
                        </div>
                        <div className="col-12 col-md-6">
                          <label className="form-label" htmlFor={`offer-expires-${offer.key}`}>Validade (opcional)</label>
                          <input id={`offer-expires-${offer.key}`} className="form-control" type="datetime-local" value={offer.expires_at} onChange={(event) => updateOffer(offer.key, "expires_at", event.target.value)} />
                        </div>
                        <div className="col-12 col-md-6 d-flex align-items-end text-muted">
                          {offer.original_price !== "" && offer.discounted_price !== "" && Number(offer.original_price) > 0
                            ? `Desconto calculado: ${Math.round((1 - Number(offer.discounted_price) / Number(offer.original_price)) * 10000) / 100}%`
                            : "O percentual será calculado quando houver preço original e preço com desconto."}
                        </div>
                      </div>
                    </fieldset>
                  ))}
                </section>
              </fieldset>

              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Cadastrar jogo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
