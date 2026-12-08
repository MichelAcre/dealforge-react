export const normalizeEntityId = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

export const getCartLinePlatformId = (item) =>
  normalizeEntityId(
    item?.platform_id ?? item?.platformId ?? item?.platform?.id,
  );

export const findCartLine = (
  cart,
  { item = null, gameId = null, platformId = null } = {},
) => {
  const lines = Array.isArray(cart) ? cart : [];

  if (item?.id !== null && item?.id !== undefined) {
    const byId = lines.find((line) => line.id === item.id);
    if (byId) return byId;
  }

  const targetGameId = normalizeEntityId(
    gameId ?? item?.game?.id ?? item?.game_id,
  );

  if (targetGameId === null) return null;

  const targetPlatformId = normalizeEntityId(
    platformId ?? getCartLinePlatformId(item),
  );

  return (
    lines.find(
      (line) =>
        normalizeEntityId(line.game?.id ?? line.game_id) === targetGameId &&
        getCartLinePlatformId(line) === targetPlatformId,
    ) ?? null
  );
};

export const getCartPlatformLabel = (item, platforms = []) => {
  if (item?.platform?.name) return item.platform.name;

  const platformId = getCartLinePlatformId(item);
  const match = (Array.isArray(platforms) ? platforms : []).find(
    (platform) => normalizeEntityId(platform?.id) === platformId,
  );

  return match?.name || (platformId === null ? "Sem plataforma" : "Plataforma");
};

export const getCartLineKey = (item) => {
  if (item?.id !== null && item?.id !== undefined) return `cart-${item.id}`;

  return `${item?.game?.id ?? item?.game_id ?? "game"}-${getCartLinePlatformId(item) ?? "none"}`;
};
