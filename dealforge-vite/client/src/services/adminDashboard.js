import {
  aggregatePlatformDistribution,
  aggregateTopStores,
  averageDiscount,
  buildRecentActivity,
  summarizeGames,
  summarizeOffers,
} from "./dashboardMetrics.js";
import { summarizePromoCodes } from "./promoCodeUtils.js";

const asArray = (value) => (Array.isArray(value) ? value : null);

export const summarizeProfiles = (profiles) => {
  if (!Array.isArray(profiles)) return null;

  const summary = {
    total: 0,
    users: 0,
    partners: 0,
    admins: 0,
    unknown: 0,
  };

  for (const profile of profiles) {
    summary.total += 1;

    switch (profile?.role) {
      case "user":
        summary.users += 1;
        break;
      case "partner":
        summary.partners += 1;
        break;
      case "admin":
        summary.admins += 1;
        break;
      default:
        summary.unknown += 1;
        break;
    }
  }

  return summary;
};

export const flattenGamePlatforms = (games) => {
  if (!Array.isArray(games)) return null;

  return games.flatMap((game) => {
    const relations = Array.isArray(game?.game_platforms)
      ? game.game_platforms
      : [];

    return relations.map((relation) => ({
      gameId: game?.id,
      gameActive: game?.is_active === true || game?.isActive === true,
      platformId: relation?.platforms?.id ?? relation?.platform_id ?? null,
      platformName: relation?.platforms?.name ?? null,
    }));
  });
};

export const buildAdminDashboard = (datasets = {}, now = Date.now()) => {
  const games = asArray(datasets.games);
  const offers = asArray(datasets.offers);
  const profiles = asArray(datasets.profiles);
  const promoCodes = asArray(datasets.promoCodes);
  const stores = asArray(datasets.stores);

  const availableActivitySources = [games, offers, profiles, promoCodes]
    .filter(Boolean)
    .length;

  return {
    referenceDate: new Date(now).toISOString(),
    games: games ? summarizeGames(games) : null,
    offers: offers ? summarizeOffers(offers, now) : null,
    profiles: profiles ? summarizeProfiles(profiles) : null,
    promoCodes: promoCodes ? summarizePromoCodes(promoCodes, now) : null,
    stores: stores ? { total: stores.length } : null,
    averageDiscount: offers ? averageDiscount(offers, now) : null,
    topStores: offers ? aggregateTopStores(offers, now) : null,
    platformDistribution: games
      ? aggregatePlatformDistribution(flattenGamePlatforms(games))
      : null,
    recentActivity:
      availableActivitySources > 0
        ? buildRecentActivity(
            {
              games,
              offers,
              profiles,
              promos: promoCodes,
            },
            8,
          )
        : null,
    recentActivityPartial:
      availableActivitySources > 0 && availableActivitySources < 4,
  };
};
