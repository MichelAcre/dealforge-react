const MAX_BIGINT_ID = 9223372036854775807n;

export const PLATFORM_ID_INVALID = "ID de plataforma inválido";

export const normalizePlatformId = (value) => {
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 1) return null;
    return String(value);
  }
  if (typeof value === "bigint") {
    return value > 0n && value <= MAX_BIGINT_ID ? String(value) : null;
  }
  if (typeof value !== "string" || !/^[1-9]\d{0,18}$/.test(value)) return null;
  try {
    const parsed = BigInt(value);
    return parsed <= MAX_BIGINT_ID ? parsed.toString() : null;
  } catch {
    return null;
  }
};

const uniqueIds = (values) =>
  [...new Set((Array.isArray(values) ? values : []).map(normalizePlatformId).filter(Boolean))];

const normalizeMetadata = (game) => {
  const row = game?.multiplayer ?? game?.game_multiplayer ?? null;
  if (!row) return null;
  return {
    supportsOnline: row.supportsOnlineCoop ?? row.supports_online_coop,
    supportsLocal: row.supportsLocalCoop ?? row.supports_local_coop,
    minPlayers: Number(row.minPlayers ?? row.min_players),
    maxPlayers: Number(row.maxPlayers ?? row.max_players),
    crossplayStatus: String(row.crossplayStatus ?? row.crossplay_status ?? "unknown").toLowerCase(),
    crossplayGroups: row.crossplayGroups ?? row.crossplay_groups ?? [],
    notes: row.notes ?? null,
  };
};

const platformName = (platforms, id) => {
  const platform = (platforms ?? []).find((item) => normalizePlatformId(item.id) === id);
  return platform?.name || `Plataforma ${id}`;
};

const sortedPlatformIds = (ids) => [...ids].sort((left, right) => {
  const a = BigInt(left);
  const b = BigInt(right);
  return a === b ? 0 : a < b ? -1 : 1;
});

const makeOutcome = (mode, compatible, status, reason, extra = {}) => ({
  mode,
  compatible,
  status,
  reason,
  ...extra,
});

const checkPlayerCount = (metadata, playerCount, mode) => {
  if (
    !Number.isInteger(metadata.minPlayers) ||
    !Number.isInteger(metadata.maxPlayers) ||
    metadata.minPlayers < 1 ||
    metadata.maxPlayers < metadata.minPlayers
  ) {
    return makeOutcome(mode, false, "unknown", "Limites de jogadores ausentes ou inválidos.");
  }
  if (playerCount < metadata.minPlayers) {
    return makeOutcome(mode, false, "incompatible", `O jogo exige pelo menos ${metadata.minPlayers} jogadores.`);
  }
  if (playerCount > metadata.maxPlayers) {
    return makeOutcome(mode, false, "incompatible", `O jogo aceita no máximo ${metadata.maxPlayers} jogadores.`);
  }
  return null;
};

const commonPlatforms = (participantPlatforms) => {
  if (!participantPlatforms.length) return [];
  return participantPlatforms.slice(1).reduce(
    (common, platforms) => common.filter((id) => platforms.includes(id)),
    [...participantPlatforms[0]],
  );
};

const validCrossplayGroups = (groups, gamePlatformIds, knownPlatformIds) => {
  if (!Array.isArray(groups)) return [];
  return groups
    .filter(Array.isArray)
    .map((group) => {
      const ids = group.map(normalizePlatformId);
      if (!ids.length || ids.some((id) => !id)) return [];
      return [...new Set(ids)];
    })
    .filter((group) => group.length > 0 && group.every((id) => gamePlatformIds.has(id) && knownPlatformIds.has(id)));
};

const evaluateOnline = ({ metadata, participantPlatforms, playerCount, gamePlatformIds, platforms }) => {
  const mode = "online";
  if (metadata.supportsOnline !== true) {
    return makeOutcome(mode, false, metadata.supportsOnline === false ? "incompatible" : "unknown",
      metadata.supportsOnline === false ? "Coop online não está cadastrado como suportado." : "Suporte a coop online não cadastrado.");
  }
  const playerError = checkPlayerCount(metadata, playerCount, mode);
  if (playerError) return playerError;

  const common = sortedPlatformIds(commonPlatforms(participantPlatforms));
  if (common.length) {
    const selectedPlatformId = common[0];
    return makeOutcome(
      mode,
      true,
      "compatible",
      `Todos têm ${platformName(platforms, selectedPlatformId)}; crossplay não é necessário.`,
      { compatibilityType: "same_platform", selectedPlatformIds: participantPlatforms.map(() => selectedPlatformId) },
    );
  }

  if (metadata.crossplayStatus === "unknown") {
    return makeOutcome(mode, false, "unknown", "Crossplay não foi confirmado para combinar as plataformas do grupo.");
  }
  if (metadata.crossplayStatus === "not_supported") {
    return makeOutcome(mode, false, "incompatible", "O cadastro indica que crossplay não é suportado.");
  }
  if (metadata.crossplayStatus !== "supported") {
    return makeOutcome(mode, false, "unknown", "Status de crossplay inválido ou não cadastrado.");
  }

  const knownPlatformIds = new Set(platforms.map((platform) => normalizePlatformId(platform.id)).filter(Boolean));
  const groups = validCrossplayGroups(metadata.crossplayGroups, gamePlatformIds, knownPlatformIds);
  if (!groups.length) {
    return makeOutcome(mode, false, "unknown", "Crossplay está marcado como supported, mas não há grupos de plataformas válidos cadastrados.");
  }
  for (const group of groups) {
    const groupSet = new Set(group);
    const selection = participantPlatforms.map((ids) =>
      sortedPlatformIds(ids.filter((id) => groupSet.has(id)))[0] ?? null,
    );
    if (selection.every(Boolean)) {
      const selectedNames = [...new Set(selection.map((id) => platformName(platforms, id)))];
      return makeOutcome(
        mode,
        true,
        "compatible",
        `Crossplay cadastrado entre ${selectedNames.join(" e ")}.`,
        { compatibilityType: "registered_crossplay", selectedPlatformIds: selection },
      );
    }
  }

  return makeOutcome(mode, false, "incompatible", "Os participantes pertencem a grupos de crossplay distintos; não é possível combiná-los.");
};

const evaluateLocal = ({ metadata, participantPlatforms, playerCount, platforms }) => {
  const mode = "local";
  if (metadata.supportsLocal !== true) {
    return makeOutcome(mode, false, metadata.supportsLocal === false ? "incompatible" : "unknown",
      metadata.supportsLocal === false ? "Coop local não está cadastrado como suportado." : "Suporte a coop local não cadastrado.");
  }
  const playerError = checkPlayerCount(metadata, playerCount, mode);
  if (playerError) return playerError;

  const common = sortedPlatformIds(commonPlatforms(participantPlatforms));
  if (!common.length) {
    return makeOutcome(mode, false, "incompatible", "Para coop local, todos precisam compartilhar uma plataforma/dispositivo suportado.");
  }
  const selectedPlatformId = common[0];
  return makeOutcome(
    mode,
    true,
    "compatible",
    `Todos jogam juntos em ${platformName(platforms, selectedPlatformId)} no mesmo dispositivo.`,
    { compatibilityType: "local_shared_device", selectedPlatformIds: participantPlatforms.map(() => selectedPlatformId) },
  );
};

export function evaluateCooperativeGame(game, participants, {
  mode = "both",
  playerCount = participants?.length,
  platforms = [],
} = {}) {
  if (!["online", "local", "both"].includes(mode)) {
    return { status: "incompatible", eligible: false, matches: [], reasons: ["Modo cooperativo inválido."] };
  }
  if (!Array.isArray(participants) || participants.length < 2 || participants.length > 8) {
    return { status: "incompatible", eligible: false, matches: [], reasons: ["O grupo precisa ter de 2 a 8 participantes."] };
  }
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 8 || playerCount !== participants.length) {
    return { status: "incompatible", eligible: false, matches: [], reasons: ["O número de jogadores da sessão deve corresponder aos participantes cadastrados."] };
  }

  const metadata = normalizeMetadata(game);
  if (!metadata) {
    return { status: "unknown", eligible: false, matches: [], reasons: ["Dados cooperativos não cadastrados."] };
  }

  const knownPlatformIds = new Set(uniqueIds((platforms ?? []).map((platform) => platform?.id)));
  if (!knownPlatformIds.size) {
    return { status: "unknown", eligible: false, matches: [], reasons: ["Catálogo de plataformas indisponível."] };
  }
  const gamePlatformIds = new Set(
    uniqueIds(game?.platformIds ?? game?.platform_ids).filter((id) => knownPlatformIds.has(id)),
  );
  if (!gamePlatformIds.size) {
    return { status: "unknown", eligible: false, matches: [], reasons: ["Plataformas do jogo não cadastradas; disponibilidade não pode ser confirmada."] };
  }

  const participantPlatforms = [];
  for (let index = 0; index < participants.length; index += 1) {
    const rawIds = participants[index]?.platformIds ?? participants[index]?.platform_ids;
    const ids = uniqueIds(rawIds).filter((id) => knownPlatformIds.has(id));
    if (!ids.length) {
      return {
        status: "incompatible",
        eligible: false,
        matches: [],
        reasons: [`${participants[index]?.name || `Participante ${index + 1}`} precisa selecionar ao menos uma plataforma com ID válido.`],
      };
    }
    const supported = ids.filter((id) => gamePlatformIds.has(id));
    if (!supported.length) {
      return {
        status: "incompatible",
        eligible: false,
        matches: [],
        reasons: [`${participants[index]?.name || `Participante ${index + 1}`} não tem uma plataforma cadastrada para este jogo.`],
      };
    }
    participantPlatforms.push(supported);
  }

  const selectedModes = mode === "both" ? ["online", "local"] : [mode];
  const evaluate = { metadata, participantPlatforms, playerCount, gamePlatformIds, platforms };
  const outcomes = selectedModes.map((selectedMode) =>
    selectedMode === "online" ? evaluateOnline(evaluate) : evaluateLocal(evaluate),
  );
  const matches = outcomes.filter((outcome) => outcome.compatible);
  const reasons = matches.length
    ? matches.map((outcome) => outcome.reason)
    : outcomes.map((outcome) => outcome.reason);
  const status = matches.length
    ? "compatible"
    : outcomes.some((outcome) => outcome.status === "unknown")
      ? "unknown"
      : "incompatible";

  return { status, eligible: matches.length > 0, matches, outcomes, reasons };
}

const readPrice = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const isOfferExpired = (expiresAt, now) => {
  if (!expiresAt) return false;
  const expiration = new Date(expiresAt).getTime();
  return !Number.isFinite(expiration) || expiration <= now;
};

export function chooseComparableOffer(offers, { now = Date.now() } = {}) {
  const valid = (Array.isArray(offers) ? offers : []).flatMap((offer) => {
    const active = offer.isActive === true || offer.is_active === true;
    if (!active || isOfferExpired(offer.expiresAt ?? offer.expires_at, now)) return [];
    const currency = String(offer.currency ?? "").toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) return [];
    const originalPrice = readPrice(offer.originalPrice ?? offer.original_price);
    const rawDiscountedPrice = offer.discountedPrice ?? offer.discounted_price;
    const hasDiscountedPrice = rawDiscountedPrice !== null && rawDiscountedPrice !== undefined && rawDiscountedPrice !== "";
    const discountedPrice = readPrice(rawDiscountedPrice);
    if (
      originalPrice === null ||
      (hasDiscountedPrice && (discountedPrice === null || discountedPrice > originalPrice))
    ) return [];
    return [{
      ...offer,
      currency,
      originalPrice,
      discountedPrice,
      price: discountedPrice ?? originalPrice,
      store: offer.store ?? offer.stores ?? null,
      offerUrl: offer.offerUrl ?? offer.offer_url ?? null,
      affiliateUrl: offer.affiliateUrl ?? offer.affiliate_url ?? null,
      expiresAt: offer.expiresAt ?? offer.expires_at ?? null,
    }];
  });

  if (!valid.length) {
    return { offer: null, reason: "Não há oferta ativa válida cadastrada para estimar o custo." };
  }
  const brlOffers = valid.filter((offer) => offer.currency === "BRL");
  const currencies = [...new Set(valid.map((offer) => offer.currency))];
  const candidates = brlOffers.length ? brlOffers : currencies.length === 1 ? valid : [];
  if (!candidates.length) {
    return {
      offer: null,
      reason: "Há ofertas em moedas diferentes e nenhuma em BRL; sem conversão, o custo não é comparável.",
    };
  }
  candidates.sort((left, right) => left.price - right.price || String(left.id ?? "").localeCompare(String(right.id ?? ""), undefined, { numeric: true }));
  return {
    offer: candidates[0],
    reason: brlOffers.length
      ? "Estimativa prioriza BRL; outras moedas não são convertidas nem comparadas."
      : `Não há oferta BRL; estimativa mantida apenas em ${candidates[0].currency}, sem conversão.`,
  };
}

const optionalBudget = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : NaN;
};

export function estimateGroupCosts({ offers, matches, participants, totalBudget, now = Date.now() }) {
  const group = Array.isArray(participants) ? participants : [];
  const invalidTotalBudget = Number.isNaN(optionalBudget(totalBudget));
  const invalidParticipantBudget = group.some((participant) => Number.isNaN(optionalBudget(participant?.budget)));
  if (invalidTotalBudget || invalidParticipantBudget) {
    return { offer: null, estimates: [], reason: "Orçamentos devem ser valores não negativos." };
  }

  const selection = chooseComparableOffer(offers, { now });
  if (!selection.offer) return { ...selection, estimates: [] };

  const offer = selection.offer;
  const totalBudgetValue = optionalBudget(totalBudget);
  const hasBudgets = totalBudgetValue !== null || group.some((participant) => optionalBudget(participant?.budget) !== null);
  const estimates = (Array.isArray(matches) ? matches : []).map((match) => {
    const copies = match.mode === "local" ? 1 : group.length;
    const total = offer.price * copies;
    const perParticipant = match.mode === "local" && group.length ? offer.price / group.length : offer.price;
    const budgetComparable = offer.currency === "BRL" || !hasBudgets;
    const individualExceeded = budgetComparable && offer.currency === "BRL"
      ? group.flatMap((participant, index) => {
          const budget = optionalBudget(participant?.budget);
          return budget !== null && perParticipant > budget ? [index] : [];
        })
      : [];
    const totalExceeded = budgetComparable && offer.currency === "BRL" &&
      totalBudgetValue !== null && total > totalBudgetValue;
    const budgetStatus = !hasBudgets
      ? "not_set"
      : !budgetComparable
        ? "not_comparable"
        : totalExceeded || individualExceeded.length
          ? "over_budget"
          : "within_budget";

    return {
      mode: match.mode,
      copies,
      total,
      perParticipant,
      currency: offer.currency,
      budgetComparable,
      budgetStatus,
      totalExceeded,
      individualExceeded,
    };
  });

  return { offer, estimates, reason: selection.reason };
}
