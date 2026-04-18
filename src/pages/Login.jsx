// src/pages/Login.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "../firebase";
import { FiMail, FiLock, FiLogIn, FiUserPlus } from "react-icons/fi";
import BrandedLogin from "./BrandedLogin";

export default function Login() {
  return <BrandedLogin appKey="cheesedrawer" />;
}
// ✅ Removed: import "../styles/christmas.css";

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("signin"); // "signin" or "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      }
      navigate("/", { replace: true });
    } catch (err) {
      console.error(err);
      setError(err?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    // ✅ Removed Christmas wrapper classes: cd-xmas cd-login-xmas
    <div className="cd-login">
      <div className="auth-page">
        {/* Column stack so logo is ABOVE the card */}
        <div className="auth-stack">
          {/* ✅ Removed santa-hat marker class: cd-xmas-logo */}
          <div className="login-logo-wrap" aria-hidden="true">
            {/* Option A: Easter bunny logo (recommended) */}
            <img
              src="/cheesedrawer-logo1.png"
              alt="CheeseDrawer"
              className="login-logo"
            />

            {/* Option B: Original logo (if you want to revert)
            <img
              src="/cheesedrawer-logo1.png"
              alt="CheeseDrawer"
              className="login-logo"
            />
            */}
          </div>

          <div className="auth-card">
            <div className="auth-brand">
              <div className="auth-pill">CheeseDrawer</div>
              <h1 className="auth-title">Welcome to CheeseDrawer</h1>
              <p className="auth-subtitle">Log in to your cozy kitchen companion.</p>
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