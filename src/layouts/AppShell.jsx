import { useEffect, useState, useMemo } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../firebase";
import { APP_CONFIG } from "../config/appConfig";

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(auth.currentUser);

  const location = useLocation();
  const navigate = useNavigate();

  // 🧠 Detect active app from route
  const activeApp = useMemo(() => {
    if (location.pathname.startsWith("/bloomboard")) return APP_CONFIG.bloomboard;
    if (location.pathname.startsWith("/northline")) return APP_CONFIG.northline;

    return {
      key: "cheesedrawer",
      appName: "CheeseDrawer",
      title: "Nicole's CheeseDrawer",
      themeClass: "theme-spring",
      homePath: "/dashboard",
    };
  }, [location.pathname]);

  // 🎨 Apply theme dynamically
  useEffect(() => {
    document.body.classList.remove(
      "theme-xmas",
      "theme-spring",
      "theme-bloomboard",
      "theme-northline"
    );

    if (activeApp.themeClass) {
      document.body.classList.add(activeApp.themeClass);
    }

    return () => {
      if (activeApp.themeClass) {
        document.body.classList.remove(activeApp.themeClass);
      }
    };
  }, [activeApp]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  function toggleSidebar() {
    setSidebarOpen((open) => !open);
  }

  function closeSidebar() {
    setSidebarOpen(false);
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      closeSidebar();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Error signing out:", err);
      alert("Could not sign out right now.");
    }
  }

  // 🎯 Smart dashboard route per app
  const dashboardPath =
    activeApp.key === "bloomboard"
      ? "/bloomboard"
      : activeApp.key === "northline"
      ? "/northline"
      : "/dashboard";

  return (
    <div className={`app-shell ${activeApp.key}`}>
      {/* HEADER */}
      <header className="cd-header">
        <div className="cd-header-left">
          <button className="hamburger-btn" onClick={toggleSidebar}>
            <span />
            <span />
            <span />
          </button>

          <div className="cd-brand">
            <div className="cd-logo">
              <img
                src={
                  activeApp.key === "bloomboard"
                    ? "/bloomboard-logo.png"
                    : activeApp.key === "northline"
                    ? "/northline-logo.png"
                    : "/cheesedrawer-logo1.png"
                }
                alt="Logo"
                className="cd-logo-img"
              />
            </div>

            <div className="cd-brand-text">
              <span className="cd-title">{activeApp.title}</span>
            </div>
          </div>
        </div>

        <div className="cd-header-right">
          <button className="cd-logout" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      {/* SIDEBAR */}
      <aside
        className={`app-sidebar ${sidebarOpen ? "app-sidebar-open" : ""}`}
        onClick={closeSidebar}
      >
        <div className="app-sidebar-inner" onClick={(e) => e.stopPropagation()}>
          <div className="app-sidebar-header">
            <h2>{activeApp.appName}</h2>
            <p className="app-sidebar-subtitle">
              {activeApp.key === "bloomboard"
                ? "Grow, plan, and stay organized"
                : activeApp.key === "northline"
                ? "Direction and momentum"
                : "Little home base for your day"}
            </p>
          </div>

          <nav className="app-sidebar-nav">
            {/* 🎯 Dynamic dashboard */}
            <NavItem
              to={dashboardPath}
              label="Dashboard"
              location={location}
              onClick={closeSidebar}
            />

            {/* Shared */}
            <NavItem to="/groceries" label="Groceries" location={location} onClick={closeSidebar} />
            <NavItem to="/lists" label="Lists" location={location} onClick={closeSidebar} />

            {/* Core (CheeseDrawer only for now) */}
            {activeApp.key === "cheesedrawer" && (
              <>
                <NavItem to="/recipes" label="Recipes" location={location} onClick={closeSidebar} />
                <NavItem to="/inventory" label="Inventory" location={location} onClick={closeSidebar} />
                <NavItem to="/ai" label="Ask Anything" location={location} onClick={closeSidebar} />
              </>
            )}

            {/* Global */}
            <NavItem to="/settings" label="Settings" location={location} onClick={closeSidebar} />
            <NavItem to="/profile" label="Profile" location={location} onClick={closeSidebar} />
          </nav>
        </div>
      </aside>

      {/* MAIN */}
      <main className="app-main" onClick={closeSidebar}>
        <Outlet context={{ user }} />
      </main>
    </div>
  );
}

function NavItem({ to, label, location, onClick }) {
  const isActive =
    to === "/dashboard"
      ? location.pathname === "/dashboard"
      : location.pathname.startsWith(to);

  return (
    <Link
      to={to}
      onClick={onClick}
      className={isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"}
    >
      {label}
    </Link>
  );
}