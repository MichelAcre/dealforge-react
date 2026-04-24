import { useState, useEffect } from 'react';
import { api } from '../../services/api';

export default function AdminPartners() {
  const [partners, setPartners] = useState([]);

  useEffect(() => {
    api.getPartners().then(setPartners);
  }, []);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: '1.6rem', margin: 0 }}>Parceiros</h1>
          <p style={{ color: 'var(--df-text-muted)', fontSize: '0.85rem', margin: 0 }}>Plataformas e lojas integradas</p>
        </div>
        <button className="btn-df-primary" style={{ fontSize: '0.85rem' }}>
          <i className="bi bi-plus-lg" /> Adicionar Parceiro
        </button>
      </div>

      <div className="row g-3">
        {partners.map(p => (
          <div className="col-sm-6 col-xl-4" key={p.id}>
            <div className="df-partner-card">
              <div className="df-partner-logo" style={{ background: p.color }}>
                <span style={{ color: p.logoColor }}>{p.logo}</span>
              </div>
              <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, fontSize: '1.1rem', color: 'white', marginBottom: 4 }}>{p.name}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--df-text-muted)', marginBottom: '0.75rem' }}>{p.category}</div>

              <div className="d-flex justify-content-center gap-3 mb-3">
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, color: 'var(--df-orange)', fontSize: '1.1rem' }}>{p.activeDeals}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--df-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Promoções</div>
                </div>
                <div style={{ width: 1, background: 'var(--df-border)' }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, color: '#52d952', fontSize: '1.1rem' }}>{p.commissionRate}%</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--df-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Comissão</div>
                </div>
              </div>

              <div style={{ background: 'rgba(255,76,0,0.1)', borderRadius: 8, padding: '0.4rem 0.75rem', marginBottom: '0.75rem', fontSize: '0.78rem', color: 'var(--df-orange)', fontWeight: 700, textAlign: 'center' }}>
                {p.discount}
              </div>

              <div className="d-flex gap-2 justify-content-center">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.72rem', color: p.status === 'active' ? '#52d952' : '#ff4444' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
                  {p.status === 'active' ? 'Ativo' : 'Inativo'}
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--df-text-muted)' }}>· Desde {p.joinedAt}</span>
              </div>

              <div className="d-flex gap-2 mt-3">
                <button className="btn-df-ghost" style={{ flex: 1, fontSize: '0.8rem' }}><i className="bi bi-pencil me-1" />Editar</button>
                <button className="btn-df-ghost" style={{ flex: 1, fontSize: '0.8rem' }}><i className="bi bi-bar-chart me-1" />Stats</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
