const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getDateValue = (value) => {
  if (!value) return null;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
};

export const OFFER_STATUS = {
  ACTIVE: "active",
  EXPIRED: "expired",
  INACTIVE: "inactive",
  INVALID_DATE: "invalid_date",
  UNKNOWN: "unknown",
};

export const getOfferStatus = (offer, now = Date.now()) => {
  const activeFlag = offer?.isActive ?? offer?.is_active;
  if (activeFlag === false) return OFFER_STATUS.INACTIVE;
  if (activeFlag !== true) return OFFER_STATUS.UNKNOWN;

  const expiresAt = offer?.expiresAt ?? offer?.expires_at;
  if (!expiresAt) return OFFER_STATUS.ACTIVE;

  const expiration = getDateValue(expiresAt);
  if (expiration === null) return OFFER_STATUS.INVALID_DATE;

  return expiration <= now ? OFFER_STATUS.EXPIRED : OFFER_STATUS.ACTIVE;
};

export const summarizeGames = (games) => {
  const summary = { total: 0, active: 0, inactive: 0, unknown: 0 };
  for (const game of Array.isArray(games) ? games : []) {
    summary.total += 1;
    const activeFlag = game?.isActive ?? game?.is_active;
    if (activeFlag === true) summary.active += 1;
    else if (activeFlag === false) summary.inactive += 1;
    else summary.unknown += 1;
  }
  return summary;
};

export const summarizeOffers = (offers, now = Date.now()) => {
  const summary = {
    total: 0,
    active: 0,
    expired: 0,
    inactive: 0,
    invalidDate: 0,
    unknown: 0,
  };

  for (const offer of Array.isArray(offers) ? offers : []) {
    summary.total += 1;
    switch (getOfferStatus(offer, now)) {
      case OFFER_STATUS.ACTIVE:
        summary.active += 1;
        break;
      case OFFER_STATUS.EXPIRED:
        summary.expired += 1;
        break;
      case OFFER_STATUS.INACTIVE:
        summary.inactive += 1;
        break;
      case OFFER_STATUS.INVALID_DATE:
        summary.invalidDate += 1;
        break;
      case OFFER_STATUS.UNKNOWN:
        summary.unknown += 1;
        break;
      default:
        break;
    }
  }

  return summary;
};

export const averageDiscount = (offers, now = Date.now()) => {
  const values = (Array.isArray(offers) ? offers : [])
    .filter((offer) => getOfferStatus(offer, now) === OFFER_STATUS.ACTIVE)
    .map((offer) => toNumber(offer?.discountPercentage ?? offer?.discount_percentage))
    .filter((value) => value !== null && value >= 0 && value <= 100);

  if (values.length === 0) {
    return { average: null, sampleSize: 0 };
  }

  const total = values.reduce((sum, value) => sum + value, 0);
  return { average: total / values.length, sampleSize: values.length };
};

const getStoreName = (offer) =>
  offer?.store?.name ??
  offer?.stores?.name ??
  (Array.isArray(offer?.stores) ? offer.stores[0]?.name : null) ??
  "Loja não informada";

const getStoreId = (offer) =>
  offer?.storeId ?? offer?.store_id ??
  offer?.store?.id ??
  offer?.stores?.id ??
  (Array.isArray(offer?.stores) ? offer.stores[0]?.id : null) ??
  null;

export const aggregateTopStores = (offers, now = Date.now(), limit = 6) => {
  const stores = new Map();

  for (const offer of Array.isArray(offers) ? offers : []) {
    if (getOfferStatus(offer, now) !== OFFER_STATUS.ACTIVE) continue;

    const storeId = getStoreId(offer);
    const storeName = getStoreName(offer);
    const key = storeId !== null && storeId !== undefined ? `id:${storeId}` : `name:${storeName}`;
    const current = stores.get(key) ?? {
      storeId,
      storeName,
      activeOffers: 0,
      games: new Set(),
    };

    current.activeOffers += 1;
    const gameId = offer?.gameId ?? offer?.game_id ?? offer?.games?.id;
    if (gameId !== null && gameId !== undefined) current.games.add(String(gameId));
    stores.set(key, current);
  }

  return [...stores.values()]
    .map(({ games, ...store }) => ({ ...store, distinctGames: games.size }))
    .sort((left, right) =>
      right.activeOffers - left.activeOffers ||
      left.storeName.localeCompare(right.storeName, "pt-BR"))
    .slice(0, limit);
};

export const aggregatePlatformDistribution = (rows) => {
  const platforms = new Map();
  const activeGames = new Set();

  for (const row of Array.isArray(rows) ? rows : []) {
    const gameActive = row?.gameActive ?? row?.games?.is_active ?? row?.games?.isActive;
    if (gameActive !== true) continue;

    const gameId = row?.gameId ?? row?.game_id;
    if (gameId === null || gameId === undefined) continue;
    activeGames.add(String(gameId));

    const platform = row?.platform ?? row?.platforms ?? null;
    const platformId = row?.platformId ?? row?.platform_id ?? platform?.id ?? null;
    const platformName = row?.platformName ?? platform?.name ?? null;
    if (!platformName) continue;

    const key = platformId !== null && platformId !== undefined ? `id:${platformId}` : `name:${platformName}`;
    const current = platforms.get(key) ?? {
      platformId,
      platformName,
      games: new Set(),
    };
    current.games.add(String(gameId));
    platforms.set(key, current);
  }

  const totalActiveGames = activeGames.size;

  return [...platforms.values()]
    .map(({ games, ...platform }) => ({
      ...platform,
      gameCount: games.size,
      percentage: totalActiveGames > 0 ? (games.size / totalActiveGames) * 100 : 0,
    }))
    .sort((left, right) =>
      right.gameCount - left.gameCount ||
      left.platformName.localeCompare(right.platformName, "pt-BR"));
};

const profileName = (profile) => {
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim();
  return fullName || profile?.name || "Perfil sem nome";
};

export const buildRecentActivity = ({
  games = null,
  offers = null,
  promos = null,
  profiles = null,
} = {}, limit = 8) => {
  const items = [];

  for (const game of Array.isArray(games) ? games : []) {
    const date = game?.createdAt ?? game?.created_at;
    if (!date) continue;
    const activeFlag = game?.is_active ?? game?.isActive;
    items.push({
      type: "game",
      title: `Jogo cadastrado: ${game?.title ?? "Sem título"}`,
      detail:
        activeFlag === true
          ? "Ativo no catálogo"
          : activeFlag === false
            ? "Inativo no catálogo"
            : "Status não informado",
      date,
    });
  }

  for (const offer of Array.isArray(offers) ? offers : []) {
    const date = offer?.createdAt ?? offer?.created_at;
    if (!date) continue;
    items.push({
      type: "offer",
      title: `Oferta cadastrada: ${offer?.games?.title ?? offer?.game?.title ?? "Jogo não informado"}`,
      detail: `Loja: ${getStoreName(offer)}`,
      date,
    });
  }

  for (const promo of Array.isArray(promos) ? promos : []) {
    const date = promo?.createdAt ?? promo?.created_at;
    if (!date) continue;
    items.push({
      type: "promo",
      title: `Cupom criado: ${promo?.code ?? "Sem código"}`,
      detail: `${toNumber(promo?.discount_percentage ?? promo?.discountPercentage) ?? "—"}% de desconto`,
      date,
    });
  }

  for (const profile of Array.isArray(profiles) ? profiles : []) {
    const date = profile?.createdAt ?? profile?.created_at;
    if (!date) continue;
    items.push({
      type: "profile",
      title: `Novo perfil: ${profileName(profile)}`,
      detail: "Perfil criado na plataforma",
      date,
    });
  }

  return items
    .filter((item) => getDateValue(item.date) !== null)
    .sort((left, right) => getDateValue(right.date) - getDateValue(left.date))
    .slice(0, limit);
};
