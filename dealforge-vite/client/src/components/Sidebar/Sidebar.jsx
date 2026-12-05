import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const adminNav = [
  { icon: "bi-speedometer2", label: "Dashboard", to: "/admin", end: true },
  { icon: "bi-controller", label: "Jogos", to: "/admin/games" },
  { icon: "bi-tools", label: "Suporte", to: "/admin/support" },
  { icon: "bi-ticket-perforated", label: "Códigos Promo", to: "/admin/codes" },
  { icon: "bi-people", label: "Usuários", to: "/admin/users" },
  { icon: "bi-building", label: "Parceiros", to: "/admin/partners" },
  { icon: "bi-bar-chart", label: "Relatórios", to: "/admin/reports" },
  { icon: "bi-gear", label: "Configurações", to: "/admin/settings" },
];

const partnerNav = [
  { icon: "bi-speedometer2", label: "Dashboard", to: "/admin", end: true },
  { icon: "bi-tag", label: "Minhas Promoções", to: "/admin/promotions" },
  { icon: "bi-ticket-perforated", label: "Meus Códigos", to: "/admin/codes" },
  { icon: "bi-bar-chart", label: "Relatórios", to: "/admin/reports" },
  { icon: "bi-gear", label: "Configurações", to: "/admin/settings" },
];

const userNav = [
  { icon: "bi-person", label: "Perfil", to: "/profile" },
  { icon: "bi-controller", label: "Lista de Desejos", to: "/wishlist" },
  { icon: "bi-cart", label: "Carrinho", to: "/cart" },
  {
    icon: "bi-person-standing",
    label: "Acessibilidade",
    to: "/accessibility",
  },
  { icon: "bi-bar-chart-fill", label: "Seus Pontos", to: "/points" },
  { icon: "bi-gear", label: "Configurações", to: "/settings" },
];

export default function Sidebar({ isOpen, onClose, onBack }) {
  const { user, profile, role, logout } = useAuth();
  const navItems =
    role === "admin" ? adminNav : role === "partner" ? partnerNav : userNav;
  const displayName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    user?.email ||
    "Usuário";
  const displayRole =
    role === "admin"
      ? "Administrador"
      : role === "partner"
        ? "Parceiro"
        : "Usuário";

  return (
    <>
      <div
        className={`df-overlay ${isOpen ? "show" : ""} d-lg-none`}
        onClick={onClose}
      />
      <aside className={`df-sidebar ${isOpen ? "open" : ""}`}>
        <div className="df-sidebar-logo">
          <div className="d-flex align-items-center gap-2">
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "var(--df-orange)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--df-font-display)",
                fontWeight: 900,
                fontSize: "0.9rem",
                color: "white",
                flexShrink: 0,
              }}
            >
              DF
            </div>
            <div>
              <div
                style={{
                  fontFamily: "var(--df-font-display)",
                  fontWeight: 900,
                  fontSize: "1rem",
                  color: "white",
                  lineHeight: 1,
                }}
              >
                Deal<span style={{ color: "var(--df-orange)" }}>Forge</span>
              </div>
              <div
                style={{
                  fontSize: "0.65rem",
                  color: "var(--df-text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginTop: 2,
                }}
              >
                {role === "admin"
                  ? "Painel Admin"
                  : role === "partner"
                    ? "Painel Parceiro"
                    : "Perfil do Usuário"}
              </div>
            </div>
          </div>
        </div>

        {/* User info */}
        <div style={{ padding: "0.75rem 1.5rem", marginBottom: "0.5rem" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              background: "var(--df-surface)",
              borderRadius: "var(--df-radius-sm)",
              padding: "0.6rem 0.75rem",
            }}
          >

<div
  style={{
    width: 34,
    height: 34,
    borderRadius: "50%",
    background: "var(--df-wine)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "var(--df-font-display)",
    fontWeight: 900,
    fontSize: "0.75rem",
    color: "white",
    flexShrink: 0,
    overflow: "hidden",
  }}
>
  <img
    src={
      profile?.profile_image_url ||
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTOFQKU46GDzMUf8QTw-2-wBM18tj39pY3x0X2JGisTWpw&s"
    }
    alt="Foto de perfil"
    style={{
      width: "100%",
      height: "100%",
      objectFit: "cover",
      display: "block",
    }}
  />
</div>

            <div style={{ overflow: "hidden" }}>
              <div
                style={{
                  fontFamily: "var(--df-font-display)",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  color: "white",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {displayName}
              </div>
              <span
                className={`df-badge badge-${role}`}
                style={{ fontSize: "0.6rem" }}
              >
                {displayRole}
              </span>
            </div>
          </div>
        </div>

        <nav className="df-sidebar-nav flex-grow-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? "active" : "")}
              onClick={onClose}
            >
              <i className={`bi ${item.icon}`} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div
          style={{
            padding: "1rem 1.5rem",
            borderTop: "1px solid var(--df-border)",
            marginTop: "auto",
          }}
        >
          <Link
            to="/"
            onClick={() => {
              onBack?.();
              onClose?.();
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              color: "var(--df-text-muted)",
              textDecoration: "none",
              fontSize: "0.85rem",
            }}
          >
            <i className="bi bi-box-arrow-left" /> Voltar ao site
          </Link>
          {(role === "admin" || role === "partner") && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                logout();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                color: "var(--df-text-muted)",
                fontSize: "0.85rem",
                background: "none",
                border: "none",
                cursor: "pointer",
                marginTop: "0.75rem",
                padding: 0,
              }}
            >
              <i className="bi bi-box-arrow-right" /> Sair
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
