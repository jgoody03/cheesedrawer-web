// src/pages/BrandedLogin.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
} from "firebase/auth";
import { FiMail, FiLock, FiLogIn, FiUserPlus } from "react-icons/fi";
import { auth } from "../firebase";
import { APP_CONFIG } from "../config/appConfig";
import { getHomePathForEmail } from "../utils/appIdentity";

export default function BrandedLogin({ appKey = "cheesedrawer" }) {
  const navigate = useNavigate();
  const app = APP_CONFIG[appKey] || APP_CONFIG.cheesedrawer;

  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.body.classList.remove(
      "theme-xmas",
      "theme-spring",
      "theme-bloomboard",
      "theme-northline"
    );
    document.body.classList.add(app.themeClass);

    return () => {
      document.body.classList.remove(app.themeClass);
    };
  }, [app.themeClass]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user?.email) {
        navigate(getHomePathForEmail(user.email), { replace: true });
      }
    });

    return () => unsub();
  }, [navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setBusy(true);

      if (mode === "signin") {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        navigate(getHomePathForEmail(cred.user.email), { replace: true });
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        navigate(getHomePathForEmail(cred.user.email), { replace: true });
      }
    } catch (err) {
      console.error(err);
      setError(err?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`cd-login ${app.themeClass}`}>
      <div className="auth-page">
        <div className="auth-stack">
          <div className="login-logo-wrap" aria-hidden="true">
            <img src={app.logoSrc} alt={app.appName} className="login-logo" />
          </div>

          <div className="auth-card branded-auth-card">
            <div className="auth-brand">
              <div className="auth-pill">{app.appName}</div>
              <h1 className="auth-title">{app.loginTitle}</h1>
              <p className="auth-subtitle">{app.loginSubtitle}</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-field">
                <span>Email</span>
                <div className="auth-input-with-icon">
                  <FiMail className="auth-input-icon" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Password</span>
                <div className="auth-input-with-icon">
                  <FiLock className="auth-input-icon" />
                  <input
                    type="password"
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
              </label>

              {error && <div className="auth-error">{error}</div>}

              <button type="submit" className="auth-submit" disabled={busy}>
                {busy ? (
                  "Just a sec…"
                ) : mode === "signin" ? (
                  <>
                    <FiLogIn className="auth-btn-icon" />
                    <span>Sign in</span>
                  </>
                ) : (
                  <>
                    <FiUserPlus className="auth-btn-icon" />
                    <span>Create account</span>
                  </>
                )}
              </button>
            </form>

            <div className="auth-switch">
              {mode === "signin" ? (
                <>
                  <span>Need a new login?</span>
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className="auth-link-btn"
                    disabled={busy}
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="auth-link-btn"
                    disabled={busy}
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}