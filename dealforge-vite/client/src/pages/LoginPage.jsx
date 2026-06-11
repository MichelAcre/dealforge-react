import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage({ onClose }) {
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);

  const { login, signUp } = useAuth();

  // campos controlados
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await login(email, password);

    setLoading(false);

    if (error) {
      alert(error.message);
      return;
    }

    onClose?.();
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("As senhas não coincidem");
      return;
    }

    setLoading(true);

    const { error } = await signUp(email, password, name);

    setLoading(false);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Conta criada com sucesso!");
    setMode("login");
  };

  return (
    <div className="df-login-page" style={{ minHeight: "100vh", padding: "1rem" }}>
      <div className="df-login-card">

        {/* Logo */}
        <div className="text-center mb-4">
          <div style={{
            width: 60,
            height: 60,
            borderRadius: "50%",
            background: "var(--df-orange)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: "1.4rem",
            color: "white",
            margin: "0 auto 0.75rem"
          }}>
            DF
          </div>

          <h2 style={{ fontSize: "2rem", color: "white", margin: 0 }}>
            {mode === "login" ? "Entrar" : "Criar conta"}
          </h2>

          <p style={{ color: "var(--df-text-muted)", fontSize: "0.85rem" }}>
            {mode === "login"
              ? "Bem-vindo de volta ao DealForge"
              : "Crie sua conta para começar"}
          </p>
        </div>

        {/* REGISTER NAME */}
        {mode === "register" && (
          <div className="mb-3">
            <label className="df-form-label">Nome</label>
            <input
              className="df-form-control"
              placeholder="Seu nome..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        )}

        {/* EMAIL */}
        <div className="mb-3">
          <label className="df-form-label">E-mail</label>
          <input
            className="df-form-control"
            type="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {/* PASSWORD */}
        <div className="mb-3">
          <label className="df-form-label">Senha</label>
          <input
            className="df-form-control"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {/* CONFIRM PASSWORD */}
        {mode === "register" && (
          <div className="mb-3">
            <label className="df-form-label">Confirmar senha</label>
            <input
              className="df-form-control"
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
        )}

        {/* BUTTON */}
        <button
          className="btn-df-primary w-100 justify-content-center mb-3"
          onClick={mode === "login" ? handleLogin : handleRegister}
          disabled={loading}
        >
          {loading
            ? mode === "login"
              ? "Entrando..."
              : "Criando conta..."
            : mode === "login"
            ? "Entrar"
            : "Cadastrar-se"}
        </button>

        {/* SWITCH MODE */}
        <div className="text-center mt-3">
          {mode === "login" ? (
            <button
              onClick={() => setMode("register")}
              style={{ background: "none", border: "none", color: "var(--df-orange)" }}
            >
              Criar conta
            </button>
          ) : (
            <button
              onClick={() => setMode("login")}
              style={{ background: "none", border: "none", color: "var(--df-orange)" }}
            >
              Já tenho conta
            </button>
          )}
        </div>

      </div>
    </div>
  );
}