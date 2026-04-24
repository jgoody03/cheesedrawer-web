import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser || null);
      setCheckingAuth(false);
    });

    return () => unsub();
  }, []);

  if (checkingAuth) {
    return <div className="full-screen-center">Checking your session…</div>;
  }

  if (!user) {
    const pathname = location.pathname || "/";
    const loginPath = pathname.startsWith("/bloomboard")
      ? "/bloomboard/login"
      : pathname.startsWith("/northline")
      ? "/northline/login"
      : "/login";

    return <Navigate to={loginPath} replace />;
  }

  return children;
}