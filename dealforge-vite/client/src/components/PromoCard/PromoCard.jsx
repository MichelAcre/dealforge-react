import style from "./PromoCard.module.css";

export default function PromoCard({ promo, copiedCode, onCopy }) {
  const rawPlatforms =
    Array.isArray(promo.stores) && promo.stores.length > 0
      ? promo.stores
      : promo.platforms ?? promo.platform;

  const platforms = Array.isArray(rawPlatforms)
    ? rawPlatforms
        .map((item) => (typeof item === "string" ? item : item?.name))
        .filter(Boolean)
    : typeof rawPlatforms === "string"
      ? rawPlatforms.split(",").map((item) => item.trim()).filter(Boolean)
      : rawPlatforms?.name
        ? [rawPlatforms.name]
        : [];

  const formatExpiry = (value) => {
    if (!value) return null;

    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      const [year, month, day] = value.slice(0, 10).split("-");
      return `${day}/${month}/${year}`;
    }

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
      return value;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat("pt-BR").format(date);
  };

  const discount =
    typeof promo.discount === "number"
      ? `${promo.discount}% OFF`
      : promo.discount || "Oferta";

  return (
    <div className={style.card}>
      {/* Informações principais */}
      <div className={style.header}>
        <div className={style.meta}>
          <span className={style.status}>ATIVO</span>

          {promo.expiry && (
            <span className={style.expiry}>
              · Expira em {formatExpiry(promo.expiry)}
            </span>
          )}
        </div>

        <div className={style.mainInfo}>
          <div className={style.discountArea}>
            <div className={style.discount}>{discount}</div>

            {promo.description && (
              <div className={style.description}>
                {promo.description}
              </div>
            )}
          </div>

          <div className={style.platformArea}>
            <strong>Lojas / Plataformas:</strong>

            <div className={style.platforms}>
              {platforms.length > 0 ? (
                platforms.map((platform, index) => (
                  <span key={`${platform}-${index}`}>{platform}</span>
                ))
              ) : (
                <span>Não informado</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Código promocional */}
      <div className={style.code}>
        <i className="bi bi-file-earmark" />

        <strong>{promo.code || "Código indisponível"}</strong>

        <i className="bi bi-file-earmark" />
      </div>

      {/* Botão de copiar */}
      <button
        type="button"
        className={style.copyButton}
        onClick={() => onCopy(promo.code)}
        disabled={!promo.code}
      >
        <i
          className={`bi ${
            copiedCode ? "bi-check2" : "bi-copy"
          }`}
        />

        {copiedCode ? "Copiado!" : "Copiar"}
      </button>

      {/* Informações adicionais */}
      {promo.uses != null && promo.maxUses != null && (
        <div className={style.footer}>
          {promo.uses}/{promo.maxUses} usos
        </div>
      )}
    </div>
  );
}