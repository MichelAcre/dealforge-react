import { useState } from "react";
import {
  Routes,
  Route,
  Outlet,
  Navigate,
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar/Navbar";
import Sidebar from "./components/Sidebar/Sidebar";
import Notification from "./components/Notification/Notification";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import PartnerDashboard from "./pages/partner/PartnerDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCodes from "./pages/admin/AdminCodes";
import AdminPartners from "./pages/admin/AdminPartners";
import AdminGames from "./pages/admin/AdminGames";
import AdminReports from "./pages/admin/AdminReports";
import AdminSupport from "./pages/admin/AdminSupport";
import UserAccessibility from "./pages/user/UserAccessibility";
import UserCart from "./pages/user/UserCart";
import UserWishlist from "./pages/user/UserWishlist";
import UserProfile from "./pages/user/UserProfile";
import UserPoints from "./pages/user/UserPoints";
import UserConfig from "./pages/user/UserConfig";

const bottomNavItems = [
  { icon: "bi-house-fill", label: "Início", to: "/", end: true, nav: true },
  { icon: "bi-controller", label: "Jogos", to: "/" },
  { icon: "bi-tag-fill", label: "Ofertas", to: "/" },
  { icon: "bi-heart-fill", label: "Favoritos", to: "/wishlist", nav: true },
  { icon: "bi-person-fill", label: "Perfil", to: "/profile", nav: true },
];

function BottomNav() {
  return (
    <nav className="df-bottom-nav">
      {bottomNavItems.map((item) => {
        const content = (
          <>
            <i className={`bi ${item.icon}`} />
            {item.label}
          </>
        );

        return item.nav ? (
          <NavLink
            key={item.label}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? "active" : undefined)}
          >
            {content}
          </NavLink>
        ) : (
          <Link key={item.label} to={item.to}>
            {content}
          </Link>
        );
      })}
    </nav>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div style={{ minHeight: "100vh" }} />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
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
  const { role } = useAuth();

  if (role === "admin" || role === "partner") {
    return <Navigate to="/admin" replace />;
  }

  return <HomePage />;
}

function AdminOrPartnerRoute({ adminElement, partnerTab }) {
  const { role } = useAuth();
  const navigate = useNavigate();

  if (role !== "partner") {
    return adminElement;
  }

  return (
    <PartnerDashboard
      activeTab={partnerTab}
      onNavigate={(tab) =>
        navigate(tab === "dashboard" ? "/admin" : `/admin/${tab}`)
      }
    />
  );
}

function SettingsPlaceholder() {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "3rem",
        color: "var(--df-text-muted)",
      }}
    >
      <i
        className="bi bi-gear"
        style={{ fontSize: "3rem", display: "block", marginBottom: "1rem" }}
      />
      <div
        style={{
          fontFamily: "var(--df-font-display)",
          fontWeight: 700,
          fontSize: "1.1rem",
          marginBottom: "0.5rem",
        }}
      >
        Configurações
      </div>
      <div style={{ fontSize: "0.85rem" }}>Em desenvolvimento.</div>
    </div>
  );
}

function UserLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <BottomNav />
    </>
  );
}

function AdminPanelLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="df-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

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
        <Route path="/login" element={<LoginRoute />} />

        <Route element={<RequireAuth><UserLayout /></RequireAuth>}>
          <Route index element={<HomeRoute />} />
        </Route>

        <Route element={<RequireAuth><AdminPanelLayout /></RequireAuth>}>
          <Route path="cart" element={<UserCart />} />
          <Route path="wishlist" element={<UserWishlist />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="points" element={<UserPoints />} />
          <Route path="accessibility" element={<UserAccessibility />} />
          <Route path="settings" element={<UserConfig />} />
          <Route
            path="admin"
            element={
              <AdminOrPartnerRoute
                adminElement={<AdminDashboard />}
                partnerTab="dashboard"
              />
            }
          />
          <Route path="admin/games" element={<AdminGames />} />
          <Route path="admin/users" element={<AdminUsers />} />
          <Route
            path="admin/codes"
            element={
              <AdminOrPartnerRoute
                adminElement={<AdminCodes />}
                partnerTab="codes"
              />
            }
          />
          <Route path="admin/partners" element={<AdminPartners />} />
          <Route
            path="admin/reports"
            element={
              <AdminOrPartnerRoute
                adminElement={<AdminReports />}
                partnerTab="reports"
              />
            }
          />
          <Route path="admin/support" element={<AdminSupport />} />
          <Route path="admin/profile" element={<UserProfile />} />
          <Route
            path="admin/promotions"
            element={
              <AdminOrPartnerRoute
                adminElement={<AdminDashboard />}
                partnerTab="promotions"
              />
            }
          />
          <Route
            path="admin/settings"
            element={
              <AdminOrPartnerRoute
                adminElement={<SettingsPlaceholder />}
                partnerTab="settings"
              />
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
