// src/layouts/AppShell.jsx
import { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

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
      {/* NEW isolated CheeseDrawer header */}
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
        {/* LEFT: hamburger + logo + title */}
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

            <div
              className="cd-brand-text"
              style={{
                display: "flex",
                flexDirection: "column",
                minWidth: 0,
              }}
            >
              <span className="cd-title">Nicole's CheeseDrawer</span>
            </div>
          </div>
        </div>

        {/* RIGHT: logout */}
        <div
          className="cd-header-right"
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
          }}
        >
          <button
            type="button"
            className="cd-logout"
            onClick={handleLogout}
            style={{
              border: "1px solid rgba(0,0,0,0.08)",
              borderRadius: "999px",
              padding: "0.3rem 0.9rem",
              background: "#fff",
              fontSize: "0.85rem",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            Log out
          </button>
        </div>
      </header>

      {/* Sidebar (overlay on mobile, fixed on desktop) */}
      <aside
        className={`app-sidebar ${sidebarOpen ? "app-sidebar-open" : ""}`}
        onClick={closeSidebar}
      >
        <div className="app-sidebar-inner" onClick={(e) => e.stopPropagation()}>
          <div className="app-sidebar-header">
            <h2>CheeseDrawer</h2>
            <p className="app-sidebar-subtitle">Little home base for your day</p>
          </div>

          <nav className="app-sidebar-nav">
            <NavItem to="/" label="Dashboard" location={location} onClick={closeSidebar} />

            {/* ✅ NEW */}
            <NavItem
              to="/groceries"
              label="Groceries"
              location={location}
              onClick={closeSidebar}
            />

            <NavItem to="/lists" label="Lists" location={location} onClick={closeSidebar} />
            <NavItem to="/recipes" label="Recipes" location={location} onClick={closeSidebar} />
            <NavItem
              to="/inventory"
              label="Inventory"
              location={location}
              onClick={closeSidebar}
            />
            <NavItem to="/ai" label="Ask Anything" location={location} onClick={closeSidebar} />
            <NavItem
              to="/settings"
              label="Settings"
              location={location}
              onClick={closeSidebar}
            />
            <NavItem to="/profile" label="Profile" location={location} onClick={closeSidebar} />
          </nav>
        </div>
      </aside>

      {/* Main content area */}
      <main className="app-main" onClick={closeSidebar}>
<Outlet context={{ user: auth.currentUser }} />
      </main>
    </div>
  );
}

function NavItem({ to, label, location, onClick }) {
  const isActive = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);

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
