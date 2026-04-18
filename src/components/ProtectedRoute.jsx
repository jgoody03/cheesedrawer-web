// src/components/ProtectedRoute.jsx
import { useEffect, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

function todayKey() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState(null);

  // Auth gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u || null);
      setChecking(false);
    });
    return () => unsub();
  }, []);

  // Auto-launch mission once per day after login
  const shouldAutoLaunchMission = useMemo(() => {
    if (!user) return false;

    // Don’t auto-launch on login page or if already on mission
    if (location.pathname === "/login") return false;
    if (location.pathname.startsWith("/mission")) return false;

    // Only once per day
    const key = `cd_mission_seen_${todayKey()}`;
    try {
      const seen = localStorage.getItem(key);
      return !seen;
    } catch {
      return false;
    }
  }, [user, location.pathname]);

  useEffect(() => {
    if (!shouldAutoLaunchMission) return;

    const key = `cd_mission_seen_${todayKey()}`;
    try {
      // mark as seen for the day
      localStorage.setItem(key, "1");

      // save where to return to (optional, useful for Mission “Close” button)
      localStorage.setItem("cd_mission_return_to", location.pathname || "/");
    } catch {}

    navigate("/mission", { replace: true, state: { from: location.pathname || "/" } });
  }, [shouldAutoLaunchMission, navigate, location.pathname]);

  if (checking) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Quicksand, sans-serif",
          color: "#4f277d",
        }}
      >
        Loading CheeseDrawer…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
