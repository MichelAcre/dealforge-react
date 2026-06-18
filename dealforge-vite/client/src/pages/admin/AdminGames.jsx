import { useState, useEffect } from 'react';
import { api } from '../../services/api';

export default function AdminGames() {
  const [games, setGames] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    api.getGames().then(r => setGames(r.data));
  }, []);

  const filtered = games.filter(g =>
    g.title.toLowerCase().includes(search.toLowerCase()) ||
    g.developer.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: '1.6rem', margin: 0 }}>Jogos</h1>
          <p style={{ color: 'var(--df-text-muted)', fontSize: '0.85rem', margin: 0 }}>{games.length} jogos cadastrados</p>
        </div>
        <button className="btn-df-primary" style={{ fontSize: '0.85rem' }} onClick={() => setShowModal(true)}>
          <i className="bi bi-plus-lg" /> Adicionar Jogo
        </button>
      </div>

      <div className="mb-3">
        <div className="position-relative" style={{ maxWidth: 400 }}>
          <input className="df-form-control" placeholder="Buscar jogo..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.25rem' }} />
          <i className="bi bi-search position-absolute" style={{ left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--df-text-muted)' }} />
        </div>
      </div>

      <div className="df-table">
        <table>
          <thead>
            <tr>
              <th>Jogo</th>
              <th className="d-none d-md-table-cell">Desenvolvedor</th>
              <th className="d-none d-sm-table-cell">Gênero</th>
              <th>Melhor Preço</th>
              <th className="d-none d-md-table-cell">Plataformas</th>
              <th className="d-none d-sm-table-cell">Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(g => (
              <tr key={g.id}>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <img src={g.coverImage} alt={g.title}
                      style={{ width: 48, height: 32, objectFit: 'cover', borderRadius: 6 }}
                      onError={e => { e.target.style.display = 'none'; }}
                    />
                    <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{g.title}</span>
                  </div>
                </td>
                <td className="d-none d-md-table-cell" style={{ color: 'var(--df-text-muted)', fontSize: '0.85rem' }}>{g.developer}</td>
                <td className="d-none d-sm-table-cell">
                  <div className="d-flex gap-1 flex-wrap">
                    {g.genre.slice(0, 2).map(genre => (
                      <span key={genre} className="platform-badge" style={{ fontSize: '0.62rem' }}>{genre}</span>
                    ))}
                  </div>
                </td>
                <td>
                  <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, color: 'var(--df-orange)', fontSize: '0.9rem' }}>R$ {g.bestPrice?.value.toFixed(2)}</div>
                  {g.bestPrice?.discount > 0 && <div style={{ fontSize: '0.7rem', color: '#52d952' }}>-{g.bestPrice.discount}%</div>}
                </td>
                <td className="d-none d-md-table-cell" style={{ fontSize: '0.78rem', color: 'var(--df-text-muted)' }}>
                  {Object.keys(g.platforms).join(', ')}
                </td>
                <td className="d-none d-sm-table-cell">
                  <span style={{ fontSize: '0.75rem', color: g.isOnSale ? 'var(--df-orange)' : 'var(--df-text-muted)', fontWeight: 700 }}>
                    {g.isOnSale ? '🔥 Em Promoção' : 'Normal'}
                  </span>
                </td>
                <td>
                  <div className="d-flex gap-1">
                    <button className="btn-df-ghost" style={{ padding: '0.3rem 0.5rem' }}><i className="bi bi-pencil" /></button>
                    <button className="btn-df-ghost" style={{ padding: '0.3rem 0.5rem', color: '#ff4444' }}><i className="bi bi-trash" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {
  showModal && (
    <div className="modal-overlay">

      <div className="modal-content">

        <h2>Novo Jogo</h2>

        <button
          onClick={() => setShowModal(false)}
        >
          Fechar
        </button>

      </div>

    </div>
  )
}
    </div>
  );
}
