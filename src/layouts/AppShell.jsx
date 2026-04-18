// src/layouts/AppShell.jsx
import { useEffect, useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../firebase";

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(auth.currentUser);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Force Spring theme globally
    document.body.classList.remove("theme-xmas");
    document.body.classList.add("theme-spring");
    return () => document.body.classList.remove("theme-spring");
  }, []);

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

  return (
    <div className="app-shell">
      {/* Header */}
      <header
        className="cd-header"
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.5rem 0.75rem",
          background: "#fffdf6",
          borderBottom: "1px solid rgba(0,0,0,0.06)",
        }}
      >
        {/* Left */}
        <div
          className="cd-header-left"
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: "0.75rem",
            minWidth: 0,
          }}
        >
          <button type="button" className="hamburger-btn" onClick={toggleSidebar} aria-label="Toggle menu">
            <span />
            <span />
            <span />
          </button>

          <div
            className="cd-brand"
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <div
              className="cd-logo"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                overflow: "hidden",
                border: "2px solid #f6d88a",
                background: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <img
                src="/cheesedrawer-logo1.png"
                alt="CheeseDrawer logo"
                className="cd-logo-img"
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            </div>

            <div className="cd-brand-text" style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
              <span className="cd-title">Nicole&apos;s CheeseDrawer</span>
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="cd-header-right" style={{ marginLeft: "auto", display: "flex", alignItems: "center" }}>
          <button type="button" className="cd-logout" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside className={`app-sidebar ${sidebarOpen ? "app-sidebar-open" : ""}`} onClick={closeSidebar}>
        <div className="app-sidebar-inner" onClick={(e) => e.stopPropagation()}>
          <div className="app-sidebar-header">
            <h2>CheeseDrawer</h2>
            <p className="app-sidebar-subtitle">Little home base for your day</p>
          </div>

          <nav className="app-sidebar-nav">
            <NavItem to="/" label="Dashboard" location={location} onClick={closeSidebar} />
            <NavItem to="/groceries" label="Groceries" location={location} onClick={closeSidebar} />
            <NavItem to="/lists" label="Lists" location={location} onClick={closeSidebar} />
            <NavItem to="/recipes" label="Recipes" location={location} onClick={closeSidebar} />
            <NavItem to="/inventory" label="Inventory" location={location} onClick={closeSidebar} />
            <NavItem to="/ai" label="Ask Anything" location={location} onClick={closeSidebar} />
            <NavItem to="/settings" label="Settings" location={location} onClick={closeSidebar} />
            <NavItem to="/profile" label="Profile" location={location} onClick={closeSidebar} />
          </nav>
        </div>
      </aside>

      {/* Main */}
      <main className="app-main" onClick={closeSidebar}>
        <Outlet context={{ user }} />
      </main>
    </div>
  );
}

function NavItem({ to, label, location, onClick }) {
  const isActive = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);

  return (
    <Link to={to} onClick={onClick} className={isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"}>
      {label}
    </Link>
  );
}