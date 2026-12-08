import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import VisualPreferences from "../../components/Settings/VisualPreferences";
import { useAuth } from "../../context/AuthContext";
import { useNotification } from "../../context/NotificationContext";
import { formatDateTime } from "../../services/formatting";

const ROLE_LABELS = {
  user: "Usuário",
  partner: "Parceiro",
  admin: "Administrador",
};

const SHORTCUTS = [
  {
    to: "/profile",
    icon: "bi-person",
    label: "Meu perfil",
    description: "Editar nome, descrição, avatar e badges.",
  },
  {
    to: "/accessibility",
    icon: "bi-person-standing",
    label: "Acessibilidade",
    description: "Abrir a página de acessibilidade da conta.",
  },
  {
    to: "/jogar-com-amigos",
    icon: "bi-people",
    label: "Jogar com Amigos",
    description: "Comparar jogos cooperativos com o seu grupo.",
  },
];

export default function UserConfig() {
  const { user, profile, role, fullName, logout } = useAuth();
  const { showError, showSuccess } = useNotification();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const displayName = fullName || user?.email || "Usuário";
  const roleLabel = ROLE_LABELS[role] ?? "Não informado";

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      const result = await logout();

      if (result?.error) {
        showError(result.error);
        return;
      }

      showSuccess("Sessão encerrada.");
      navigate("/login", { replace: true });
    } catch (error) {
      showError(error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="df-title" style={{ fontSize: "1.6rem", margin: 0 }}>
          Configurações
        </h1>
        <p
          style={{
            color: "var(--df-text-muted)",
            fontSize: "0.85rem",
            margin: 0,
          }}
        >
          Preferências reais da sua conta neste navegador.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <VisualPreferences />
        </div>

        <div className="col-lg-5">
          <section
            className="df-stat-card h-100"
            style={{ padding: "1.5rem" }}
            aria-labelledby="session-title"
          >
            <h2
              id="session-title"
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                fontSize: "1.05rem",
                color: "white",
                marginBottom: "1rem",
              }}
            >
              Sessão atual
            </h2>

            <dl
              style={{
                display: "grid",
                gridTemplateColumns: "auto 1fr",
                gap: "0.55rem 1rem",
                margin: 0,
                fontSize: "0.85rem",
              }}
            >
              <dt style={{ color: "var(--df-text-muted)" }}>Nome</dt>
              <dd style={{ margin: 0, color: "var(--df-text-secondary)" }}>
                {displayName}
              </dd>

              <dt style={{ color: "var(--df-text-muted)" }}>E-mail</dt>
              <dd
                style={{
                  margin: 0,
                  color: "var(--df-text-secondary)",
                  overflowWrap: "anywhere",
                }}
              >
                {user?.email || "Não informado"}
              </dd>

              <dt style={{ color: "var(--df-text-muted)" }}>Papel</dt>
              <dd style={{ margin: 0, color: "var(--df-text-secondary)" }}>
                {roleLabel}
              </dd>

              <dt style={{ color: "var(--df-text-muted)" }}>Conta criada</dt>
              <dd style={{ margin: 0, color: "var(--df-text-secondary)" }}>
                {formatDateTime(user?.created_at)}
              </dd>

              <dt style={{ color: "var(--df-text-muted)" }}>Último acesso</dt>
              <dd style={{ margin: 0, color: "var(--df-text-secondary)" }}>
                {formatDateTime(user?.last_sign_in_at)}
              </dd>
            </dl>

            {profile?.role && (
              <p
                style={{
                  color: "var(--df-text-muted)",
                  fontSize: "0.75rem",
                  marginTop: "0.9rem",
                  marginBottom: 0,
                }}
              >
                O papel é definido no perfil e aplicado pelas permissões do
                banco de dados.
              </p>
            )}

            <button
              type="button"
              className="btn-df-ghost mt-4"
              onClick={handleLogout}
              disabled={loggingOut}
              style={{ width: "100%" }}
            >
              <i className="bi bi-box-arrow-right me-1" />
              {loggingOut ? "Saindo..." : "Sair da conta"}
            </button>
          </section>
        </div>

        <div className="col-12">
          <section
            className="df-stat-card"
            style={{ padding: "1.5rem" }}
            aria-labelledby="shortcuts-title"
          >
            <h2
              id="shortcuts-title"
              style={{
                fontFamily: "var(--df-font-display)",
                fontWeight: 800,
                fontSize: "1.05rem",
                color: "white",
                marginBottom: "1rem",
              }}
            >
              Atalhos
            </h2>

            <div className="row g-3">
              {SHORTCUTS.map((shortcut) => (
                <div className="col-md-4" key={shortcut.to}>
                  <Link
                    to={shortcut.to}
                    className="btn-df-ghost"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                      height: "100%",
                      textAlign: "left",
                      textDecoration: "none",
                    }}
                  >
                    <i
                      className={`bi ${shortcut.icon}`}
                      aria-hidden="true"
                      style={{ fontSize: "1.1rem", marginTop: 2 }}
                    />
                    <span>
                      <span style={{ display: "block", fontWeight: 700 }}>
                        {shortcut.label}
                      </span>
                      <span
                        style={{
                          display: "block",
                          fontSize: "0.75rem",
                          opacity: 0.8,
                        }}
                      >
                        {shortcut.description}
                      </span>
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
