import { flattenGamePlatforms } from "./adminDashboard.js";
import {
  aggregatePlatformDistribution,
  getOfferStatus,
  OFFER_STATUS,
} from "./dashboardMetrics.js";
import { getPromoStatus, getPromoStatusLabel } from "./promoCodeUtils.js";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
} from "./formatting.js";

const OFFER_STATUS_LABELS = {
  [OFFER_STATUS.ACTIVE]: "Ativa",
  [OFFER_STATUS.EXPIRED]: "Expirada",
  [OFFER_STATUS.INACTIVE]: "Inativa",
  [OFFER_STATUS.INVALID_DATE]: "Validade inválida",
  [OFFER_STATUS.UNKNOWN]: "Status desconhecido",
};

const toNullableNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getGameTitle = (game) => game?.title ?? "Jogo não informado";

const getStoreName = (offer) =>
  offer?.stores?.name ??
  offer?.store?.name ??
  (Array.isArray(offer?.stores) ? offer.stores[0]?.name : null) ??
  "Loja não informada";

const getGamePlatforms = (game) => {
  const relations = Array.isArray(game?.game_platforms)
    ? game.game_platforms
    : [];

  const names = [
    ...new Set(
      relations
        .map((relation) => relation?.platforms?.name)
        .filter(Boolean),
    ),
  ];

  return names.length > 0 ? names.join(", ") : "Não informadas";
};

const formatDiscount = (value) => {
  const discount = toNullableNumber(value);
  if (discount === null) return "Não informado";
  if (discount < 0 || discount > 100) return "Valor inválido";
  return `${formatNumber(discount)}%`;
};

const formatValidity = (value) => {
  if (!value) return "Sem validade";
  return formatDate(value, "Data inválida");
};

const compareText = (left, right) =>
  String(left ?? "").localeCompare(String(right ?? ""), "pt-BR");

export const buildGamesReport = (games) => {
  if (!Array.isArray(games)) return null;

  const rows = games
    .map((game) => ({
      title: getGameTitle(game),
      platforms: getGamePlatforms(game),
      status:
        game?.is_active === true
          ? "Ativo"
          : game?.is_active === false
            ? "Inativo"
            : "Não informado",
      createdAt: formatDate(game?.created_at),
    }))
    .sort((left, right) => compareText(left.title, right.title));

  return {
    id: "games",
    label: "Catálogo de jogos",
    filenameSlug: "catalogo-jogos",
    description:
      "Jogos cadastrados, plataformas associadas e situação atual no catálogo.",
    columns: [
      { key: "title", label: "Jogo" },
      { key: "platforms", label: "Plataformas" },
      { key: "status", label: "Status" },
      { key: "createdAt", label: "Cadastrado em" },
    ],
    rows,
    note: "A presença em uma plataforma não confirma crossplay. Compatibilidade depende de dados cadastrados em Jogar com Amigos.",
    emptyMessage: "Nenhum jogo foi retornado pela consulta.",
  };
};

export const buildOffersReport = (offers, now = Date.now()) => {
  if (!Array.isArray(offers)) return null;

  const rows = offers
    .map((offer) => ({
      store: getStoreName(offer),
      game: getGameTitle(offer?.games),
      originalPrice: formatCurrency(offer?.original_price, offer?.currency),
      discountedPrice: formatCurrency(offer?.discounted_price, offer?.currency),
      discount: formatDiscount(
        offer?.discount_percentage ?? offer?.discountPercentage,
      ),
      currency: String(offer?.currency || "BRL").toUpperCase(),
      status: OFFER_STATUS_LABELS[getOfferStatus(offer, now)] ?? "Indefinido",
      expiresAt: formatValidity(offer?.expires_at ?? offer?.expiresAt),
    }))
    .sort(
      (left, right) =>
        compareText(left.store, right.store) ||
        compareText(left.game, right.game),
    );

  return {
    id: "offers",
    label: "Ofertas por loja e status",
    filenameSlug: "ofertas",
    description:
      "Ofertas cadastradas por loja, com preços, desconto, validade e situação calculada.",
    columns: [
      { key: "store", label: "Loja" },
      { key: "game", label: "Jogo" },
      { key: "originalPrice", label: "Preço original" },
      { key: "discountedPrice", label: "Preço com desconto" },
      { key: "discount", label: "Desconto" },
      { key: "currency", label: "Moeda" },
      { key: "status", label: "Status" },
      { key: "expiresAt", label: "Validade" },
    ],
    rows,
    note: "Status considera is_active e expires_at. Valores de moedas diferentes não são convertidos nem somados.",
    emptyMessage: "Nenhuma oferta foi retornada pela consulta.",
  };
};

export const buildPromoCodesReport = (promoCodes, now = Date.now()) => {
  if (!Array.isArray(promoCodes)) return null;

  const rows = promoCodes.map((promo) => {
    const uses = toNullableNumber(promo?.used_count ?? promo?.uses);
    const limit = toNullableNumber(promo?.max_uses ?? promo?.maxUses);
    const usageRate =
      uses !== null && limit !== null && limit > 0
        ? formatPercent((uses / limit) * 100, 1)
        : null;

    return {
      code: promo?.code ?? "Sem código",
      game: getGameTitle(promo?.games),
      discount: formatDiscount(
        promo?.discount_percentage ?? promo?.discountPercentage,
      ),
      uses: uses === null ? "Não informado" : formatNumber(uses),
      limit: limit === null ? "Não informado" : formatNumber(limit),
      usageRate: usageRate ?? "—",
      expiresAt: formatValidity(promo?.expires_at ?? promo?.expiresAt),
      status: getPromoStatusLabel(getPromoStatus(promo, now)),
    };
  });

  return {
    id: "promoCodes",
    label: "Cupons promocionais",
    filenameSlug: "cupons",
    description:
      "Cupons com desconto, jogo relacionado, usos registrados, limite e validade.",
    columns: [
      { key: "code", label: "Código" },
      { key: "game", label: "Jogo" },
      { key: "discount", label: "Desconto" },
      { key: "uses", label: "Usos" },
      { key: "limit", label: "Limite" },
      { key: "usageRate", label: "Taxa de uso" },
      { key: "expiresAt", label: "Validade" },
      { key: "status", label: "Status" },
    ],
    rows,
    note: "Usos e limite vêm de used_count e max_uses. Quando o campo não é numérico, aparece como não informado.",
    emptyMessage: "Nenhum cupom foi retornado pela consulta.",
  };
};

export const buildStoreRankingReport = (stores, offers, now = Date.now()) => {
  if (!Array.isArray(stores) || !Array.isArray(offers)) return null;

  const ranking = new Map();

  for (const store of stores) {
    if (store?.id === null || store?.id === undefined) continue;
    ranking.set(String(store.id), {
      storeName: store.name ?? "Loja sem nome",
      totalOffers: 0,
      activeOffers: 0,
      games: new Set(),
    });
  }

  for (const offer of offers) {
    const storeId =
      offer?.store_id ??
      offer?.storeId ??
      offer?.stores?.id ??
      offer?.store?.id ??
      null;

    const key =
      storeId !== null && storeId !== undefined
        ? String(storeId)
        : `name:${getStoreName(offer)}`;

    let entry = ranking.get(key);

    if (!entry) {
      entry = {
        storeName: getStoreName(offer),
        totalOffers: 0,
        activeOffers: 0,
        games: new Set(),
      };
      ranking.set(key, entry);
    }

    entry.totalOffers += 1;

    if (getOfferStatus(offer, now) === OFFER_STATUS.ACTIVE) {
      entry.activeOffers += 1;
    }

    const gameId = offer?.game_id ?? offer?.gameId ?? offer?.games?.id;
    if (gameId !== null && gameId !== undefined) {
      entry.games.add(String(gameId));
    }
  }

  const rows = [...ranking.values()]
    .sort(
      (left, right) =>
        right.activeOffers - left.activeOffers ||
        right.totalOffers - left.totalOffers ||
        compareText(left.storeName, right.storeName),
    )
    .map((entry) => ({
      store: entry.storeName,
      activeOffers: formatNumber(entry.activeOffers),
      totalOffers: formatNumber(entry.totalOffers),
      distinctGames: formatNumber(entry.games.size),
    }));

  return {
    id: "stores",
    label: "Ranking de lojas por ofertas",
    filenameSlug: "ranking-lojas",
    description:
      "Quantidade de ofertas cadastradas por loja e situação dessas ofertas.",
    columns: [
      { key: "store", label: "Loja" },
      { key: "activeOffers", label: "Ofertas ativas" },
      { key: "totalOffers", label: "Ofertas totais" },
      { key: "distinctGames", label: "Jogos distintos" },
    ],
    rows,
    note: "O ranking considera ofertas cadastradas. Não representa vendas, receita, comissão ou conversão.",
    emptyMessage: "Nenhuma loja foi retornada pela consulta.",
  };
};

export const buildPlatformReport = (games) => {
  if (!Array.isArray(games)) return null;

  const distribution = aggregatePlatformDistribution(
    flattenGamePlatforms(games),
  );

  const rows = distribution.map((platform) => ({
    platform: platform.platformName,
    activeGames: formatNumber(platform.gameCount),
    percentage: formatPercent(platform.percentage, 1),
  }));

  return {
    id: "platforms",
    label: "Distribuição por plataforma",
    filenameSlug: "plataformas",
    description:
      "Jogos ativos por plataforma cadastrada, com participação sobre os jogos ativos.",
    columns: [
      { key: "platform", label: "Plataforma" },
      { key: "activeGames", label: "Jogos ativos" },
      { key: "percentage", label: "Participação" },
    ],
    rows,
    note: "A participação é calculada apenas sobre jogos ativos com ao menos uma plataforma associada.",
    emptyMessage: "Nenhum jogo ativo com plataforma cadastrada foi encontrado.",
  };
};

export const REPORT_DEFINITIONS = [
  {
    id: "games",
    label: "Catálogo de jogos",
    description: "Jogos, plataformas e status no catálogo.",
    datasets: ["games"],
    build: ({ games }) => buildGamesReport(games),
  },
  {
    id: "offers",
    label: "Ofertas por loja e status",
    description: "Preços, descontos, validade e situação das ofertas.",
    datasets: ["offers"],
    build: ({ offers }, now) => buildOffersReport(offers, now),
  },
  {
    id: "promoCodes",
    label: "Cupons promocionais",
    description: "Desconto, usos registrados, limite e validade dos cupons.",
    datasets: ["promoCodes"],
    build: ({ promoCodes }, now) => buildPromoCodesReport(promoCodes, now),
  },
  {
    id: "stores",
    label: "Ranking de lojas",
    description:
      "Lojas por ofertas cadastradas, sem representar vendas ou receita.",
    datasets: ["stores", "offers"],
    build: ({ stores, offers }, now) =>
      buildStoreRankingReport(stores, offers, now),
  },
  {
    id: "platforms",
    label: "Distribuição por plataforma",
    description: "Jogos ativos e participação de cada plataforma.",
    datasets: ["games"],
    build: ({ games }) => buildPlatformReport(games),
  },
];

export const getReportDefinition = (reportId) =>
  REPORT_DEFINITIONS.find((definition) => definition.id === reportId) ??
  REPORT_DEFINITIONS[0];

export const buildReport = (reportId, data, now = Date.now()) => {
  const definition = getReportDefinition(reportId);
  return definition.build(data ?? {}, now);
};

export const getMissingReportDatasets = (reportId, errors = {}) =>
  getReportDefinition(reportId).datasets.filter((dataset) => errors?.[dataset]);
