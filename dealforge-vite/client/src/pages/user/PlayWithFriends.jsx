import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../services/api";
import {
  estimateGroupCosts,
  evaluateCooperativeGame,
  normalizePlatformId,
} from "../../services/friendGameCompatibility";
import styles from "./PlayWithFriends.module.css";

const createParticipant = (index) => ({
  key: `${Date.now()}-${Math.random()}-${index}`,
  name: "",
  platformIds: [],
  budget: "",
});

const formatCurrency = (value, currency) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Indisponível";
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

const formatDate = (value) => {
  if (!value) return "Sem validade informada";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Validade não interpretável" : date.toLocaleDateString("pt-BR");
};

const safeUrl = (value) => {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
};

const modeName = (mode) => mode === "online" ? "Coop online" : "Coop local";

const participantDisplayName = (participant, index) =>
  participant.name.trim() || `Jogador ${index + 1}`;

export default function PlayWithFriends() {
  const [participants, setParticipants] = useState(() => [createParticipant(1), createParticipant(2)]);
  const [playerCount, setPlayerCount] = useState(2);
  const [mode, setMode] = useState("both");
  const [totalBudget, setTotalBudget] = useState("");
  const [games, setGames] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [formError, setFormError] = useState("");
  const [searched, setSearched] = useState(false);
  const [compatibleResults, setCompatibleResults] = useState([]);
  const [unknownResults, setUnknownResults] = useState([]);

  const loadCatalog = useCallback(async () => {
    try {
      const [gameRows, platformRows] = await Promise.all([
        api.getCoopGames(),
        api.getPlatforms(),
      ]);
      setGames(gameRows);
      setPlatforms(platformRows);
      setCatalogError("");
    } catch (error) {
      setCatalogError(error?.message || "Não foi possível carregar jogos e plataformas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // As consultas são assíncronas; os estados são atualizados após a resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCatalog();
  }, [loadCatalog]);

  const platformById = useMemo(() => new Map(
    platforms
      .map((platform) => [normalizePlatformId(platform.id), platform])
      .filter(([id]) => id),
  ), [platforms]);

  const validateGroup = () => {
    if (participants.length < 2 || participants.length > 8) {
      return "O grupo precisa ter de 2 a 8 participantes.";
    }
    if (!Number.isInteger(Number(playerCount)) || Number(playerCount) < 2 || Number(playerCount) > 8) {
      return "Escolha de 2 a 8 jogadores para a sessão.";
    }
    if (Number(playerCount) !== participants.length) {
      return "Para esta simulação, todos os participantes cadastrados jogam. Ajuste o número da sessão ou a lista de participantes.";
    }
    for (let index = 0; index < participants.length; index += 1) {
      const participant = participants[index];
      const validIds = participant.platformIds
        .map(normalizePlatformId)
        .filter((id) => id && platformById.has(id));
      if (!validIds.length) {
        return `${participantDisplayName(participant, index)} precisa selecionar ao menos uma plataforma disponível.`;
      }
      if (participant.budget !== "") {
        const budget = Number(participant.budget);
        if (!Number.isFinite(budget) || budget < 0) {
          return `O orçamento de ${participantDisplayName(participant, index)} deve ser maior ou igual a zero.`;
        }
      }
    }
    if (totalBudget !== "") {
      const budget = Number(totalBudget);
      if (!Number.isFinite(budget) || budget < 0) return "O orçamento total deve ser maior ou igual a zero.";
    }
    return "";
  };

  const updateParticipant = (key, field, value) => {
    setParticipants((current) => current.map((participant) =>
      participant.key === key ? { ...participant, [field]: value } : participant,
    ));
  };

  const toggleParticipantPlatform = (key, platformId) => {
    const id = String(platformId);
    setParticipants((current) => current.map((participant) => {
      if (participant.key !== key) return participant;
      const selection = new Set(participant.platformIds.map(String));
      if (selection.has(id)) selection.delete(id);
      else selection.add(id);
      return { ...participant, platformIds: [...selection] };
    }));
  };

  const addParticipant = () => {
    if (participants.length >= 8) return;
    const nextCount = participants.length + 1;
    setParticipants((current) => [...current, createParticipant(nextCount)]);
    setPlayerCount(nextCount);
  };

  const removeParticipant = (key) => {
    if (participants.length <= 2) return;
    const next = participants.filter((participant) => participant.key !== key);
    setParticipants(next);
    setPlayerCount(next.length);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const validationError = validateGroup();
    setFormError(validationError);
    setSearched(true);
    if (validationError) {
      setCompatibleResults([]);
      setUnknownResults([]);
      return;
    }

    const compatible = [];
    const unknown = [];
    for (const game of games) {
      const compatibility = evaluateCooperativeGame(game, participants, {
        mode,
        playerCount: Number(playerCount),
        platforms,
      });
      if (compatibility.eligible) {
        const cost = estimateGroupCosts({
          offers: game.offers,
          matches: compatibility.matches,
          participants,
          totalBudget,
        });
        compatible.push({ game, compatibility, cost });
      } else if (compatibility.status === "unknown") {
        unknown.push({ game, compatibility });
      }
    }
    setCompatibleResults(compatible);
    setUnknownResults(unknown);
  };

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <h1 className="df-title">Jogar com Amigos</h1>
          <p>Planeje uma sessão cooperativa com as plataformas disponíveis ao grupo.</p>
        </div>
      </header>

      <aside className={styles.explanation}>
        <strong>Como funciona</strong>
        <p>
          Esta é uma simulação local, não matchmaking nem uma sala real. Marque apenas os dispositivos que cada participante informa ter disponíveis;
          escolher uma plataforma no site não confirma propriedade. Crossplay só é aceito quando um administrador cadastrou grupos explícitos.
          Custos são estimativas baseadas nas ofertas do catálogo e não garantem que uma loja venda para a plataforma selecionada. A validade (`expires_at`, sem fuso no schema atual) é interpretada no horário local do navegador.
        </p>
      </aside>

      {catalogError && (
        <div className="alert alert-danger" role="alert">
          <span>{catalogError}</span>
          <button type="button" className="btn btn-sm btn-outline-light ms-3" onClick={loadCatalog}>Tentar novamente</button>
        </div>
      )}

      <form className={styles.planner} onSubmit={handleSearch}>
        <div className={styles.sectionHeading}>
          <div>
            <h2>Participantes</h2>
            <p>Cadastre de 2 a 8 pessoas sem necessidade de conta DealForge.</p>
          </div>
          <button type="button" className="btn btn-outline-primary" onClick={addParticipant} disabled={participants.length >= 8}>
            <i className="bi bi-person-plus me-1" />Adicionar participante
          </button>
        </div>

        {loading ? (
          <div className="py-3" role="status">Carregando plataformas...</div>
        ) : platforms.length === 0 ? (
          <div className="alert alert-warning">Nenhuma plataforma foi carregada do catálogo.</div>
        ) : (
          <div className={styles.participantList}>
            {participants.map((participant, index) => (
              <fieldset className={styles.participantCard} key={participant.key}>
                <div className={styles.participantHeader}>
                  <legend>Jogador {index + 1}</legend>
                  {participants.length > 2 && (
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeParticipant(participant.key)}>
                      Remover
                    </button>
                  )}
                </div>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor={`player-name-${participant.key}`}>Nome (opcional)</label>
                    <input
                      id={`player-name-${participant.key}`}
                      className="form-control"
                      maxLength={60}
                      placeholder={`Jogador ${index + 1}`}
                      value={participant.name}
                      onChange={(event) => updateParticipant(participant.key, "name", event.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor={`player-budget-${participant.key}`}>Orçamento máximo individual (BRL, opcional)</label>
                    <input
                      id={`player-budget-${participant.key}`}
                      className="form-control"
                      type="number"
                      min="0"
                      step="0.01"
                      value={participant.budget}
                      onChange={(event) => updateParticipant(participant.key, "budget", event.target.value)}
                    />
                  </div>
                  <div className="col-12">
                    <span className="form-label d-block">Plataformas disponíveis para este participante *</span>
                    <div className={styles.platformOptions}>
                      {platforms.map((platform) => {
                        const id = normalizePlatformId(platform.id);
                        return (
                          <label className="form-check" key={id ?? platform.name}>
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={participant.platformIds.some((selectedId) => normalizePlatformId(selectedId) === id)}
                              onChange={() => toggleParticipantPlatform(participant.key, platform.id)}
                            />
                            {platform.icon_url && <img className={styles.platformIcon} src={platform.icon_url} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                            <span className="form-check-label">{platform.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </fieldset>
            ))}
          </div>
        )}

        <div className="row g-3 mt-2">
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="session-players">Jogadores na sessão</label>
            <select id="session-players" className="form-control" value={playerCount} onChange={(event) => setPlayerCount(Number(event.target.value))}>
              {Array.from({ length: 7 }, (_, index) => index + 2).map((count) => <option key={count} value={count}>{count}</option>)}
            </select>
            <small className="text-muted">Para esta busca, todos os participantes entram na sessão.</small>
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="coop-mode">Modo cooperativo</label>
            <select id="coop-mode" className="form-control" value={mode} onChange={(event) => setMode(event.target.value)}>
              <option value="online">Online</option>
              <option value="local">Local</option>
              <option value="both">Online ou local</option>
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="group-budget">Orçamento total do grupo (BRL, opcional)</label>
            <input id="group-budget" className="form-control" type="number" min="0" step="0.01" value={totalBudget} onChange={(event) => setTotalBudget(event.target.value)} />
          </div>
        </div>

        {formError && <div className="alert alert-danger mt-3" role="alert">{formError}</div>}
        <button type="submit" className="btn-df-primary mt-3" disabled={loading || Boolean(catalogError)}>
          <i className="bi bi-search me-2" />Encontrar jogos compatíveis
        </button>
      </form>

      {searched && !formError && (
        <section className={styles.results} aria-live="polite">
          <h2>Resultados compatíveis</h2>
          {compatibleResults.length === 0 && (
            <div className={styles.emptyState}>Nenhum jogo confirmado atende aos critérios do grupo.</div>
          )}
          {compatibleResults.map(({ game, compatibility, cost }) => {
            const cover = game.coverImage || game.cover_image_url;
            const offerUrl = safeUrl(cost.offer?.offerUrl) || safeUrl(cost.offer?.affiliateUrl);
            const selectedPlatforms = [...new Set(compatibility.matches.flatMap((match) =>
              (match.selectedPlatformIds ?? []).map((id) => String(id)),
            ))]
              .map((id) => platformById.get(id))
              .filter(Boolean);
            return (
              <article className={styles.gameResult} key={game.id}>
                <div className={styles.gameHeader}>
                  {cover && <img src={cover} alt={`Capa de ${game.title}`} />}
                  <div>
                    <h3>{game.title}</h3>
                    <div className={styles.modeBadges}>
                      {compatibility.matches.map((match) => <span key={match.mode}>{modeName(match.mode)}</span>)}
                    </div>
                    <p className="mb-1">{game.multiplayer.minPlayers}–{game.multiplayer.maxPlayers} jogadores</p>
                  </div>
                </div>

                <div className={styles.resultDetails}>
                  <div>
                    <strong>Compatibilidade</strong>
                    {compatibility.matches.map((match) => (
                      <div className="small" key={match.mode}>
                        <span>{match.reason}</span>
                        {match.selectedPlatformIds?.map((id, index) => {
                          const platform = platformById.get(String(id));
                          return (
                            <div className={styles.participantPlatform} key={`${match.mode}-${index}`}>
                              {platform?.icon_url && <img className={styles.platformIcon} src={platform.icon_url} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                              {participantDisplayName(participants[index], index)}: {platform?.name || `Plataforma ${id}`}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                    {selectedPlatforms.length > 0 && (
                      <div className={styles.platformChips}>
                        {selectedPlatforms.map((platform) => (
                          <span className={styles.platformChip} key={platform.id}>
                            {platform.icon_url && <img className={styles.platformIcon} src={platform.icon_url} alt="" />}
                            {platform.name}
                          </span>
                        ))}
                      </div>
                    )}
                    {game.multiplayer.notes && <p className="small mt-2 mb-0">Nota: {game.multiplayer.notes}</p>}
                  </div>

                  <div>
                    <strong>Oferta e custo estimado</strong>
                    {!cost.offer ? (
                      <p className="small mb-0">{cost.reason || "Sem oferta ativa comparável; custo indisponível."}</p>
                    ) : (
                      <>
                        <div className="small">
                          {cost.offer.store?.name || "Loja cadastrada"}: {formatCurrency(cost.offer.price, cost.offer.currency)}
                          {cost.offer.discountPercentage > 0 && ` (−${cost.offer.discountPercentage}% de desconto)`}
                        </div>
                        {cost.offer.discountedPrice !== null && cost.offer.discountedPrice < cost.offer.originalPrice && (
                          <div className="small text-muted">Preço original: {formatCurrency(cost.offer.originalPrice, cost.offer.currency)}</div>
                        )}
                        <div className="small text-muted">Validade: {formatDate(cost.offer.expiresAt)}</div>
                        {offerUrl ? <a href={offerUrl} target="_blank" rel="noopener noreferrer">Abrir oferta na loja</a> : <div className="small text-muted">Link da oferta indisponível.</div>}
                        {cost.reason && <div className="small text-warning">{cost.reason}</div>}
                        <div className={styles.costList}>
                          {cost.estimates.map((estimate) => (
                            <div key={estimate.mode}>
                              <strong>{modeName(estimate.mode)}:</strong> {formatCurrency(estimate.total, estimate.currency)} total
                              {estimate.mode === "online"
                                ? ` (${estimate.copies} cópias; ${formatCurrency(estimate.perParticipant, estimate.currency)} por participante)`
                                : ` (1 cópia compartilhada; estimativa de ${formatCurrency(estimate.perParticipant, estimate.currency)} por participante)`}
                              <div className={estimate.budgetStatus === "over_budget" ? styles.overBudget : styles.withinBudget}>
                                {estimate.budgetStatus === "within_budget" ? "Dentro dos orçamentos informados (estimativa)." :
                                  estimate.budgetStatus === "over_budget" ? "Acima de um ou mais orçamentos informados." :
                                    estimate.budgetStatus === "not_comparable" ? "Orçamento não comparável à moeda da oferta; sem conversão." :
                                      "Orçamento não informado."}
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                    <small className={styles.disclaimer}>A oferta relaciona jogo e loja, não uma plataforma específica. O total é indicativo e não garante preço/plataforma de compra.</small>
                  </div>
                </div>
              </article>
            );
          })}

          {unknownResults.length > 0 && (
            <section className={styles.unknownSection}>
              <h2>Dados insuficientes para confirmar</h2>
              <p>Estes jogos não são recomendações positivas; não há dados cadastrados suficientes para provar a compatibilidade. Mostrando até 12 de {unknownResults.length} registros.</p>
              {unknownResults.slice(0, 12).map(({ game, compatibility }) => (
                <div className={styles.unknownRow} key={game.id}>
                  <strong>{game.title}</strong>
                  <span>{compatibility.reasons.join(" ")}</span>
                </div>
              ))}
            </section>
          )}
        </section>
      )}
    </main>
  );
}
