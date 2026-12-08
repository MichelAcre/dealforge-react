import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import style from "./Navbar.module.css";
import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "../../context/CartContext";
import { useTheme } from "../../context/ThemeContext";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  getProfilePathForRole,
  getSettingsPathForRole,
} from "../../services/routeAccess";

export default function Navbar({ onProfileClick }) {
  const { user, profile, role, logout } = useAuth();
  const navigate = useNavigate();
  const [showProfile, setShowProfile] = useState(false);
  const profileWrapRef = useRef(null);
  const isUser = role === "user";
  const profilePath = getProfilePathForRole(role);
  const settingsPath = getSettingsPathForRole(role);
  const { wishlist } = useWishlist();
  const { cart } = useCart();
  const gamesWishlisted = wishlist.length;
  const gamesCarted = cart.reduce((acc, item) => acc + item.quantity, 0);
  const { theme, toggleTheme } = useTheme();
  const displayName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    user?.email ||
    "Usuário";

  useEffect(() => {
    if (!showProfile) return undefined;

    const handlePointerDown = (event) => {
      if (!profileWrapRef.current?.contains(event.target)) {
        setShowProfile(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowProfile(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showProfile]);

  return (
    <nav className={style.navbar}>
      <div className={style.leftGroup}>
        <Link to="/" className={style.brand}>
          <div className={style.brandMark}>DF</div>
          <span className={style.brandText}>
            Deal<span className={style.brandAccent}>Forge</span>
          </span>
        </Link>
      </div>

      <div className={style.actions}>
        {user ? (
          <>
            <button
              type="button"
              className={style.iconButton}
              aria-label={
                theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
              }
              title={
                theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
              }
              onClick={() => toggleTheme()}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>

            {isUser && (
              <>
                <NavLink
                  to="/jogar-com-amigos"
                  className={style.iconButton}
                  aria-label="Jogar com Amigos"
                  title="Jogar com Amigos"
                  onClick={() => setShowProfile(false)}
                >
                  <i className="bi bi-people" />
                </NavLink>
                <NavLink
                  to="/wishlist"
                  className={style.iconButton}
                  aria-label="Favoritos"
                  onClick={() => setShowProfile(false)}
                >
                  <i className="bi bi-heart" />
                  {gamesWishlisted > 0 && (
                    <span className={style.count}>
                      {gamesWishlisted > 99 ? "99+" : gamesWishlisted}
                    </span>
                  )}
                </NavLink>

                <NavLink
                  to="/cart"
                  className={style.iconButton}
                  aria-label="Carrinho"
                  onClick={() => setShowProfile(false)}
                >
                  <i className="bi bi-cart" />
                  {gamesCarted > 0 && (
                    <span className={style.count}>
                      {gamesCarted > 99 ? "99+" : gamesCarted}
                    </span>
                  )}
                </NavLink>
              </>
            )}

            <div className={style.profileWrap} ref={profileWrapRef}>
              <button
                type="button"
                className={style.avatarButton}
                onClick={() => setShowProfile(!showProfile)}
                aria-label="Abrir menu do perfil"
                aria-haspopup="menu"
                aria-expanded={showProfile}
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
              </button>

              {showProfile && (
                <div className={style.profileMenu} role="menu">
                  <div className={style.profileHeader}>
                    <div className={style.profileName}>{displayName}</div>
                    <div className={style.profileEmail}>{user.email}</div>

                    <div className={style.profileBadgeRow}>
                      <span
                        className={`${style.badge} ${
                          style[
                            `badge${String(role || "")
                              .charAt(0)
                              .toUpperCase()}${String(role || "").slice(1)}`
                          ]
                        }`}
                      >
                        {role === "admin"
                          ? "Admin"
                          : role === "partner"
                            ? "Parceiro"
                            : "Usuário"}
                      </span>
                    </div>
                  </div>

                  <div className={style.profileList}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowProfile(false);
                        if (onProfileClick) {
                          onProfileClick();
                        } else {
                          navigate(profilePath);
                        }
                      }}
                      className={style.profileItem}
                    >
                      <i className="bi bi-person" /> Meu Perfil
                    </button>

                    <Link
                      to={settingsPath}
                      role="menuitem"
                      className={style.profileItem}
                      onClick={() => setShowProfile(false)}
                    >
                      <i className="bi bi-gear" /> Configurações
                    </Link>

                    <hr className={style.profileDivider} />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowProfile(false);
                        logout();
                      }}
                      className={`${style.profileItem} ${style.logoutItem}`}
                    >
                      <i className="bi bi-box-arrow-right" /> Sair
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <Link to="/login" className={style.loginButton}>
            <i className="bi bi-person" />
            <span>Entrar</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
