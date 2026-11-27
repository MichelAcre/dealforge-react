import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, NavLink } from "react-router-dom";

export default function Navbar({ onMenuToggle, onProfileClick }) {
  const { user, profile, role, logout } = useAuth();
  const [showProfile, setShowProfile] = useState(false);
  const displayName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    user?.email ||
    "Usuário";

  return (
    <nav className="df-navbar d-flex align-items-center gap-3">
      {/* Mobile menu toggle */}
      <button
        className="df-navbar nav-icon-btn d-lg-none"
        onClick={onMenuToggle}
        style={{ marginRight: "0.25rem" }}
      >
        <i className="bi bi-list" style={{ fontSize: "1.2rem" }} />
      </button>

      {/* Logo */}
      <div className="brand-logo">DF</div>
      <span
        style={{
          fontFamily: "var(--df-font-display)",
          fontWeight: 900,
          fontSize: "1.15rem",
          color: "white",
          letterSpacing: "-0.5px",
        }}
      >
        Deal<span style={{ color: "var(--df-orange)" }}>Forge</span>
      </span>

      {/* Search - desktop */}
      <div
        className="d-none d-md-flex flex-grow-1 align-items-center gap-2"
        style={{ maxWidth: 420, margin: "0 1rem" }}
      >
        <div className="position-relative w-100">
          <input
            className="df-search"
            placeholder="Seu próximo jogo..."
            style={{ paddingRight: "2.75rem" }}
          />
          <i
            className="bi bi-search position-absolute"
            style={{
              right: "1rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--df-orange)",
              fontSize: "1rem",
            }}
          />
        </div>
      </div>

      <div className="ms-auto d-flex align-items-center gap-2">
        {user ? (
          <>
            <NavLink to="/wishlist" className="nav-icon-btn position-relative">
              <i className="bi bi-heart" />
            </NavLink>
            <NavLink to="/cart" className="nav-icon-btn">
              <i className="bi bi-cart" />
            </NavLink>
            <button type="button" className="nav-icon-btn">
              <i className="bi bi-bell" />
              <span
                style={{
                  position: "absolute",
                  top: "-2px",
                  right: "-2px",
                  width: 8,
                  height: 8,
                  background: "var(--df-orange)",
                  borderRadius: "50%",
                  display: "block",
                }}
              />
            </button>
            <div className="position-relative">
              <button
                onClick={() => setShowProfile(!showProfile)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  background: "var(--df-orange)",
                  border: "none",
                  color: "white",
                  fontFamily: "var(--df-font-display)",
                  fontWeight: 900,
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                {displayName.slice(0, 1).toUpperCase()}
              </button>
              {showProfile && (
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "100%",
                    marginTop: 8,
                    background: "var(--df-bg-card)",
                    border: "1px solid var(--df-border)",
                    borderRadius: "var(--df-radius-sm)",
                    minWidth: 200,
                    zIndex: 999,
                    boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
                  }}
                >
                  <div
                    style={{
                      padding: "0.75rem 1rem",
                      borderBottom: "1px solid var(--df-border)",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "var(--df-font-display)",
                        fontWeight: 700,
                        fontSize: "0.9rem",
                      }}
                    >
                      {displayName}
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--df-text-muted)",
                      }}
                    >
                      {user?.email}
                    </div>
                    <div style={{ marginTop: 4 }}>
                      <span className={`df-badge badge-${role}`}>
                        {role === "admin"
                          ? "Admin"
                          : role === "partner"
                            ? "Parceiro"
                            : "Usuário"}
                      </span>
                    </div>
                  </div>
                  <div style={{ padding: "0.5rem 0" }}>
                    <Link
                      to="/profile"
                      onClick={(e) => {
                        if (onProfileClick) {
                          e.preventDefault();
                          onProfileClick();
                        } else {
                          setShowProfile(false);
                        }
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        padding: "0.5rem 1rem",
                        color: "var(--df-text-secondary)",
                        textDecoration: "none",
                        fontSize: "0.85rem",
                      }}
                    >
                      <i className="bi bi-person" /> Meu Perfil
                    </Link>
                    <Link
                      to="/points"
                      onClick={() => setShowProfile(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        padding: "0.5rem 1rem",
                        color: "var(--df-text-secondary)",
                        textDecoration: "none",
                        fontSize: "0.85rem",
                      }}
                    >
                      <i className="bi bi-coin" />{" "}
                      {profile?.points?.toLocaleString?.() ?? "-"} pontos
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setShowProfile(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        padding: "0.5rem 1rem",
                        color: "var(--df-text-secondary)",
                        textDecoration: "none",
                        fontSize: "0.85rem",
                      }}
                    >
                      <i className="bi bi-gear" /> Configurações
                    </Link>
                    <hr
                      style={{
                        margin: "0.25rem 0",
                        borderColor: "var(--df-border)",
                      }}
                    />
                    <button
                      onClick={() => {
                        setShowProfile(false);
                        logout();
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        padding: "0.5rem 1rem",
                        color: "var(--df-orange)",
                        background: "none",
                        border: "none",
                        width: "100%",
                        fontSize: "0.85rem",
                        cursor: "pointer",
                      }}
                    >
                      <i className="bi bi-box-arrow-right" /> Sair
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <Link
            to="/login"
            className="btn-df-primary"
            style={{ fontSize: "0.85rem", padding: "0.5rem 1.25rem" }}
          >
            <i className="bi bi-person" /> Entrar
          </Link>
        )}
      </div>
    </nav>
  );
}
