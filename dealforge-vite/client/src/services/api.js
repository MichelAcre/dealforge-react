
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
    genres (
      id,
      name
    )
  ),
  game_platforms (
    platforms (
      id,
      name,
      icon_url
    )
  ),
  offers (
    id,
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

const normalizeGame = (game) => {
  const genres =
    game.game_genres?.map((entry) => entry.genres?.name).filter(Boolean) ?? [];

  const platforms =
    game.game_platforms?.reduce((accumulator, entry) => {
      const platform = entry.platforms;

      if (platform?.name) {
        accumulator[platform.name.toLowerCase()] = {
          id: platform.id,
          name: platform.name,
          icon_url: platform.icon_url,
        };
      }

      return accumulator;
    }, {}) ?? {};

  const offers = game.offers ?? [];
  const activeOffers = offers.filter((offer) => offer.is_active !== false);

  const sortedOffers = [...activeOffers].sort(
    (left, right) => left.discounted_price - right.discounted_price
  );

  const bestOffer = sortedOffers[0] ?? null;

  return {
    id: game.id,
    title: game.title,
    name: game.title,
    slug: game.slug,
    developer: game.developer,
    publisher: game.publisher,
    description: game.description,
    coverImage: game.cover_image_url,
    best_price: game.best_price,
    bannerImage: game.banner_image_url,
    rating: game.metacritic_score,
    ageRating: game.age_rating,
    trailerUrl: game.trailer_url,
    isActive: game.is_active,
    createdAt: game.created_at,
    updatedAt: game.updated_at,
    genre: genres,
    platforms,

    offers: activeOffers.map((offer) => ({
      id: offer.id,
      originalPrice: offer.original_price,
      discountedPrice: offer.discounted_price,
      discountPercentage: offer.discount_percentage,
      currency: offer.currency,
      offerUrl: offer.offer_url,
      affiliateUrl: offer.affiliate_url,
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
    })),

    bestPrice: bestOffer
      ? {
          value: bestOffer.discounted_price,
          originalValue: bestOffer.original_price,
          discount: bestOffer.discount_percentage,
          platform: bestOffer.stores?.name ?? null,
          store: bestOffer.stores
            ? {
                id: bestOffer.stores.id,
                name: bestOffer.stores.name,
                slug: bestOffer.stores.slug,
                logoUrl: bestOffer.stores.logo_url,
                websiteUrl: bestOffer.stores.website_url,
              }
            : null,
          url: bestOffer.offer_url,
          affiliateUrl: bestOffer.affiliate_url,
          currency: bestOffer.currency,
        }
      : null,

    reviews: game.reviews ?? [],

    sysReqs: game.system_requirements?.[0]
      ? {
          os: OS_LABELS[game.system_requirements[0].os] ?? "Unknown",
          osVersion: game.system_requirements[0].os_version,
          cpu: game.system_requirements[0].processor,
          ram: game.system_requirements[0].memory,
          gpu: game.system_requirements[0].graphics_card,
          storage: game.system_requirements[0].storage,
          additionalInfo:
            game.system_requirements[0].additional_information,
          requirementType:
            REQUIREMENT_TYPE_LABELS[
              game.system_requirements[0].requirement_type
            ] ?? "Unknown",
        }
      : null,

    isFeatured: activeOffers.length > 0,
    isOnSale: activeOffers.some(
      (offer) => offer.discount_percentage > 0
    ),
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

  createGame: async (gameData) => {
    const payload = {
      title: gameData.title,
      slug: gameData.slug,
      description: gameData.description,
      developer: gameData.developer,
      publisher: gameData.publisher,
      release_date: gameData.release_date,
      cover_image_url: gameData.cover_image_url,
      banner_image_url: gameData.banner_image_url,
      metacritic_score: Number(gameData.metacritic_score) || 0,
      age_rating: gameData.age_rating,
      trailer_url: gameData.trailer_url,
      is_active: true,
      best_price: Number(gameData.best_price) || 0,
    };

    console.log("Payload:", payload);

    const { data, error } = await supabase
      .from("games")
      .insert(payload);

    if (error) {
      throw error;
    }

    return data;
  },

  getGames: async () => {
    const { data, error } = await supabase
      .from("games")
      .select(DEFAULT_SELECT)
      .eq("is_active", true)
      .order("updated_at", { ascending: false });

    const listaNormalizada = ensureData(data, error).map(normalizeGame);

    console.log("SUPABASE DATA NORMALIZADO:", listaNormalizada);

    return {
      data: listaNormalizada,
      total: listaNormalizada.length,
    };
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

  getPromoCodes: async () => {
    const { data, error } = await supabase
      .from("promo_codes")
      .select(`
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
      `)
      .order("created_at", { ascending: false });

    const promoCodes = ensureData(data, error);

    return promoCodes.map((promo) => {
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
        createdBy: promo.created_by,

        usageConditions: promo.usage_conditions,
      };
    });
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
    // Identificar o usuário autenticado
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

    const storeIds = (
      data.store_ids ??
      data.storeIds ??
      []
    ).map(Number);

    const platformIds = (
      data.platform_ids ??
      data.platformIds ??
      []
    ).map(Number);

    const payload = {
      code: String(data.code ?? "").trim().toUpperCase(),
      max_uses: Number(data.max_uses ?? data.maxUses),
      used_count: 0,
      expires_at: data.expires_at ?? data.expiry,
      discount_percentage: Number(
        data.discount_percentage ?? data.discountPercentage
      ),
      usage_conditions: data.usage_conditions ?? data.usageConditions ?? null,
      game_id: data.game_id || data.gameId || null,
      created_by: user.id,
      is_active: true,
    };

    if (!payload.code) {
      throw new Error("Informe o código promocional.");
    }

    if (!Number.isInteger(payload.max_uses) || payload.max_uses < 1) {
      throw new Error(
        "Informe uma quantidade máxima de usos válida."
      );
    }

    if (
      !Number.isFinite(payload.discount_percentage) ||
      payload.discount_percentage <= 0 ||
      payload.discount_percentage > 100
    ) {
      throw new Error(
        "O desconto deve estar entre 1% e 100%."
      );
    }

    if (!payload.expires_at) {
      throw new Error("Informe a data de expiração.");
    }

    if (!payload.game_id) {
      throw new Error("Selecione um jogo.");
    }

    if (storeIds.length === 0 || storeIds.some((id) => !Number.isInteger(id))) {
      throw new Error("Selecione pelo menos uma loja válida.");
    }

    // Criar o cupom
    const { data: createdPromo, error } = await supabase
      .from("promo_codes")
      .insert(payload)
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Relacionar plataformas, quando selecionadas
    if (platformIds.length > 0) {
      const platformRelations = platformIds.map((platformId) => ({
        promo_code_id: createdPromo.id,
        platform_id: platformId,
      }));

      const { error: platformError } = await supabase
        .from("promo_code_platforms")
        .insert(platformRelations);

      if (platformError) {
        throw platformError;
      }
    }

    // Relacionar lojas
    const storeRelations = storeIds.map((storeId) => ({
      promo_code_id: createdPromo.id,
      store_id: storeId,
    }));

    const { error: storeError } = await supabase
      .from("promo_code_stores")
      .insert(storeRelations);

    if (storeError) {
      throw storeError;
    }

    return createdPromo;
  },

  getUsers: async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, first_name, last_name, profile_image_url, created_at, updated_at, role"
      )
      .order("created_at", { ascending: false });

    const profiles = ensureData(data, error);

    return profiles.map((profile) => ({
      id: profile.id,
      name: `${profile.first_name || ""} ${profile.last_name || ""}`.trim(),
      email: null,
      role: profile.role,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
      status: "active",
      points: null,
      avatar: profile.profile_image_url,
      first_name: profile.first_name,
      last_name: profile.last_name,
      profile_image_url: profile.profile_image_url,
    }));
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
      createdAt: store.created_at,
    }));
  },

  getPartners: async () => {
    const { data, error } = await supabase
      .from("stores")
      .select("id, name, slug, logo_url, website_url, created_at, updated_at")
      .order("created_at", { ascending: false });

    const stores = ensureData(data, error);

    return stores.map((store) => ({
      id: store.id,
      name: store.name,
      category: store.slug,
      logo: store.name?.[0]?.toUpperCase?.() || "?",
      color: "#2d2d2d",
      logoColor: "white",
      discount: "—",
      activeDeals: 0,
      commissionRate: 0,
      status: "active",
      joinedAt: store.created_at,
      websiteUrl: store.website_url,
      logoUrl: store.logo_url,
      slug: store.slug,
    }));
  },

  getStats: async () => {
    const [
      gamesResult,
      offersResult,
      profilesResult,
      storesResult,
    ] = await Promise.all([
      supabase
        .from("games")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),

      supabase
        .from("offers")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),

      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true }),

      supabase
        .from("stores")
        .select("id", { count: "exact", head: true }),
    ]);

    const firstError = [
      gamesResult.error,
      offersResult.error,
      profilesResult.error,
      storesResult.error,
    ].find(Boolean);

    if (firstError) {
      throw firstError;
    }

    return {
      totalGames: gamesResult.count ?? 0,
      activePromotions: offersResult.count ?? 0,
      totalUsers: profilesResult.count ?? 0,
      totalPartners: storesResult.count ?? 0,
      monthlyRevenue: 0,
      topPlatform: "Supabase",
      avgDiscount: 0,
      codesGenerated: offersResult.count ?? 0,
    };
  },

  login: async () => {
    throw new Error("Use AuthContext.signIn for Supabase auth");
  },

  register: async () => {
    throw new Error("Use AuthContext.signUp for Supabase auth");
  },
};
