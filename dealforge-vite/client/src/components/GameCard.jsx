import { useState } from 'react';
import { mockWishlist, platformIcons } from '../data/mockData';

export default function GameCard({ game, onClick }) {
  const [wished, setWished] = useState(mockWishlist.includes(game.id));

  const platforms = Object.keys(game.platforms);
  const bestPrice = game.bestPrice;

  const stopProp = (e) => e.stopPropagation();

  return (
    <div className="df-game-card" onClick={() => onClick?.(game)}>
      <div style={{ position: 'relative' }}>
        <img
          src={game.coverImage}
          alt={game.title}
          className="card-img"
          onError={e => { e.target.src = `https://via.placeholder.com/400x160/333/666?text=${encodeURIComponent(game.title)}`; }}
        />
        {bestPrice?.discount > 0 && (
          <div className="df-discount-badge">{bestPrice.discount}% OFF!</div>
        )}
        <button
          className={`df-wishlist-btn ${wished ? 'active' : ''}`}
          onClick={e => { stopProp(e); setWished(!wished); }}
          title="Lista de desejo"
        >
          <i className={`bi bi-heart${wished ? '-fill' : ''}`} />
        </button>
      </div>

      <div className="price-block">
        <div>
          <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.6)', fontFamily: 'var(--df-font-display)', fontWeight: 700, textTransform: 'uppercase' }}>Melhor preço</div>
          <div className="price-current">R$ {bestPrice?.value?.toFixed(2)}</div>
          {bestPrice?.discount > 0 && (
            <div className="price-original">
              R$ {(bestPrice.value / (1 - bestPrice.discount / 100)).toFixed(2)}
            </div>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.6)', fontFamily: 'var(--df-font-display)', fontWeight: 600 }}>{bestPrice?.platform}</div>
          {platforms.slice(0, 3).map(p => (
            <div key={p} style={{ fontSize: '0.7rem', color: 'var(--df-text-secondary)', marginTop: 1 }}>
              {platformIcons[p]?.label || p}
            </div>
          ))}
        </div>
      </div>

      <div className="card-body-custom">
        <div className="game-title">{game.title}</div>
        <div className="game-dev">{game.developer}</div>
        <div className="platform-badges mt-2">
          {game.genre.slice(0, 3).map(g => (
            <span key={g} className="platform-badge">{g}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
