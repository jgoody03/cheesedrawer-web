// src/App.jsx
import { useEffect, useState } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";

export default function App() {
  const navigate = useNavigate();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Global theme hook (Spring)
    document.body.classList.remove("theme-xmas");
    document.body.classList.add("theme-spring");
    return () => document.body.classList.remove("theme-spring");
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
    return <div className="full-screen-center">Checking your CheeseDrawer session…</div>;
  }

  if (!user) return null;

  return <Outlet context={{ user }} />;
}