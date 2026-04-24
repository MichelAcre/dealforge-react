import { platformIcons } from '../../data/mockData';
import style from "./GameDetailModal.module.css"

export default function GameDetailModal({ game, onClose }) {
  if (!game) return null;

  const platforms = Object.entries(game.platforms);
  const sorted = [...platforms].sort((a, b) => a[1].price - b[1].price);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 2000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={onClose}>
      <div
        style={{ background: 'var(--df-bg-secondary)', borderRadius: '30px 30px 0 0', maxWidth: 600, width: '100%', maxHeight: '90vh', overflow: 'auto', padding: '1.5rem' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Handle bar */}
        <div style={{ width: 40, height: 4, background: 'var(--df-border)', borderRadius: 2, margin: '0 auto 1.25rem' }} />

        {/* Header image */}
        <div style={{ position: 'relative', borderRadius: 'var(--df-radius)', overflow: 'hidden', marginBottom: '1rem', height: 180 }}>
          <img src={game.coverImage} alt={game.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)' }} />
          <button onClick={onClose} style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', width: 32, height: 32, color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="bi bi-x" style={{ fontSize: '1.2rem' }} />
          </button>
          {game.bestPrice?.discount > 0 && (
            <div className="df-discount-badge">{game.bestPrice.discount}% OFF!</div>
          )}
        </div>

        <div className="d-flex justify-content-between align-items-start mb-3">
          <div>
            <h2 style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, fontSize: '1.5rem', color: 'white', margin: 0 }}>{game.title}</h2>
            <div style={{ color: 'var(--df-text-muted)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: 4 }}>{game.developer}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
              <i className="bi bi-star-fill" style={{ color: '#ffc107', fontSize: '0.75rem' }} />
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'white' }}>{game.rating}</span>
            </div>
          </div>
          <button style={{ background: 'none', border: '1px solid var(--df-border)', borderRadius: 'var(--df-radius-sm)', color: 'var(--df-text-secondary)', padding: '0.4rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
            <i className="bi bi-heart" /> Lista de Desejo
          </button>
        </div>

        {/* Genre Tags */}
        <div className="d-flex gap-2 flex-wrap mb-3">
          {game.genre.map(g => <span key={g} className="platform-badge">{g}</span>)}
          {game.tags?.map(t => <span key={t} className="platform-badge" style={{ background: 'rgba(255,255,255,0.08)', color: 'var(--df-text-secondary)' }}>{t}</span>)}
        </div>

        {/* Description */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'var(--df-text-secondary)', marginBottom: '0.4rem' }}>Sinopse</div>
          <p style={{ fontSize: '0.85rem', color: 'var(--df-text-secondary)', lineHeight: 1.6, margin: 0 }}>{game.description}</p>
        </div>

        {/* Price Comparison */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'white', marginBottom: '0.75rem' }}>
            💰 Comparar Preços
          </div>
          <div className="df-price-compare-card">
            {sorted.map(([key, val], index) => {
              const pInfo = platformIcons[key] || { icon: 'bi-controller', color: '#555', label: key };
              return (
                <div key={key} className={`df-platform-row ${index === 0 ? 'df-best-price' : ''}`}>
                  <div className="d-flex align-items-center gap-3">
                    <div className="df-platform-icon" style={{ background: pInfo.color + '33', color: 'white', fontSize: '1.1rem' }}>
                      <i className={`bi ${pInfo.icon}`} />
                    </div>
                    <div>
                      <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'white' }}>{pInfo.label}</div>
                      {index === 0 && <div style={{ fontSize: '0.65rem', color: 'var(--df-orange)', fontWeight: 700 }}>MELHOR PREÇO</div>}
                    </div>
                  </div>
                  <div className="text-end">
                    <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, fontSize: '1rem', color: index === 0 ? 'var(--df-orange)' : 'white' }}>
                      R$ {val.price.toFixed(2)}
                    </div>
                    {val.discount > 0 && (
                      <div style={{ fontSize: '0.7rem' }}>
                        <span style={{ textDecoration: 'line-through', color: 'var(--df-text-muted)' }}>R$ {val.originalPrice.toFixed(2)}</span>
                        <span style={{ color: '#52d952', marginLeft: 4, fontWeight: 700 }}>-{val.discount}%</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* System Requirements */}
        {game.sysReqs && (
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'white', marginBottom: '0.75rem' }}>💻 Requisitos de Sistema</div>
            <div style={{ background: 'var(--df-bg-card)', borderRadius: 'var(--df-radius-sm)', overflow: 'hidden', border: '1px solid var(--df-border)' }}>
              {Object.entries(game.sysReqs).map(([key, val]) => (
                <div key={key} style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.04)', padding: '0.55rem 0.85rem' }}>
                  <div style={{ width: 110, fontSize: '0.75rem', color: 'var(--df-text-muted)', fontWeight: 700, textTransform: 'capitalize', flexShrink: 0 }}>{key}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--df-text-secondary)' }}>{val}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="d-flex gap-2">
          <a href="#" className="btn-df-primary flex-grow-1 justify-content-center" style={{ textDecoration: 'none', textAlign: 'center' }}>
            <i className="bi bi-cart-plus" /> Adicionar ao Carrinho
          </a>
          <a href="#" className="btn-df-secondary" style={{ textDecoration: 'none', textAlign: 'center' }}>
            <i className="bi bi-box-arrow-up-right" />
          </a>
        </div>
      </div>
    </div>
  );
}
