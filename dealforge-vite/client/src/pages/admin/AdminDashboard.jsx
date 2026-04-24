import { useState, useEffect } from 'react';
import { api } from '../../services/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.getStats().then(setStats);
  }, []);

  if (!stats) return (
    <div className="d-flex align-items-center justify-content-center" style={{ minHeight: 300 }}>
      <div className="spinner-border" style={{ color: 'var(--df-orange)' }} />
    </div>
  );

  const statCards = [
    { label: 'Total de Jogos', value: stats.totalGames.toLocaleString(), icon: 'bi-controller', color: 'var(--df-orange)', change: '+24 este mês', changeColor: '#52d952' },
    { label: 'Promoções Ativas', value: stats.activePromotions, icon: 'bi-tag-fill', color: '#52d952', change: '+12 este mês', changeColor: '#52d952' },
    { label: 'Usuários Totais', value: stats.totalUsers.toLocaleString(), icon: 'bi-people-fill', color: '#61aef7', change: '+1.240 este mês', changeColor: '#52d952' },
    { label: 'Parceiros', value: stats.totalPartners, icon: 'bi-building-fill', color: '#c36ffa', change: '+1 este mês', changeColor: '#52d952' },
    { label: 'Receita Mensal', value: `R$ ${(stats.monthlyRevenue / 1000).toFixed(1)}k`, icon: 'bi-cash-stack', color: 'var(--df-orange)', change: '+18% vs mês anterior', changeColor: '#52d952' },
    { label: 'Desconto Médio', value: `${stats.avgDiscount}%`, icon: 'bi-percent', color: '#ff6b9d', change: 'Média geral', changeColor: 'var(--df-text-muted)' },
    { label: 'Códigos Gerados', value: stats.codesGenerated, icon: 'bi-ticket-perforated-fill', color: '#ffc107', change: '+34 esta semana', changeColor: '#52d952' },
    { label: 'Top Plataforma', value: stats.topPlatform, icon: 'bi-pc-display', color: '#1b9be8', change: 'Por volume de vendas', changeColor: 'var(--df-text-muted)' },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="df-title" style={{ fontSize: '1.6rem', margin: 0 }}>Dashboard</h1>
          <p style={{ color: 'var(--df-text-muted)', fontSize: '0.85rem', margin: 0 }}>Visão geral da plataforma</p>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--df-text-muted)', background: 'var(--df-surface)', padding: '0.4rem 0.85rem', borderRadius: 20, border: '1px solid var(--df-border)' }}>
          <i className="bi bi-calendar3 me-1" /> Março 2026
        </div>
      </div>

      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        {statCards.map((s, i) => (
          <div className="col-6 col-lg-3" key={i}>
            <div className="df-stat-card">
              <div className="stat-icon" style={{ background: s.color + '22' }}>
                <i className={`bi ${s.icon}`} style={{ color: s.color }} />
              </div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-change" style={{ color: s.changeColor }}>{s.change}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Two columns */}
      <div className="row g-4">
        {/* Recent activity */}
        <div className="col-lg-7">
          <div style={{ background: 'var(--df-bg-card)', borderRadius: 'var(--df-radius)', border: '1px solid var(--df-border)', padding: '1.25rem' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 800, fontSize: '1rem', color: 'white' }}>📊 Atividade Recente</div>
            </div>
            {[
              { action: 'Novo usuário cadastrado', user: 'Lucas Fernandes', time: '2 min atrás', icon: 'bi-person-plus-fill', color: '#52d952' },
              { action: 'Código FORGE20 utilizado', user: 'Ana Lima', time: '15 min atrás', icon: 'bi-ticket-perforated-fill', color: 'var(--df-orange)' },
              { action: 'Parceiro Steam atualizou 12 promoções', user: 'Sistema', time: '1h atrás', icon: 'bi-arrow-repeat', color: '#61aef7' },
              { action: 'Novo jogo adicionado: Starfield', user: 'João Silva', time: '3h atrás', icon: 'bi-controller', color: '#c36ffa' },
              { action: 'Código NINTENDO10 expirou', user: 'Sistema', time: '6h atrás', icon: 'bi-exclamation-triangle-fill', color: '#ffc107' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0', borderBottom: i < 4 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: item.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className={`bi ${item.icon}`} style={{ color: item.color, fontSize: '0.9rem' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.82rem', color: 'white', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.action}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--df-text-muted)' }}>{item.user}</div>
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--df-text-muted)', flexShrink: 0 }}>{item.time}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Platform distribution */}
        <div className="col-lg-5">
          <div style={{ background: 'var(--df-bg-card)', borderRadius: 'var(--df-radius)', border: '1px solid var(--df-border)', padding: '1.25rem', marginBottom: '1rem' }}>
            <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 800, fontSize: '1rem', color: 'white', marginBottom: '1rem' }}>🎯 Distribuição por Plataforma</div>
            {[
              { name: 'Steam', pct: 42, color: '#1b9be8' },
              { name: 'PlayStation', pct: 28, color: '#003791' },
              { name: 'Xbox', pct: 18, color: '#107c10' },
              { name: 'Nintendo', pct: 8, color: '#e4000f' },
              { name: 'GOG', pct: 4, color: '#c36ffa' },
            ].map(p => (
              <div key={p.name} className="mb-2">
                <div className="d-flex justify-content-between mb-1" style={{ fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--df-text-secondary)', fontWeight: 600 }}>{p.name}</span>
                  <span style={{ color: 'white', fontWeight: 700 }}>{p.pct}%</span>
                </div>
                <div style={{ height: 6, background: 'var(--df-surface)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${p.pct}%`, background: p.color, borderRadius: 3, transition: 'width 0.5s' }} />
                </div>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          <div style={{ background: 'var(--df-bg-card)', borderRadius: 'var(--df-radius)', border: '1px solid var(--df-border)', padding: '1.25rem' }}>
            <div style={{ fontFamily: 'var(--df-font-display)', fontWeight: 800, fontSize: '1rem', color: 'white', marginBottom: '0.75rem' }}>⚡ Ações Rápidas</div>
            <div className="d-flex flex-column gap-2">
              {[
                { label: 'Criar Código Promo', icon: 'bi-plus-circle', color: 'var(--df-orange)' },
                { label: 'Adicionar Parceiro', icon: 'bi-building-add', color: '#52d952' },
                { label: 'Exportar Relatório', icon: 'bi-download', color: '#61aef7' },
              ].map(a => (
                <button key={a.label} className="btn-df-ghost text-start" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <i className={`bi ${a.icon}`} style={{ color: a.color }} />
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
