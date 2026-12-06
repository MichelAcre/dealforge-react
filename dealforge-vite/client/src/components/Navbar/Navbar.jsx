import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import style from "./Navbar.module.css";
import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "../../context/CartContext";
import { useTheme } from "../../context/ThemeContext";
import { Link, NavLink, useNavigate } from "react-router-dom";

export default function Navbar({
  onProfileClick,
  search = "",
  onSearchChange,
  onSearchSubmit
}) {
  const { user, profile, role, logout } = useAuth();
  const navigate = useNavigate();
  const [showProfile, setShowProfile] = useState(false);
  const isPanelRole = role === "admin" || role === "partner";
  const { wishlist } = useWishlist();
  const { cart } = useCart();
  const gamesWishlisted = wishlist.length;
  const gamesCarted = cart.reduce((acc, item) => acc + item.quantity, 0);
  const { theme, toggleTheme } = useTheme();
  const displayName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    user?.email ||
    "Usuário";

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

      <div className={style.searchArea}>
  <form
    className={style.searchBox}
    onSubmit={(e) => {
      e.preventDefault();
      onSearchSubmit?.();
    }}
  >
    <input
      className={style.searchInput}
      placeholder="Seu próximo jogo..."
      value={search}
      onChange={(e) => onSearchChange?.(e.target.value)}
    />

    <button type="submit" className={style.searchIcon}>
      <i className="bi bi-search" />
    </button>
  </form>
</div>

      <div className={style.actions}>
        {user ? (
          <>
            <button
              type="button"
              className={style.iconButton}
              aria-label="Tema"
              onClick={() => toggleTheme()}
            >
              {theme === "dark" ? "🌙" : "☀️"}
            </button>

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

            <button
              type="button"
              className={style.iconButton}
              aria-label="Notificações"
            >
              <i className="bi bi-bell" />
              <span className={style.notificationDot} />
            </button>

            <div className={style.profileWrap}>
              <button
                type="button"
                className={style.avatarButton}
                onClick={() => setShowProfile(!showProfile)}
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
                <div className={style.profileMenu}>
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
                      onClick={() => {
                        setShowProfile(false);
                        if (onProfileClick) {
                          onProfileClick();
                        } else {
                          navigate(isPanelRole ? "/admin/profile" : "/profile");
                        }
                      }}
                      className={style.profileItem}
                    >
                      <i className="bi bi-person" /> Meu Perfil
                    </button>

                    <Link
                      to="/points"
                      className={style.profileItem}
                      onClick={() => setShowProfile(false)}
                    >
                      <i className="bi bi-coin" />{" "}
                      {profile?.points?.toLocaleString?.() ?? "-"} pontos
                    </Link>

                    <Link
                      to="/settings"
                      className={style.profileItem}
                      onClick={() => setShowProfile(false)}
                    >
                      <i className="bi bi-gear" /> Configurações
                    </Link>

                    <hr className={style.profileDivider} />

                    <button
                      type="button"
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
