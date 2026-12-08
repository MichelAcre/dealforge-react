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
import Notification from "./components/Notification/Notification"



function BottomNav() {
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
  const { role } = useAuth();
  const [view, setView] = useState(role === "user" ? "profile" : "dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const partnerView = (tab) => (
    <PartnerDashboard activeTab={tab} onNavigate={setView} />
  );

  const views = {
    dashboard:
      role === "admin" ? <AdminDashboard /> : partnerView("dashboard"),
    promotions: partnerView("promotions"),
    games: <AdminGames />,
    support: <AdminSupport />,
    codes: role === "partner" ? partnerView("codes") : <AdminCodes />,
    users: <AdminUsers />,
    partners: <AdminPartners />,
    reports:
      role === "partner" ? partnerView("reports") : <AdminReports />,
    profile: <UserProfile />,
    wishlist: <UserWishlist />,
    cart: <UserCart />,
    accessibility: <UserAccessibility />,
    points: <UserPoints />,
    settings:
      role === "partner" ? (
        partnerView("settings")
      ) : (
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
  const { user, role, loading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState("home");
  const [search, setSearch] = useState("");

  if (loading) {
    return <div style={{ minHeight: "100vh" }} />;
  }

  if (!user) {
    return (
      <>
        <Notification />
        <LoginPage />
      </>
    );
  }

  if (role === "admin" || role === "partner" || currentScreen === "panel") {
    return (
      <>
        <Notification />
        <AdminPanel onBack={() => setCurrentScreen("home")} />
      </>
    );
  }

  return (
    <>
      <Notification />
      <Navbar
          onProfileClick={() => setCurrentScreen("panel")}
          search={search}
          onSearchChange={setSearch}
      />
      <HomePage
          search={search}
          setSearch={setSearch}
      />
      <BottomNav />
    </>
  );
}