import { useState, useEffect } from 'react';
import { api } from '../../services/api';

const PLATFORMS = ['Todas', 'Steam', 'Xbox', 'PlayStation', 'Nintendo', 'GOG'];

function CodeFormModal({ onClose, onSave }) {
  const [form, setForm] = useState({ code: '', discount: '', description: '', platform: 'Todas', expiry: '', maxUses: 1000 });

  const genCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const code = 'DF' + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    setForm(f => ({ ...f, code }));
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: 'var(--df-bg-card)', borderRadius: 'var(--df-radius)', border: '1px solid var(--df-border)', padding: '1.75rem', width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h3 style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, margin: 0 }}>🎟️ Novo Código Promo</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--df-text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}><i className="bi bi-x" /></button>
        </div>
        <div className="mb-3">
          <label className="df-form-label">Código</label>
          <div className="d-flex gap-2">
            <input className="df-form-control" placeholder="EX: FORGE20" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} />
            <button className="btn-df-ghost" onClick={genCode} title="Gerar código aleatório"><i className="bi bi-arrow-repeat" /></button>
          </div>
        </div>
        <div className="row g-3 mb-3">
          <div className="col-6">
            <label className="df-form-label">Desconto</label>
            <input className="df-form-control" placeholder="Ex: 20% OFF" value={form.discount} onChange={e => setForm(f => ({ ...f, discount: e.target.value }))} />
          </div>
          <div className="col-6">
            <label className="df-form-label">Plataforma</label>
            <select className="df-form-control" value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))}>
              {PLATFORMS.map(p => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="mb-3">
          <label className="df-form-label">Descrição</label>
          <input className="df-form-control" placeholder="Descrição do cupom..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
        </div>
        <div className="row g-3 mb-4">
          <div className="col-6">
            <label className="df-form-label">Data de Expiração</label>
            <input className="df-form-control" type="date" value={form.expiry} onChange={e => setForm(f => ({ ...f, expiry: e.target.value }))} />
          </div>
          <div className="col-6">
            <label className="df-form-label">Máx. de Usos</label>
            <input className="df-form-control" type="number" value={form.maxUses} onChange={e => setForm(f => ({ ...f, maxUses: Number(e.target.value) }))} />
          </div>
        </div>
        <div className="d-flex gap-2">
          <button className="btn-df-primary flex-grow-1 justify-content-center" onClick={() => { onSave(form); onClose(); }}>
            <i className="bi bi-check-lg" /> Criar Código
          </button>
          <button className="btn-df-secondary" onClick={onClose}>Cancelar</button>
        </div>
      </div>
    </div>
  );
}

export default function AdminCodes() {
  const [codes, setCodes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    api.getPromoCodes().then(setCodes);
  }, []);

  const handleSave = (data) => {
    const newCode = { ...data, id: Date.now(), uses: 0, isActive: true };
    setCodes(c => [newCode, ...c]);
  };

  const toggleCode = (id) => setCodes(c => c.map(x => x.id === id ? { ...x, isActive: !x.isActive } : x));
  const deleteCode = (id) => setCodes(c => c.filter(x => x.id !== id));

  const copyCode = (code) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: '1.6rem', margin: 0 }}>Códigos Promocionais</h1>
          <p style={{ color: 'var(--df-text-muted)', fontSize: '0.85rem', margin: 0 }}>Gerencie e gere cupons de desconto</p>
        </div>
        <button className="btn-df-primary" style={{ fontSize: '0.85rem' }} onClick={() => setShowModal(true)}>
          <i className="bi bi-plus-lg" /> Novo Código
        </button>
      </div>

      {/* Stats row */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total de Códigos', value: codes.length, color: 'var(--df-orange)', icon: 'bi-ticket-perforated-fill' },
          { label: 'Ativos', value: codes.filter(c => c.isActive).length, color: '#52d952', icon: 'bi-check-circle-fill' },
          { label: 'Expirados', value: codes.filter(c => !c.isActive).length, color: '#ff4444', icon: 'bi-x-circle-fill' },
          { label: 'Total de Usos', value: codes.reduce((a, c) => a + c.uses, 0).toLocaleString(), color: '#61aef7', icon: 'bi-graph-up' },
        ].map((s, i) => (
          <div className="col-6 col-md-3" key={i}>
            <div className="df-stat-card">
              <div className="stat-icon" style={{ background: s.color + '22' }}>
                <i className={`bi ${s.icon}`} style={{ color: s.color }} />
              </div>
              <div className="stat-value" style={{ fontSize: '1.5rem' }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Codes grid */}
      <div className="row g-3">
        {codes.map(code => (
          <div className="col-md-6 col-xl-4" key={code.id}>
            <div className="df-promo-card" style={{ opacity: code.isActive ? 1 : 0.6 }}>
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, fontSize: '1.15rem', color: 'var(--df-orange)' }}>{code.discount}</div>
                  <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>{code.description}</div>
                </div>
                <div className="d-flex flex-column align-items-end gap-1">
                  <span className={`df-badge ${code.isActive ? 'badge-partner' : 'badge-user'}`}>{code.isActive ? 'ATIVO' : 'INATIVO'}</span>
                  <span style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.5)' }}>{code.platform}</span>
                </div>
              </div>

              {/* Code display */}
              <div className="df-promo-code mb-2" onClick={() => copyCode(code.code)}>
                <i className="bi bi-clipboard me-2" style={{ fontSize: '0.85rem' }} />
                {copied === code.code ? '✓ COPIADO!' : code.code}
              </div>

              {/* Progress bar */}
              <div className="mb-2">
                <div className="d-flex justify-content-between mb-1" style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)' }}>
                  <span>{code.uses} usos</span>
                  <span>{code.maxUses} máx.</span>
                </div>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.15)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.min((code.uses / code.maxUses) * 100, 100)}%`, background: code.uses >= code.maxUses ? '#ff4444' : 'var(--df-orange)', borderRadius: 2 }} />
                </div>
              </div>

              <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.4)', marginBottom: '0.75rem' }}>
                Expira: {code.expiry}
              </div>

              <div className="d-flex gap-2">
                <button className="btn-df-ghost" style={{ fontSize: '0.75rem', flex: 1 }} onClick={() => toggleCode(code.id)}>
                  <i className={`bi ${code.isActive ? 'bi-pause-circle' : 'bi-play-circle'} me-1`} />
                  {code.isActive ? 'Pausar' : 'Ativar'}
                </button>
                <button className="btn-df-ghost" style={{ fontSize: '0.75rem', padding: '0.4rem 0.6rem', color: '#ff4444' }} onClick={() => deleteCode(code.id)}>
                  <i className="bi bi-trash" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && <CodeFormModal onClose={() => setShowModal(false)} onSave={handleSave} />}
    </div>
  );
}
