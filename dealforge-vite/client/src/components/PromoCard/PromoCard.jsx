import style from "./PromoCard.module.css";

export default function PromoCard({ promo, copiedCode, onCopy }) {
  return (
    <div className={style.card}>
      <div className="d-flex justify-content-between align-items-start mb-2">
        <div>
          <div className={style.discount}>
            {promo.discount}
          </div>

          <div className={style.description}>
            {promo.description}
          </div>

          <div className={style.platform}>
            Plataforma: {promo.platform}
          </div>
        </div>

        <span className="df-badge badge-partner">
          ATIVO
        </span>
      </div>

      <div
        className={style.code}
        onClick={() => onCopy(promo.code)}
      >
        {copiedCode ? "✓ COPIADO!" : promo.code}
      </div>

      <div className={style.footer}>
        Expira em: {promo.expiry} · {promo.uses}/{promo.maxUses} usos
      </div>
    </div>
  );
}
