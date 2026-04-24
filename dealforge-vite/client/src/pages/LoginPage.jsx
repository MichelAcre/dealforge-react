import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage({ onClose }) {
  const [mode, setMode] = useState('login'); // login | register
  const [role, setRole] = useState('user');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    login(role);
    setLoading(false);
    onClose?.();
  };

  return (
    <div className="df-login-page" style={{ minHeight: '100vh', padding: '1rem' }}>
      <div className="df-login-card">
        {/* Logo */}
        <div className="text-center mb-4">
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--df-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--df-font-display)', fontWeight: 900, fontSize: '1.4rem', color: 'white', margin: '0 auto 0.75rem' }}>DF</div>
          <h2 style={{ fontFamily: 'var(--df-font-display)', fontWeight: 900, fontSize: '2rem', color: 'white', margin: 0, lineHeight: 1 }}>
            {mode === 'login' ? 'Entrar' : 'Crie sua conta'}
          </h2>
          <p style={{ color: 'var(--df-text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
            {mode === 'login' ? 'Bem-vindo de volta ao DealForge' : 'Aproveite ofertas e ganhe pontos'}
          </p>
        </div>

        {mode === 'register' && (
          <div className="mb-3">
            <label className="df-form-label">Nome de usuário</label>
            <input className="df-form-control" placeholder="Seu nome..." />
          </div>
        )}

        <div className="mb-3">
          <label className="df-form-label">E-mail</label>
          <input className="df-form-control" type="email" placeholder="seu@email.com" />
        </div>

        <div className="mb-3">
          <label className="df-form-label">Senha</label>
          <input className="df-form-control" type="password" placeholder="••••••••" />
        </div>

        {mode === 'register' && (
          <>
            <div className="mb-3">
              <label className="df-form-label">Confirmar senha</label>
              <input className="df-form-control" type="password" placeholder="••••••••" />
            </div>
            <div className="mb-3">
              <label className="df-form-label">Data de nascimento</label>
              <input className="df-form-control" type="date" />
            </div>
          </>
        )}

        {/* Demo: role selector */}
        <div className="mb-3">
          <label className="df-form-label">Entrar como (demo)</label>
          <select className="df-form-control" value={role} onChange={e => setRole(e.target.value)}>
            <option value="user">Usuário</option>
            <option value="admin">Administrador</option>
            <option value="partner">Parceiro</option>
          </select>
        </div>

        <button className="btn-df-primary w-100 justify-content-center mb-3" style={{ borderRadius: 'var(--df-radius)' }} onClick={handleLogin} disabled={loading}>
          {loading ? <><span className="spinner-border spinner-border-sm me-2" />{mode === 'login' ? 'Entrando...' : 'Criando conta...'}</> : (mode === 'login' ? 'Entrar' : 'Cadastrar-se')}
        </button>

        <div className="df-or-divider">ou</div>

        <button className="social-login-btn">
          <div className="social-icon"><i className="bi bi-google" style={{ color: '#ea4335' }} /></div>
          Entrar com a Conta Google
        </button>

        {mode === 'login' && (
          <button className="social-login-btn" onClick={() => setMode('register')}>
            <div className="social-icon"><i className="bi bi-building" style={{ color: 'var(--df-orange)' }} /></div>
            Cadastrar Empresa / Parceiro
          </button>
        )}

        <div className="text-center mt-3" style={{ fontSize: '0.85rem', color: 'var(--df-text-muted)' }}>
          {mode === 'login' ? (
            <>Não tem conta? <button onClick={() => setMode('register')} style={{ background: 'none', border: 'none', color: 'var(--df-orange)', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--df-font-display)' }}>Criar conta</button></>
          ) : (
            <>Já tem conta? <button onClick={() => setMode('login')} style={{ background: 'none', border: 'none', color: 'var(--df-orange)', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--df-font-display)' }}>Entrar</button></>
          )}
        </div>
      </div>
    </div>
  );
}
