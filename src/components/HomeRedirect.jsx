import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import { getHomePathForEmail } from "../utils/appIdentity";
import TerminalSplash from "../components/TerminalSplash";

export default function HomeRedirect() {
  const [user, setUser] = useState(undefined);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser || null);
    });

    return () => unsub();
  }, []);

  if (user === undefined) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const homePath = getHomePathForEmail(user.email);

  if (showSplash) {
    return (
      <TerminalSplash
        onDone={() => {
          setShowSplash(false);
        }}
      />
    );
  }

  return <Navigate to={homePath} replace />;
}