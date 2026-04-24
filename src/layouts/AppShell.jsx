import { useEffect, useMemo, useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { APP_CONFIG } from "../config/appConfig";
import { getAppConfigForEmail } from "../utils/appIdentity";

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const currentUser = auth.currentUser;

  const activeApp = useMemo(() => {
    const search = new URLSearchParams(location.search);
    const appFromQuery = search.get("app");

    if (appFromQuery === "bloomboard") return APP_CONFIG.bloomboard;
    if (appFromQuery === "northline") return APP_CONFIG.northline;
    if (appFromQuery === "cheesedrawer") return APP_CONFIG.cheesedrawer;

    if (location.pathname.startsWith("/northline")) return APP_CONFIG.northline;
    if (location.pathname.startsWith("/bloomboard")) return APP_CONFIG.bloomboard;

    return getAppConfigForEmail(currentUser?.email) || APP_CONFIG.cheesedrawer;
  }, [location.pathname, location.search, currentUser?.email]);

  useEffect(() => {
    document.body.classList.remove("theme-spring", "theme-bloomboard", "theme-northline");

    if (activeApp?.themeClass) {
      document.body.classList.add(activeApp.themeClass);
    }

    return () => {
      if (activeApp?.themeClass) {
        document.body.classList.remove(activeApp.themeClass);
      }
    };
  }, [activeApp]);

  const navItems = useMemo(() => {
    if (activeApp.key === "bloomboard") {
      return [
        { to: "/bloomboard", label: "Dashboard" },
        { to: "/ai?app=bloomboard", label: "Ask Anything" },
        { to: "/settings?app=bloomboard", label: "Settings" },
        { to: "/profile?app=bloomboard", label: "Profile" },
      ];
    }

    if (activeApp.key === "northline") {
      return [
        { to: "/northline", label: "Dashboard" },
        { to: "/northline/fitness", label: "Fitness" },
        { to: "/ai?app=northline", label: "Ask Anything" },
        { to: "/settings?app=northline", label: "Settings" },
        { to: "/profile?app=northline", label: "Profile" },
      ];
    }

    return [
      { to: "/dashboard", label: "Dashboard" },
      { to: "/ai?app=cheesedrawer", label: "Ask Anything" },
      { to: "/settings?app=cheesedrawer", label: "Settings" },
      { to: "/profile?app=cheesedrawer", label: "Profile" },
    ];
  }, [activeApp.key]);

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
      window.location.assign(
        activeApp.key === "bloomboard"
          ? "/bloomboard/login"
          : activeApp.key === "northline"
          ? "/northline/login"
          : "/login"
      );
    } catch (err) {
      console.error("Error signing out:", err);
      alert("Could not sign out right now.");
    }
  }

  return (
    <div className={`app-shell ${activeApp.themeClass || ""}`}>
      <header className="cd-header">
        <div className="cd-header-inner">
          <button
            type="button"
            className="hamburger-btn"
            onClick={toggleSidebar}
            aria-label="Toggle menu"
          >
            <span />
            <span />
            <span />
          </button>

          <div className="cd-header-logo-center">
            <img
              src={activeApp.logoSrc || "/cheesedrawer-logo1.png"}
              alt={`${activeApp.appName} logo`}
              className="cd-header-logo-img"
            />
          </div>

          <button type="button" className="cd-logout" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <aside
        className={`app-sidebar ${sidebarOpen ? "app-sidebar-open" : ""}`}
        onClick={closeSidebar}
      >
        <div className="app-sidebar-inner" onClick={(e) => e.stopPropagation()}>
          <div className="app-sidebar-header">
            <h2>{activeApp.appName}</h2>
            <p className="app-sidebar-subtitle">{activeApp.subtitle}</p>
          </div>

          <nav className="app-sidebar-nav">
            {navItems.map((item) => (
              <NavItem
                key={item.to}
                to={item.to}
                label={item.label}
                location={location}
                onClick={closeSidebar}
              />
            ))}
          </nav>
        </div>
      </aside>

      <main className="app-main" onClick={closeSidebar}>
        <Outlet context={{ user: currentUser }} />
      </main>
    </div>
  );
}

function NavItem({ to, label, location, onClick }) {
  const cleanPath = to.split("?")[0];
  const isActive =
    location.pathname === cleanPath || location.pathname.startsWith(`${cleanPath}/`);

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