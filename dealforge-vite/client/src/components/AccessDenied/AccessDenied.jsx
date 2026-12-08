import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function AccessDenied() {
  const { role, logout } = useAuth();
  const fallback = role === "admin" || role === "partner" ? "/admin" : "/";

  return (
    <div
      style={{
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1rem",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          textAlign: "center",
          background: "var(--df-surface)",
          border: "1px solid var(--df-border)",
          borderRadius: "var(--df-radius)",
          padding: "2.5rem 2rem",
        }}
      >
        <i
          className="bi bi-shield-lock"
          style={{
            display: "block",
            fontSize: "2.5rem",
            color: "var(--df-orange)",
            marginBottom: "1rem",
          }}
        />
        <h1
          style={{
            fontFamily: "var(--df-font-display)",
            fontWeight: 900,
            fontSize: "1.35rem",
            color: "var(--df-text-primary)",
            marginBottom: "0.75rem",
          }}
        >
          Acesso negado
        </h1>
        <p
          style={{
            color: "var(--df-text-muted)",
            fontSize: "0.92rem",
            lineHeight: 1.6,
            marginBottom: "1.5rem",
          }}
        >
          Sua conta não tem permissão para acessar esta área.
        </p>
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Link
            to={fallback}
            className="btn-df-ghost"
            style={{ textDecoration: "none" }}
          >
            Voltar
          </Link>
          <button type="button" className="btn-df-ghost" onClick={logout}>
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}
