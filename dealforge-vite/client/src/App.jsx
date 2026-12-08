import { useState } from "react";
import {
  Routes,
  Route,
  Outlet,
  Navigate,
  NavLink,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar/Navbar";
import Sidebar from "./components/Sidebar/Sidebar";
import Notification from "./components/Notification/Notification";
import AccessDenied from "./components/AccessDenied/AccessDenied";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import PartnerDashboard from "./pages/partner/PartnerDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCodes from "./pages/admin/AdminCodes";
import AdminPartners from "./pages/admin/AdminPartners";
import AdminGames from "./pages/admin/AdminGames";
import AdminReports from "./pages/admin/AdminReports";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminSupport from "./pages/admin/AdminSupport";
import UserAccessibility from "./pages/user/UserAccessibility";
import UserCart from "./pages/user/UserCart";
import UserWishlist from "./pages/user/UserWishlist";
import UserProfile from "./pages/user/UserProfile";
import UserConfig from "./pages/user/UserConfig";
import PlayWithFriends from "./pages/user/PlayWithFriends";
import {
  ROUTE_ROLES,
  getDefaultPathForRole,
  isRoleAllowed,
} from "./services/routeAccess";

const bottomNavItems = [
  { icon: "bi-house-fill", label: "Início", to: "/", end: true },
  {
    icon: "bi-people-fill",
    label: "Jogar com Amigos",
    to: "/jogar-com-amigos",
  },
  { icon: "bi-cart-fill", label: "Carrinho", to: "/cart" },
  { icon: "bi-heart-fill", label: "Favoritos", to: "/wishlist" },
  { icon: "bi-person-fill", label: "Perfil", to: "/profile" },
];

function BottomNav() {
  return (
    <nav className="df-bottom-nav" aria-label="Navegação rápida">
      {bottomNavItems.map((item) => (
        <NavLink
          key={item.label}
          to={item.to}
          end={item.end}
          className={({ isActive }) => (isActive ? "active" : undefined)}
        >
          <i className={`bi ${item.icon}`} aria-hidden="true" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

function RequireAuth() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{ minHeight: "100vh" }}
        role="status"
        aria-label="Carregando sessão"
      />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function RequireRole({ allowedRoles = [] }) {
  const { role, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{ minHeight: "100vh" }}
        role="status"
        aria-label="Carregando permissões"
      />
    );
  }

  if (!isRoleAllowed(role, allowedRoles)) {
    return <AccessDenied />;
  }

  return <Outlet />;
}

function LoginRoute() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return <div style={{ minHeight: "100vh" }} />;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <LoginPage onClose={() => navigate("/", { replace: true })} />;
}

function HomeRoute() {
  const { role, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{ minHeight: "100vh" }}
        role="status"
        aria-label="Carregando sessão"
      />
    );
  }

  if (role === "admin" || role === "partner") {
    return <Navigate to={getDefaultPathForRole(role)} replace />;
  }

  return <HomePage />;
}

function PublicLayout() {
  const { user, role } = useAuth();

  return (
    <>
      <Navbar />
      <Outlet />
      {user && role === "user" && <BottomNav />}
    </>
  );
}

function AdminOrPartnerRoute({ adminElement, partnerTab }) {
  const { role } = useAuth();
  const navigate = useNavigate();

  if (role === "admin") {
    return adminElement;
  }

  if (role === "partner") {
    return (
      <PartnerDashboard
        activeTab={partnerTab}
        onNavigate={(tab) =>
          navigate(tab === "dashboard" ? "/admin" : `/admin/${tab}`)
        }
      />
    );
  }

  return <AccessDenied />;
}

function UserLayout() {
  const { role } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isUser = role === "user";

  return (
    <div className={isUser ? "df-user-layout" : undefined}>
      {isUser && (
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      )}

      <div
        className={isUser ? "df-user-shell with-user-sidebar" : "df-user-shell"}
      >
        <main className="df-user-main">
          {isUser && (
            <button
              type="button"
              className="btn-df-ghost df-user-menu-btn d-lg-none"
              onClick={() => setSidebarOpen(true)}
            >
              <i className="bi bi-list me-1" /> Menu da conta
            </button>
          )}

          <Outlet />
        </main>

        {isUser && <BottomNav />}
      </div>
    </div>
  );
}

function AdminPanelLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="df-layout">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="df-main-content">
        <div className="d-flex align-items-center gap-2 mb-4 d-lg-none">
          <button
            className="btn-df-ghost"
            style={{ padding: "0.4rem 0.75rem" }}
            onClick={() => setSidebarOpen(true)}
          >
            <i className="bi bi-list me-1" /> Menu
          </button>
          <span
            style={{
              fontFamily: "var(--df-font-display)",
              fontWeight: 900,
              color: "var(--df-orange)",
              fontSize: "1rem",
            }}
          >
            DealForge
          </span>
        </div>
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Notification />
      <Routes>
        <Route path="/" element={<PublicLayout />}>
          <Route index element={<HomeRoute />} />
        </Route>

        <Route path="/login" element={<LoginRoute />} />

        <Route element={<RequireAuth />}>
          <Route element={<UserLayout />}>
            <Route element={<RequireRole allowedRoles={ROUTE_ROLES.profile} />}>
              <Route path="profile" element={<UserProfile />} />
            </Route>
            <Route
              element={<RequireRole allowedRoles={ROUTE_ROLES.userOnly} />}
            >
              <Route path="cart" element={<UserCart />} />
              <Route path="wishlist" element={<UserWishlist />} />
              <Route path="jogar-com-amigos" element={<PlayWithFriends />} />
              <Route path="accessibility" element={<UserAccessibility />} />
              <Route path="settings" element={<UserConfig />} />
            </Route>
          </Route>

          <Route
            element={<RequireRole allowedRoles={ROUTE_ROLES.adminOrPartner} />}
          >
            <Route element={<AdminPanelLayout />}>
              <Route
                path="admin"
                element={
                  <AdminOrPartnerRoute
                    adminElement={<AdminDashboard />}
                    partnerTab="dashboard"
                  />
                }
              />
              <Route
                path="admin/codes"
                element={
                  <AdminOrPartnerRoute
                    adminElement={<AdminCodes />}
                    partnerTab="codes"
                  />
                }
              />
              <Route
                path="admin/reports"
                element={
                  <AdminOrPartnerRoute
                    adminElement={<AdminReports />}
                    partnerTab="reports"
                  />
                }
              />
              <Route
                path="admin/settings"
                element={
                  <AdminOrPartnerRoute
                    adminElement={<AdminSettings />}
                    partnerTab="settings"
                  />
                }
              />
            </Route>
          </Route>

          <Route element={<RequireRole allowedRoles={ROUTE_ROLES.adminOnly} />}>
            <Route element={<AdminPanelLayout />}>
              <Route path="admin/games" element={<AdminGames />} />
              <Route path="admin/users" element={<AdminUsers />} />
              <Route path="admin/partners" element={<AdminPartners />} />
              <Route path="admin/support" element={<AdminSupport />} />
              <Route path="admin/profile" element={<UserProfile />} />
            </Route>
          </Route>

          <Route
            element={<RequireRole allowedRoles={ROUTE_ROLES.partnerOnly} />}
          >
            <Route element={<AdminPanelLayout />}>
              <Route
                path="admin/promotions"
                element={<PartnerDashboard activeTab="promotions" />}
              />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
