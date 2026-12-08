export const PROMO_STATUS = {
  ACTIVE: "active",
  EXPIRED: "expired",
  INACTIVE: "inactive",
  INVALID_DATE: "invalid_date",
  UNKNOWN: "unknown",
};

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const getPromoStatus = (promo, now = Date.now()) => {
  const activeFlag = promo?.isActive ?? promo?.is_active;
  if (activeFlag === false) return PROMO_STATUS.INACTIVE;
  if (activeFlag !== true) return PROMO_STATUS.UNKNOWN;

  const expiresAt = promo?.expiresAt ?? promo?.expires_at;
  if (!expiresAt) return PROMO_STATUS.ACTIVE;

  const expiration = new Date(expiresAt).getTime();
  if (!Number.isFinite(expiration)) return PROMO_STATUS.INVALID_DATE;

  return expiration <= now ? PROMO_STATUS.EXPIRED : PROMO_STATUS.ACTIVE;
};

export const getPromoStatusLabel = (status) => {
  switch (status) {
    case PROMO_STATUS.ACTIVE:
      return "Ativo";
    case PROMO_STATUS.EXPIRED:
      return "Expirado";
    case PROMO_STATUS.INACTIVE:
      return "Inativo";
    case PROMO_STATUS.INVALID_DATE:
      return "Validade inválida";
    case PROMO_STATUS.UNKNOWN:
      return "Status desconhecido";
    default:
      return "Indefinido";
  }
};

export const summarizePromoCodes = (codes, now = Date.now()) => {
  const summary = {
    total: 0,
    active: 0,
    expired: 0,
    inactive: 0,
    invalidDate: 0,
    unknown: 0,
    totalUses: 0,
    totalLimit: 0,
    usesWithinLimit: 0,
    usageRate: null,
    usesReported: 0,
    limitsReported: 0,
  };

  for (const promo of Array.isArray(codes) ? codes : []) {
    summary.total += 1;

    switch (getPromoStatus(promo, now)) {
      case PROMO_STATUS.ACTIVE:
        summary.active += 1;
        break;
      case PROMO_STATUS.EXPIRED:
        summary.expired += 1;
        break;
      case PROMO_STATUS.INACTIVE:
        summary.inactive += 1;
        break;
      case PROMO_STATUS.INVALID_DATE:
        summary.invalidDate += 1;
        break;
      case PROMO_STATUS.UNKNOWN:
        summary.unknown += 1;
        break;
      default:
        break;
    }

    const uses = toNumber(promo?.uses ?? promo?.used_count);
    if (uses !== null && uses >= 0) {
      summary.totalUses += uses;
      summary.usesReported += 1;
    }

    const limit = toNumber(promo?.maxUses ?? promo?.max_uses);
    if (limit !== null && limit > 0) {
      summary.totalLimit += limit;
      summary.limitsReported += 1;

      if (uses !== null && uses >= 0) {
        summary.usesWithinLimit += uses;
      }
    }
  }

  summary.usageRate = summary.totalLimit > 0
    ? summary.usesWithinLimit / summary.totalLimit
    : null;

  return summary;
};

export const filterPromoCodesByCreator = (codes, userId) => {
  if (!userId) return [];
  const expected = String(userId);
  return (Array.isArray(codes) ? codes : []).filter((promo) => {
    const creator = promo?.createdBy ?? promo?.created_by;
    return creator !== null && creator !== undefined && String(creator) === expected;
  });
};

export const isGlobalPromo = (promo) => {
  const gameId = promo?.gameId ?? promo?.game_id;
  return gameId === null || gameId === undefined || gameId === "";
};

export const canManagePromo = (promo, { userId = null, role = null } = {}) => {
  if (role === "admin") return true;
  if (role !== "partner" || !userId) return false;

  const creator = promo?.createdBy ?? promo?.created_by;
  return creator !== null && creator !== undefined && String(creator) === String(userId);
};

