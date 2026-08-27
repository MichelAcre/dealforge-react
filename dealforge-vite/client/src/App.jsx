import { useState } from "react";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar/Navbar";
import Sidebar from "./components/Sidebar/Sidebar";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCodes from "./pages/admin/AdminCodes";
import AdminPartners from "./pages/admin/AdminPartners";
import AdminGames from "./pages/admin/AdminGames";
import AdminReports from "./pages/admin/AdminReports";
import PartnerDashboard from "./pages/partner/PartnerDashboard";
import AdminSupport from "./pages/admin/AdminSupport";
import UserAccessibility from "./pages/user/UserAccessibility";
import UserCart from "./pages/user/UserCart";
import UserWishlist from "./pages/user/UserWishlist";
import UserProfile from "./pages/user/UserProfile";
import UserPoints from "./pages/user/UserPoints";



function BottomNav({ user }) {
  return (
    <nav className="df-bottom-nav">
      {[
        { icon: "bi-house-fill", label: "Início" },
        { icon: "bi-controller", label: "Jogos" },
        { icon: "bi-tag-fill", label: "Ofertas" },
        { icon: "bi-heart-fill", label: "Favoritos" },
        { icon: "bi-person-fill", label: "Perfil" },
      ].map((item) => (
        <a key={item.label} href="#">
          <i className={`bi ${item.icon}`} />
          {item.label}
        </a>
      ))}
    </nav>
  );
}

function AdminPanel({ onBack }) {
  const { user, profile, role } = useAuth();
  const [view, setView] = useState(role === "user" ? "profile" : "dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const views = {
    dashboard: role === "admin" ? <AdminDashboard /> : <PartnerDashboard />,
    games: <AdminGames />,
    support: <AdminSupport />,
    codes: <AdminCodes />,
    users: <AdminUsers />,
    partners: <AdminPartners />,
    reports: <AdminReports />,
    profile: <UserProfile />,
    wishlist: <UserWishlist />,
    cart: <UserCart />,
    accessibility: <UserAccessibility />,
    points: <UserPoints />,
    settings: (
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
    ),
  };

  return (
    <div className="df-layout">
      <Sidebar
        isOpen={sidebarOpen}
        currentView={view}
        onViewChange={setView}
        onClose={() => setSidebarOpen(false)}
        onBack = {onBack}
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
        {views[view] || views.dashboard}
      </main>
    </div>
  );
}

export default function App() {
  const { user, profile, role, loading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [currentScreen, setCurrentScreen] = useState("home");

  if (loading) {
    return <div style={{ minHeight: "100vh" }} />;
  }

  if (!user) {
    return <LoginPage onClose={() => setShowLogin(false)} />;
  }

  if (role === "admin" || role === "partner" || currentScreen === "panel") {
    return <AdminPanel user={user} profile={profile} role={role} onBack={() => setCurrentScreen("home")} />;
  }

  return (
    <div>
      <Navbar
        onMenuToggle={() => {}}
        onProfileClick={() => setCurrentScreen("panel")}
      />
      <HomePage />
      <BottomNav user={profile || user} />
    </div>
  );
}
