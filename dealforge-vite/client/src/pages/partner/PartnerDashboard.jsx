import { useState, useEffect } from 'react';
import { api } from '../../services/api';

export default function PartnerDashboard() {
  const [codes, setCodes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newCode, setNewCode] = useState({ code: '', discount: '', description: '', platform: 'Steam', expiry: '', maxUses: 500 });

  useEffect(() => {
    api.getPromoCodes().then(c => setCodes(c.filter(x => x.partnerId === 1)));
  }, []);

  const genCode = () => {
    const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const code = 'STM' + Array.from({ length: 5 }, () => c[Math.floor(Math.random() * c.length)]).join('');
    setNewCode(p => ({ ...p, code }));
  };

  const handleCreate = () => {
    setCodes(prev => [{ ...newCode, id: Date.now(), uses: 0, isActive: true, partnerId: 1 }, ...prev]);
    setShowModal(false);
    setNewCode({ code: '', discount: '', description: '', platform: 'Steam', expiry: '', maxUses: 500 });
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: '1.6rem', margin: 0 }}>Dashboard Parceiro</h1>
          <p style={{ color: 'var(--df-text-muted)', fontSize: '0.85rem', margin: 0 }}>Visão geral das suas promoções</p>
        </div>
        <button className="btn-df-primary" onClick={() => setShowModal(true)}>
          <i className="bi bi-plus-lg" /> Criar Código
        </button>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Meus Códigos', value: codes.length + 2, icon: 'bi-ticket-perforated-fill', color: 'var(--df-orange)' },
          { label: 'Usos Totais', value: '1.210', icon: 'bi-graph-up', color: '#52d952' },
          { label: 'Promoções Ativas', value: 18, icon: 'bi-tag-fill', color: '#61aef7' },
          { label: 'Comissão do Mês', value: 'R$ 11.4k', icon: 'bi-cash-stack', color: '#c36ffa' },
        ].map((s, i) => (
          <div className="col-6 col-md-3" key={i}>
            <div className="df-stat-card">
              <div className="stat-icon" style={{ background: s.color + '22' }}>
                <i className={`bi ${s.icon}`} style={{ color: s.color }} />
              </div>
              <div className="stat-value" style={{ fontSize: '1.4rem' }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Wallet */}
      <div className="df-wallet-card mb-4">
        <div className="d-flex justify-content-between align-items-start">
          <div>
            <div style={{ fontSize: '0.75rem', fontFamily: 'var(--df-font-display)', fontWeight: 700, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 4 }}>Saldo DealForge</div>
            <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, fontSize: '2.2rem', color: 'white' }}>R$ 3.842,50</div>
            <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>12.000 pontos acumulados</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 700, fontSize: '0.8rem', color: 'rgba(255,255,255,0.6)' }}>Última atualização</div>
            <div style={{ color: 'white', fontSize: '0.85rem', fontWeight: 600 }}>Hoje, 14:32</div>
          </div>
        </div>
        <div className="d-flex gap-2 mt-3">
          <button className="btn-df-secondary" style={{ fontSize: '0.82rem', borderColor: 'rgba(255,255,255,0.4)', color: 'white' }}>
            <i className="bi bi-arrow-up-circle me-1" /> Sacar
          </button>
          <button className="btn-df-secondary" style={{ fontSize: '0.82rem', borderColor: 'rgba(255,255,255,0.4)', color: 'white' }}>
            <i className="bi bi-receipt me-1" /> Extrato
          </button>
        </div>
      </div>

      {/* My Codes */}
      <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 800, fontSize: '1.1rem', color: 'white', marginBottom: '1rem' }}>🎟️ Meus Códigos</div>
      <div className="row g-3">
        {[...codes, { id: 'demo1', code: 'STEAM15', discount: '15% OFF', description: '15% em jogos Steam', platform: 'Steam', expiry: '2025-03-31', uses: 890, maxUses: 2000, isActive: true }].map(code => (
          <div className="col-md-6" key={code.id}>
            <div className="df-promo-card">
              <div className="d-flex justify-content-between mb-2">
                <div>
                  <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, fontSize: '1rem', color: 'var(--df-orange)' }}>{code.discount}</div>
                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)' }}>{code.description}</div>
                </div>
                <span className={`df-badge ${code.isActive ? 'badge-partner' : 'badge-user'}`}>{code.isActive ? 'ATIVO' : 'INATIVO'}</span>
              </div>
              <div className="df-promo-code mb-2">{code.code}</div>
              <div style={{ marginBottom: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}>
                  <span>{code.uses} usos</span><span>{code.maxUses} máx.</span>
                </div>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.15)', borderRadius: 2 }}>
                  <div style={{ height: '100%', width: `${Math.min((code.uses / code.maxUses) * 100, 100)}%`, background: 'var(--df-orange)', borderRadius: 2 }} />
                </div>
              </div>
              <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.4)' }}>Expira: {code.expiry}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'var(--df-bg-card)', borderRadius: 'var(--df-radius)', border: '1px solid var(--df-border)', padding: '1.75rem', width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, margin: 0 }}>Criar Código Promo</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--df-text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}><i className="bi bi-x" /></button>
            </div>
            <div className="mb-3">
              <label className="df-form-label">Código</label>
              <div className="d-flex gap-2">
                <input className="df-form-control" value={newCode.code} onChange={e => setNewCode(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="EX: STM2025" />
                <button className="btn-df-ghost" onClick={genCode}><i className="bi bi-arrow-repeat" /></button>
              </div>
            </div>
            <div className="row g-3 mb-3">
              <div className="col-6">
                <label className="df-form-label">Desconto</label>
                <input className="df-form-control" value={newCode.discount} onChange={e => setNewCode(p => ({ ...p, discount: e.target.value }))} placeholder="Ex: 15% OFF" />
              </div>
              <div className="col-6">
                <label className="df-form-label">Expiração</label>
                <input className="df-form-control" type="date" value={newCode.expiry} onChange={e => setNewCode(p => ({ ...p, expiry: e.target.value }))} />
              </div>
            </div>
            <div className="mb-3">
              <label className="df-form-label">Descrição</label>
              <input className="df-form-control" value={newCode.description} onChange={e => setNewCode(p => ({ ...p, description: e.target.value }))} placeholder="Descreva o cupom..." />
            </div>
            <div className="mb-4">
              <label className="df-form-label">Máx. de Usos</label>
              <input className="df-form-control" type="number" value={newCode.maxUses} onChange={e => setNewCode(p => ({ ...p, maxUses: Number(e.target.value) }))} />
            </div>
            <div className="d-flex gap-2">
              <button className="btn-df-primary flex-grow-1 justify-content-center" onClick={handleCreate}>
                <i className="bi bi-check-lg" /> Criar Código
              </button>
              <button className="btn-df-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
