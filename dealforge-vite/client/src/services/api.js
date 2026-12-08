
import { supabase } from "../lib/supabaseClient";

const DEFAULT_SELECT = `
  id,
  title,
  slug,
  description,
  developer,
  publisher,
  release_date,
  cover_image_url,
  best_price,
  banner_image_url,
  metacritic_score,
  age_rating,
  trailer_url,
  is_active,
  created_at,
  updated_at,
  game_genres (
    id,
    game_id,
    genre_id,
    genres (
      id,
      name
    )
  ),
  game_platforms (
    id,
    game_id,
    platform_id,
    platforms (
      id,
      name,
      icon_url
    )
  ),
  offers (
    id,
    game_id,
    store_id,
    platform_id,
    original_price,
    discounted_price,
    discount_percentage,
    currency,
    offer_url,
    affiliate_url,
    is_active,
    expires_at,
    stores (
      id,
      name,
      slug,
      logo_url,
      website_url
    ),
    platforms (
      id,
      name,
      icon_url
    )
  ),
  reviews (
    id,
    source,
    score,
    review_count
  ),
  system_requirements (
    id,
    os,
    os_version,
    processor,
    memory,
    graphics_card,
    storage,
    additional_information,
    requirement_type
  )
`;

const SELECT_WITH_MULTIPLAYER = `${DEFAULT_SELECT.trim()},
  game_multiplayer (
    game_id,
    supports_online_coop,
    supports_local_coop,
    min_players,
    max_players,
    crossplay_status,
    crossplay_groups,
    notes,
    updated_at
  )`;

const OS_LABELS = {
  1: "Windows",
  2: "MacOS",
  3: "Linux",
  4: "SteamOS",
};

const REQUIREMENT_TYPE_LABELS = {
  1: "Minimum",
  2: "Recommended",
};

const ensureData = (data, error) => {
  if (error) {
    throw error;
  }

  return data ?? [];
};

const PROMO_CODE_SELECT = `
  id,
  code,
  max_uses,
  used_count,
  created_at,
  expires_at,
  discount_percentage,
  usage_conditions,
  game_id,
  created_by,
  is_active,
  games (
    id,
    title,
    slug
  ),
  promo_code_platforms (
    platforms (
      id,
      name,
      icon_url
    )
  ),
  promo_code_stores (
    stores (
      id,
      name,
      slug,
      logo_url,
      website_url
    )
  )
`;

const normalizePromoCode = (promo) => {
  const platforms =
    promo.promo_code_platforms
      ?.map((entry) => entry.platforms)
      .filter(Boolean) ?? [];

  const stores =
    promo.promo_code_stores
      ?.map((entry) => entry.stores)
      .filter(Boolean) ?? [];

  return {
    id: promo.id,
    code: promo.code,
    discount: `${promo.discount_percentage}% OFF`,
    discountPercentage: promo.discount_percentage,
    description: promo.games?.title ?? "Desconto promocional",

    platform: platforms.length
      ? platforms.map((p) => p.name).join(", ")
      : "Todas",

    platforms,
    stores,

    store: stores[0] ?? null,
    storeNames: stores.map((s) => s.name).join(", "),

    expiry: promo.expires_at,
    expiresAt: promo.expires_at,
    createdAt: promo.created_at,

    uses: promo.used_count,
    maxUses: promo.max_uses,

    isActive: promo.is_active,
    gameId: promo.game_id,
    game: promo.games ?? null,
    isGlobal: !promo.game_id,
    createdBy: promo.created_by,

    usageConditions: promo.usage_conditions,
  };
};

const fetchPromoCodes = async ({ createdBy = null } = {}) => {
  let query = supabase
    .from("promo_codes")
    .select(PROMO_CODE_SELECT)
    .order("created_at", { ascending: false });

  if (createdBy) {
    query = query.eq("created_by", createdBy);
  }

  const { data, error } = await query;
  return ensureData(data, error).map(normalizePromoCode);
};

const normalizeRelationIds = (values) =>
  [
    ...new Set(
      (Array.isArray(values) ? values : [])
        .map(Number)
        .filter((value) => Number.isInteger(value) && value > 0),
    ),
  ];

const getPromoRelationIds = (data = {}) => ({
  storeIds: normalizeRelationIds(data.store_ids ?? data.storeIds),
  platformIds: normalizeRelationIds(data.platform_ids ?? data.platformIds),
});

const buildPromoPayload = (data = {}, { includeOwner = false, userId } = {}) => {
  const gameId = data.game_id ?? data.gameId;
  const parsedGameId =
    gameId === null || gameId === undefined || gameId === ""
      ? null
      : Number(gameId);

  const payload = {
    code: String(data.code ?? "").trim().toUpperCase(),
    max_uses: Number(data.max_uses ?? data.maxUses),
    expires_at: data.expires_at ?? data.expiry ?? null,
    discount_percentage: Number(
      data.discount_percentage ?? data.discountPercentage,
    ),
    usage_conditions:
      String(data.usage_conditions ?? data.usageConditions ?? "").trim() || null,
    game_id: parsedGameId,
    is_active: data.is_active ?? data.isActive ?? true,
  };

  if (includeOwner) {
    payload.created_by = userId;
    payload.used_count = 0;
  }

  if (!payload.code) {
    throw new Error("Informe o código promocional.");
  }

  if (!Number.isInteger(payload.max_uses) || payload.max_uses < 1) {
    throw new Error("Informe uma quantidade máxima de usos válida.");
  }

  if (
    !Number.isFinite(payload.discount_percentage) ||
    payload.discount_percentage <= 0 ||
    payload.discount_percentage > 100
  ) {
    throw new Error("O desconto deve estar entre 1% e 100%.");
  }

  if (!payload.expires_at) {
    throw new Error("Informe a data de expiração.");
  }

  if (
    payload.game_id !== null &&
    (!Number.isInteger(payload.game_id) || payload.game_id <= 0)
  ) {
    throw new Error("O jogo selecionado é inválido.");
  }

  if (typeof payload.is_active !== "boolean") {
    throw new Error("O status do cupom é inválido.");
  }

  return payload;
};

const deletePromoRelations = async (promoId) => {
  const platformResult = await supabase
    .from("promo_code_platforms")
    .delete()
    .eq("promo_code_id", promoId);

  if (platformResult.error) {
    throw platformResult.error;
  }

  const storeResult = await supabase
    .from("promo_code_stores")
    .delete()
    .eq("promo_code_id", promoId);

  if (storeResult.error) {
    throw storeResult.error;
  }
};

// O Supabase Client não oferece transação entre tabelas. A gravação dos
// vínculos é feita em sequência e, se qualquer etapa falhar, o chamador
// compensa o estado já gravado. A mensagem final nunca afirma sucesso parcial.
const replacePromoRelations = async (promoId, { storeIds, platformIds }) => {
  await deletePromoRelations(promoId);

  if (platformIds.length > 0) {
    const { error: platformError } = await supabase
      .from("promo_code_platforms")
      .insert(
        platformIds.map((platformId) => ({
          promo_code_id: promoId,
          platform_id: platformId,
        })),
      );

    if (platformError) {
      throw new Error(
        `Não foi possível salvar as plataformas do cupom: ${platformError.message}`,
      );
    }
  }

  if (storeIds.length > 0) {
    const { error: storeError } = await supabase
      .from("promo_code_stores")
      .insert(
        storeIds.map((storeId) => ({
          promo_code_id: promoId,
          store_id: storeId,
        })),
      );

    if (storeError) {
      throw new Error(
        `Não foi possível salvar as lojas do cupom: ${storeError.message}`,
      );
    }
  }
};

const fetchPromoRelationIds = async (promoId) => {
  const [platformResult, storeResult] = await Promise.all([
    supabase
      .from("promo_code_platforms")
      .select("platform_id")
      .eq("promo_code_id", promoId),
    supabase
      .from("promo_code_stores")
      .select("store_id")
      .eq("promo_code_id", promoId),
  ]);

  if (platformResult.error) throw platformResult.error;
  if (storeResult.error) throw storeResult.error;

  return {
    platformIds: normalizeRelationIds(
      (platformResult.data ?? []).map((entry) => entry.platform_id),
    ),
    storeIds: normalizeRelationIds(
      (storeResult.data ?? []).map((entry) => entry.store_id),
    ),
  };
};

const PROMO_BASE_FIELDS =
  "code, max_uses, expires_at, discount_percentage, usage_conditions, game_id, is_active";

const nullableNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const offerPrice = (offer) =>
  nullableNumber(
    offer.discountedPrice ??
    offer.discounted_price ??
    offer.originalPrice ??
    offer.original_price
  );

const compareOffers = (left, right) => {
  const leftCurrency = String(left.currency || "").toUpperCase();
  const rightCurrency = String(right.currency || "").toUpperCase();
  if (leftCurrency !== rightCurrency) {
    if (leftCurrency === "BRL") return -1;
    if (rightCurrency === "BRL") return 1;
    return leftCurrency.localeCompare(rightCurrency);
  }
  return (offerPrice(left) ?? Number.POSITIVE_INFINITY) -
    (offerPrice(right) ?? Number.POSITIVE_INFINITY);
};

const normalizeOffer = (offer) => ({
  id: offer.id,
  gameId: offer.game_id,
  storeId: offer.store_id ?? offer.stores?.id ?? null,
  platformId: nullableNumber(offer.platform_id ?? offer.platforms?.id),
  platformName: offer.platforms?.name ?? null,
  originalPrice: nullableNumber(offer.original_price),
  discountedPrice: nullableNumber(offer.discounted_price),
  discountPercentage: nullableNumber(offer.discount_percentage),
  currency: String(offer.currency || "").toUpperCase(),
  offerUrl: offer.offer_url,
  affiliateUrl: offer.affiliate_url,
  isActive: offer.is_active !== false,
  expiresAt: offer.expires_at,
  store: offer.stores
    ? {
        id: offer.stores.id,
        name: offer.stores.name,
        slug: offer.stores.slug,
        logoUrl: offer.stores.logo_url,
        websiteUrl: offer.stores.website_url,
      }
    : null,
  offerPlatform: offer.platforms
    ? {
        id: offer.platforms.id,
        name: offer.platforms.name,
        iconUrl: offer.platforms.icon_url,
      }
    : null,
});

const normalizeGame = (game) => {
  const storedBestPrice = nullableNumber(game.best_price);
  const genreRelations = game.game_genres ?? [];
  const platformRelations = game.game_platforms ?? [];
  const genres = genreRelations
    .map((entry) => entry.genres?.name)
    .filter(Boolean);
  const platforms = platformRelations.reduce((accumulator, entry) => {
    const platform = entry.platforms;
    if (platform?.name) {
      accumulator[platform.name.toLowerCase()] = {
        id: platform.id,
        name: platform.name,
        icon_url: platform.icon_url,
      };
    }
    return accumulator;
  }, {});

  const multiplayerRelation = game.game_multiplayer;
  const multiplayerRow = Array.isArray(multiplayerRelation)
    ? multiplayerRelation[0] ?? null
    : multiplayerRelation ?? null;
  const multiplayer = multiplayerRow
    ? {
        gameId: multiplayerRow.game_id,
        supportsOnlineCoop: multiplayerRow.supports_online_coop === true,
        supportsLocalCoop: multiplayerRow.supports_local_coop === true,
        minPlayers: nullableNumber(multiplayerRow.min_players),
        maxPlayers: nullableNumber(multiplayerRow.max_players),
        crossplayStatus: multiplayerRow.crossplay_status ?? "unknown",
        crossplayGroups: Array.isArray(multiplayerRow.crossplay_groups)
          ? multiplayerRow.crossplay_groups
          : [],
        notes: multiplayerRow.notes ?? null,
        sourceReference: multiplayerRow.source_reference ?? null,
        updatedAt: multiplayerRow.updated_at ?? null,
      }
    : null;

  const allOffers = (game.offers ?? []).map(normalizeOffer);
  const activeOffers = allOffers
    .filter((offer) => {
      if (!offer.isActive) return false;
      if (!offer.expiresAt) return true;
      const expiresAt = new Date(offer.expiresAt).getTime();
      return Number.isFinite(expiresAt) && expiresAt > Date.now();
    })
    .sort(compareOffers);
  const bestOffer = activeOffers.find((offer) => offer.currency === "BRL") ?? null;

  const systemRequirements = (game.system_requirements ?? []).map((item) => {
    const osCode = Number(item.os);
    const requirementTypeCode = Number(item.requirement_type);
    return {
      id: item.id,
      osCode,
      osKey: ({ 1: "windows", 2: "macos", 3: "linux", 4: "steamos" })[osCode] ?? "unknown",
      os: OS_LABELS[osCode] ?? "Unknown",
      osVersion: item.os_version,
      processor: item.processor,
      memory: item.memory,
      graphicsCard: item.graphics_card,
      storage: item.storage,
      additionalInformation: item.additional_information,
      requirementTypeCode,
      requirementType: REQUIREMENT_TYPE_LABELS[requirementTypeCode] ?? "Unknown",
    };
  });

  const requirementsByOs = systemRequirements.reduce((result, requirement) => {
    if (!result[requirement.osKey]) result[requirement.osKey] = {};
    result[requirement.osKey][requirement.requirementTypeCode === 2 ? "recommended" : "minimum"] = requirement;
    return result;
  }, {});

  const normalizedBestPrice = bestOffer
    ? {
        value: offerPrice(bestOffer),
        originalValue: bestOffer.originalPrice,
        discount: bestOffer.discountPercentage,
        store: bestOffer.store,
        platform: bestOffer.store?.name ?? null,
        platformId: bestOffer.platformId,
        platformName: bestOffer.platformName,
        url: bestOffer.offerUrl,
        affiliateUrl: bestOffer.affiliateUrl,
        currency: bestOffer.currency,
      }
    : null;

  const legacyMinimumRequirement =
    systemRequirements.find((item) => item.requirementTypeCode === 1) ??
    systemRequirements[0] ??
    null;

  return {
    id: game.id,
    title: game.title,
    name: game.title,
    slug: game.slug,
    developer: game.developer,
    publisher: game.publisher,
    description: game.description,
    release_date: game.release_date,
    cover_image_url: game.cover_image_url,
    coverImage: game.cover_image_url,
    banner_image_url: game.banner_image_url,
    bannerImage: game.banner_image_url,
    metacritic_score: nullableNumber(game.metacritic_score),
    rating: nullableNumber(game.metacritic_score),
    age_rating: game.age_rating,
    ageRating: game.age_rating,
    trailer_url: game.trailer_url,
    trailerUrl: game.trailer_url,
    is_active: game.is_active !== false,
    isActive: game.is_active !== false,
    createdAt: game.created_at,
    updatedAt: game.updated_at,
    genre: genres,
    genreIds: genreRelations.map((entry) => Number(entry.genre_id ?? entry.genres?.id)).filter(Number.isFinite),
    platformIds: platformRelations.map((entry) => Number(entry.platform_id ?? entry.platforms?.id)).filter(Number.isFinite),
    platforms,
    multiplayer,
    offers: activeOffers,
    allOffers,
    adminOffers: allOffers,
    best_price: bestOffer
  ? offerPrice(bestOffer)
  : storedBestPrice > 0
    ? storedBestPrice
    : null,
    bestPrice: normalizedBestPrice,
    systemRequirements,
    requirementsByOs,
    sysReqs: legacyMinimumRequirement
      ? {
          os: legacyMinimumRequirement.os,
          osVersion: legacyMinimumRequirement.osVersion,
          cpu: legacyMinimumRequirement.processor,
          ram: legacyMinimumRequirement.memory,
          gpu: legacyMinimumRequirement.graphicsCard,
          storage: legacyMinimumRequirement.storage,
          additionalInfo: legacyMinimumRequirement.additionalInformation,
          requirementType: legacyMinimumRequirement.requirementType,
        }
      : null,
    reviews: game.reviews ?? [],
    isFeatured: activeOffers.length > 0,
    isOnSale: activeOffers.some((offer) => (offer.discountPercentage ?? 0) > 0),
  };
};

export const api = {
  getGenres: async () => {
    const { data, error } = await supabase
      .from("genres")
      .select("id, name")
      .order("name", { ascending: true });

    return ensureData(data, error);
  },

  getPlatforms: async () => {
    const { data, error } = await supabase
      .from("platforms")
      .select("id, name, icon_url")
      .order("name", { ascending: true });

    return ensureData(data, error);
  },

  saveGame: async (gameData) => {
    const requirements = (gameData.systemRequirements ?? []).map((item) => ({
      id: item.id ?? null,
      os: Number(item.os),
      requirement_type: Number(item.requirement_type),
      os_version: item.os_version ?? "",
      processor: item.processor ?? "",
      memory: item.memory ?? "",
      graphics_card: item.graphics_card ?? "",
      storage: item.storage ?? "",
      additional_information: item.additional_information ?? "",
    }));
    const offers = (gameData.offers ?? []).map((offer) => ({
      id: offer.id ?? null,
      store_id: Number(offer.store_id),
      platform_id: nullableNumber(offer.platform_id ?? offer.platformId),
      original_price: offer.original_price,
      discounted_price: offer.discounted_price === "" ? null : offer.discounted_price,
      currency: String(offer.currency || "BRL").trim().toUpperCase(),
      offer_url: offer.offer_url,
      affiliate_url: offer.affiliate_url || null,
      is_active: offer.is_active !== false,
      expires_at: offer.expires_at || null,
    }));
    const multiplayer = gameData.multiplayer
      ? {
          supports_online_coop: gameData.multiplayer.supports_online_coop === true,
          supports_local_coop: gameData.multiplayer.supports_local_coop === true,
          min_players: Number(gameData.multiplayer.min_players),
          max_players: Number(gameData.multiplayer.max_players),
          crossplay_status: gameData.multiplayer.crossplay_status,
          crossplay_groups: (gameData.multiplayer.crossplay_groups ?? []).map((group) => group.map(Number)),
          notes: gameData.multiplayer.notes || null,
          source_reference: gameData.multiplayer.source_reference || null,
        }
      : null;
    const game = {
      title: String(gameData.title ?? "").trim(),
      slug: String(gameData.slug ?? "").trim(),
      description: String(gameData.description ?? ""),
      developer: String(gameData.developer ?? "").trim(),
      publisher: String(gameData.publisher ?? "").trim(),
      release_date: gameData.release_date,
      cover_image_url: String(gameData.cover_image_url ?? "").trim(),
      banner_image_url: String(gameData.banner_image_url ?? "").trim(),
      metacritic_score: gameData.metacritic_score === "" ? null : gameData.metacritic_score,
      age_rating: gameData.age_rating || null,
      trailer_url: gameData.trailer_url || null,
      is_active: gameData.is_active !== false,
    };
    const { data, error } = await supabase.rpc("admin_save_game_with_multiplayer", {
      p_game_id: gameData.id ?? null,
      p_game: game,
      p_genre_ids: [...new Set((gameData.genreIds ?? []).map(Number))],
      p_platform_ids: [...new Set((gameData.platformIds ?? []).map(Number))],
      p_system_requirements: requirements,
      p_offers: offers,
      p_multiplayer: multiplayer,
    });

    if (error) throw error;
    return data;
  },

  createGame: async (gameData) => api.saveGame({ ...gameData, id: null }),

  updateGame: async (gameData) => api.saveGame(gameData),

  setGameActive: async (gameId, isActive) => {
    const { error } = await supabase.rpc("admin_set_game_active", {
      p_game_id: gameId,
      p_is_active: isActive,
    });
    if (error) throw error;
  },

  getGames: async () => {
    const { data, error } = await supabase
      .from("games")
      .select(DEFAULT_SELECT)
      .eq("is_active", true)
      .order("updated_at", { ascending: false });

    const listaNormalizada = ensureData(data, error).map(normalizeGame);

    return {
      data: listaNormalizada,
      total: listaNormalizada.length,
    };
  },

  getCoopGames: async () => {
    const { data, error } = await supabase
      .from("games")
      .select(SELECT_WITH_MULTIPLAYER)
      .eq("is_active", true)
      .order("updated_at", { ascending: false });
    return ensureData(data, error).map(normalizeGame);
  },

  getAdminGames: async () => {
    const [gamesResult, multiplayerResult] = await Promise.all([
      supabase
        .from("games")
        .select(SELECT_WITH_MULTIPLAYER)
        .order("updated_at", { ascending: false }),
      supabase.rpc("admin_list_game_multiplayer"),
    ]);
    const games = ensureData(gamesResult.data, gamesResult.error);
    const multiplayerByGame = new Map(
      ensureData(multiplayerResult.data, multiplayerResult.error)
        .map((item) => [String(item.game_id), item]),
    );

    return games.map((game) => {
      const metadata = multiplayerByGame.get(String(game.id));
      if (!metadata) return normalizeGame(game);
      const relation = Array.isArray(game.game_multiplayer)
        ? game.game_multiplayer[0] ?? {}
        : game.game_multiplayer ?? {};
      return normalizeGame({
        ...game,
        game_multiplayer: { ...relation, ...metadata },
      });
    });
  },

  getGameById: async (id) => {
    const { data, error } = await supabase
      .from("games")
      .select(DEFAULT_SELECT)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      throw new Error("Game not found");
    }

    return normalizeGame(data);
  },

  // PROMO CODES

  getPromoCodes: async () => fetchPromoCodes(),

  getMyPromoCodes: async () => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      throw error;
    }

    if (!user) {
      throw new Error("Sua sessão expirou. Entre novamente para continuar.");
    }

    return fetchPromoCodes({ createdBy: user.id });
  },

  // LEGACY OFFERS
  // Mantido para não afetar funcionalidades antigas.

  Codes: async () => {
    const { data, error } = await supabase
      .from("offers")
      .select(`
        id,
        original_price,
        discounted_price,
        discount_percentage,
        currency,
        offer_url,
        affiliate_url,
        is_active,
        expires_at,
        created_at,
        updated_at,
        games (
          id,
          title,
          slug
        ),
        stores (
          id,
          name,
          slug,
          logo_url,
          website_url
        )
      `)
      .order("created_at", { ascending: false });

    const offers = ensureData(data, error);

    return offers.map((offer) => ({
      id: offer.id,
      code: offer.games?.slug?.toUpperCase?.() || offer.id,
      discount: `${offer.discount_percentage}% OFF`,
      description: offer.games?.title ?? "",
      platform: offer.stores?.name ?? "Todas",
      expiry: offer.expires_at,
      uses: 0,
      maxUses: 0,
      isActive: offer.is_active,
      partnerId: offer.stores?.id ?? null,
      gameId: offer.games?.id ?? null,
      originalPrice: offer.original_price,
      discountedPrice: offer.discounted_price,
      currency: offer.currency,
      offerUrl: offer.offer_url,
      affiliateUrl: offer.affiliate_url,

      store: offer.stores
        ? {
            id: offer.stores.id,
            name: offer.stores.name,
            slug: offer.stores.slug,
            logoUrl: offer.stores.logo_url,
            websiteUrl: offer.stores.website_url,
          }
        : null,
    }));
  },

  createPromoCode: async (data) => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      throw userError;
    }

    if (!user) {
      throw new Error("Você precisa estar autenticado.");
    }

    const { storeIds, platformIds } = getPromoRelationIds(data);
    const payload = buildPromoPayload(data, {
      includeOwner: true,
      userId: user.id,
    });

    if (storeIds.length === 0) {
      throw new Error("Selecione pelo menos uma loja válida.");
    }

    const { data: createdPromo, error } = await supabase
      .from("promo_codes")
      .insert(payload)
      .select("id")
      .single();

    if (error) {
      throw error;
    }

    try {
      await replacePromoRelations(createdPromo.id, { storeIds, platformIds });
    } catch (relationError) {
      const { error: cleanupError } = await supabase
        .from("promo_codes")
        .delete()
        .eq("id", createdPromo.id);

      if (cleanupError) {
        throw new Error(
          `Os vínculos do cupom não foram salvos e a remoção automática também falhou. Verifique o cupom "${payload.code}" antes de tentar novamente. Detalhe: ${relationError.message}`,
          { cause: relationError },
        );
      }

      throw new Error(
        `O cupom não foi criado porque os vínculos com lojas/plataformas falharam. Nenhum cupom parcial foi mantido. Detalhe: ${relationError.message}`,
        { cause: relationError },
      );
    }

    return createdPromo;
  },

  updatePromoCode: async (promoId, data) => {
    const id = Number(promoId);

    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Cupom inválido.");
    }

    const { storeIds, platformIds } = getPromoRelationIds(data);
    const payload = buildPromoPayload(data);

    if (storeIds.length === 0) {
      throw new Error("Selecione pelo menos uma loja válida.");
    }

    const { data: previous, error: previousError } = await supabase
      .from("promo_codes")
      .select(PROMO_BASE_FIELDS)
      .eq("id", id)
      .single();

    if (previousError) {
      throw previousError;
    }

    const previousRelations = await fetchPromoRelationIds(id);

    const { data: updatedPromo, error: updateError } = await supabase
      .from("promo_codes")
      .update(payload)
      .eq("id", id)
      .select("id")
      .single();

    if (updateError) {
      throw updateError;
    }

    try {
      await replacePromoRelations(id, { storeIds, platformIds });
    } catch (relationError) {
      let rollbackFailed = false;

      try {
        await supabase.from("promo_codes").update(previous).eq("id", id);
        await replacePromoRelations(id, previousRelations);
      } catch (rollbackError) {
        rollbackFailed = true;
        console.error("Falha ao restaurar o cupom após erro:", rollbackError);
      }

      throw new Error(
        rollbackFailed
          ? `O cupom "${payload.code}" foi alterado, mas os vínculos não foram salvos e a restauração automática falhou. Revise o cupom antes de tentar novamente. Detalhe: ${relationError.message}`
          : `A alteração do cupom "${payload.code}" foi desfeita porque os vínculos com lojas/plataformas falharam. Detalhe: ${relationError.message}`,
        { cause: relationError },
      );
    }

    return updatedPromo;
  },

  deletePromoCode: async (promoId) => {
    const id = Number(promoId);

    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Cupom inválido.");
    }

    const { error } = await supabase.from("promo_codes").delete().eq("id", id);

    if (!error) {
      return id;
    }

    // Se o banco não usar ON DELETE CASCADE nos vínculos, remove-os e tenta
    // novamente. A policy de exclusão dos vínculos espelha a do cupom pai.
    if (error.code !== "23503") {
      throw error;
    }

    try {
      await deletePromoRelations(id);
    } catch (relationError) {
      throw new Error(
        `Não foi possível remover os vínculos do cupom: ${relationError.message}`,
        { cause: relationError },
      );
    }

    const { error: retryError } = await supabase
      .from("promo_codes")
      .delete()
      .eq("id", id);

    if (retryError) {
      throw retryError;
    }

    return id;
  },

  getStores: async () => {
    const { data, error } = await supabase
      .from("stores")
      .select("id, name, slug, logo_url, website_url, created_at, updated_at")
      .order("name", { ascending: true });

    const stores = ensureData(data, error);

    return stores.map((store) => ({
      id: Number(store.id),
      name: store.name,
      slug: store.slug,
      logo_url: store.logo_url,
      logoUrl: store.logo_url,
      website_url: store.website_url,
      websiteUrl: store.website_url,
      created_at: store.created_at,
      createdAt: store.created_at,
      updated_at: store.updated_at,
      updatedAt: store.updated_at,
    }));
  },

  getAdminStores: async () => {
    const { data, error } = await supabase.rpc("admin_list_stores");
    const stores = ensureData(data, error);
    return stores.map((store) => ({
      ...store,
      id: Number(store.id),
      logoUrl: store.logo_url,
      websiteUrl: store.website_url,
      stats: {
        totalOffers: Number(store.total_offers ?? 0),
        activeOffers: Number(store.active_offers ?? 0),
        distinctGames: Number(store.distinct_games ?? 0),
      },
    }));
  },

  getAdminStoreStats: async (storeId) => {
    const { data, error } = await supabase.rpc("admin_store_stats", {
      p_store_id: storeId,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return {
      totalOffers: Number(row?.total_offers ?? 0),
      activeOffers: Number(row?.active_offers ?? 0),
      distinctGames: Number(row?.distinct_games ?? 0),
    };
  },

  saveStore: async (store) => {
    const { data, error } = await supabase.rpc("admin_save_store", {
      p_store_id: store.id ?? null,
      p_name: store.name,
      p_slug: store.slug,
      p_logo_url: store.logo_url,
      p_website_url: store.website_url,
    });
    if (error) throw error;
    return data;
  },

  // Compatibilidade legada: parceiros comerciais não existem neste modelo;
  // o método retorna apenas os registros reais da tabela stores.
  getPartners: async () => api.getStores(),

  getAdminData: async () => {
    const queries = {
      games: supabase
        .from("games")
        .select(`
          id,
          title,
          is_active,
          created_at,
          game_platforms (
            platform_id,
            platforms (
              id,
              name
            )
          )
        `)
        .order("created_at", { ascending: false }),

      offers: supabase
        .from("offers")
        .select(`
          id,
          game_id,
          store_id,
          original_price,
          discounted_price,
          discount_percentage,
          currency,
          is_active,
          expires_at,
          created_at,
          games (
            id,
            title
          ),
          stores (
            id,
            name
          )
        `)
        .order("created_at", { ascending: false }),

      profiles: supabase
        .from("profiles")
        .select("id, first_name, last_name, role, created_at")
        .order("created_at", { ascending: false }),

      stores: supabase
        .from("stores")
        .select("id, name")
        .order("name", { ascending: true }),

      promoCodes: supabase
        .from("promo_codes")
        .select(`
          id,
          code,
          game_id,
          discount_percentage,
          used_count,
          max_uses,
          is_active,
          expires_at,
          created_at,
          games (
            id,
            title
          )
        `)
        .order("created_at", { ascending: false }),
    };

    const entries = await Promise.all(
      Object.entries(queries).map(async ([key, query]) => {
        const { data, error } = await query;

        if (error) {
          return [
            key,
            {
              data: null,
              error: error.message || "Falha ao consultar o banco.",
            },
          ];
        }

        return [key, { data: data ?? [], error: null }];
      }),
    );

    const datasets = {};
    const errors = {};

    for (const [key, result] of entries) {
      datasets[key] = result.data;

      if (result.error) {
        errors[key] = result.error;
      }
    }

    return {
      ...datasets,
      errors,
      fetchedAt: new Date().toISOString(),
    };
  },

  login: async () => {
    throw new Error("Use AuthContext.signIn for Supabase auth");
  },

  register: async () => {
    throw new Error("Use AuthContext.signUp for Supabase auth");
  },
};
