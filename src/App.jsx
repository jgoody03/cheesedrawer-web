// src/App.jsx
import { useEffect, useState } from "react";
import { useNavigate, NavLink, Outlet } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import CheeseHeader from "./components/CheeseHeader";
export default function App() {
  console.log("APP RENDERED");

  const navigate = useNavigate();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // ✅ TEMP: enable Christmas theme globally (remove later)
    document.body.classList.add("theme-xmas");
    // ✅ TEMP PROOF (remove later)
  document.body.style.outline = "6px solid red";
  console.log("theme-xmas applied?", document.body.classList.contains("theme-xmas"));
    return () => document.body.classList.remove("theme-xmas");
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setCheckingAuth(false);
        navigate("/login", { replace: true });
      } else {
        setUser(firebaseUser);
        setCheckingAuth(false);
      }
    });

    return () => unsub();
  }, [navigate]);

  if (checkingAuth) {
    return (
      <div className="full-screen-center">
        Checking your CheeseDrawer session…
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="app-shell">
      <CheeseHeader user={user} />

      <div className="app-body">
        <nav className="app-sidebar">
          <div className="sidebar-section">
            <SidebarLink to="/">Dashboard</SidebarLink>
            <SidebarLink to="/groceries">Groceries</SidebarLink>
            <SidebarLink to="/recipes">Recipes</SidebarLink>
            <SidebarLink to="/inventory">Inventory</SidebarLink>
            <SidebarLink to="/lists">Lists</SidebarLink>
            <SidebarLink to="/ai">Ask Anything</SidebarLink>
          </div>
          <div className="sidebar-section sidebar-bottom">
            <SidebarLink to="/profile">Profile</SidebarLink>
            <SidebarLink to="/settings">Settings</SidebarLink>
          </div>
        </nav>

        {/* ✅ Lights will wrap whatever is inside app-main */}
        <main className="app-main">
          <Outlet context={{ user }} />
        </main>
      </div>
    </div>
  );
}

function SidebarLink({ to, children }) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        "sidebar-link" + (isActive ? " sidebar-link-active" : "")
      }
    >
      {children}
    </NavLink>
  );
}
