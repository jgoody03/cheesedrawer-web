import { useEffect, useRef, useState } from "react";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { FiMail, FiLock, FiLogIn, FiUserPlus } from "react-icons/fi";
import { auth } from "../firebase";
import { APP_CONFIG } from "../config/appConfig";
import { getHomePathForEmail } from "../utils/appIdentity";
import TerminalSplash from "../components/TerminalSplash";

export default function BrandedLogin({ appKey = "cheesedrawer" }) {
  const app =
    APP_CONFIG?.[appKey] ||
    APP_CONFIG?.cheesedrawer || {
      key: "cheesedrawer",
      appName: "CheeseDrawer",
      title: "CheeseDrawer",
      loginTitle: "Welcome",
      loginSubtitle: "Sign in to continue.",
      themeClass: "",
      homePath: "/dashboard",
      logoSrc: "/cheesedrawer-logo1.png",
    };

  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [bootChecking, setBootChecking] = useState(true);
  const [error, setError] = useState("");
  const [showSplash, setShowSplash] = useState(false);
  const [pendingPath, setPendingPath] = useState(null);

  const redirectedRef = useRef(false);

  useEffect(() => {
    document.body.classList.remove(
      "theme-xmas",
      "theme-spring",
      "theme-bloomboard",
      "theme-northline"
    );

    if (app.themeClass) {
      document.body.classList.add(app.themeClass);
    }

    let unsub = () => {};

    async function initAuthWatch() {
      try {
        await setPersistence(auth, browserLocalPersistence);
      } catch (err) {
        console.error("Failed to set auth persistence:", err);
      }

      unsub = onAuthStateChanged(auth, (existingUser) => {
        if (existingUser?.email && !redirectedRef.current) {
          const path =
            app.key === "bloomboard" || app.key === "northline"
              ? app.homePath
              : getHomePathForEmail(existingUser.email);

          redirectedRef.current = true;
          setPendingPath(path);
          setShowSplash(true);
        }

        setBootChecking(false);
      });
    }

    initAuthWatch();

    return () => {
      unsub();
      if (app.themeClass) {
        document.body.classList.remove(app.themeClass);
      }
    };
  }, [app]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setBusy(true);

      await setPersistence(auth, browserLocalPersistence);

      if (mode === "signin") {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);

        const nextPath =
          app.key === "bloomboard" || app.key === "northline"
            ? app.homePath
            : getHomePathForEmail(cred.user.email);

        redirectedRef.current = true;
        setPendingPath(nextPath);
        setShowSplash(true);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        redirectedRef.current = true;
        setPendingPath(app.homePath || "/dashboard");
        setShowSplash(true);
      }
    } catch (err) {
      console.error(err);
      setError(err?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (showSplash) {
    return (
      <TerminalSplash
        onDone={() => {
          if (pendingPath) {
            window.location.replace(pendingPath);
          }
        }}
      />
    );
  }

  if (bootChecking) {
    return <div className={`auth-page branded-auth-page branded-login ${app.themeClass}`} />;
  }

  return (
    <div className={`auth-page branded-auth-page branded-login ${app.themeClass}`}>
      <div className="auth-stack branded-auth-stack">
        <div className="branded-login-scene" aria-hidden="true">
          {app.key === "bloomboard" ? (
            <>
              <img src="/driftlizrd-logo.png" className="dl-logo" alt="DriftLizrd" />
              <img src="/driftlizrd-splat-pink.png" className="dl-splat dl-splat-1" alt="" />
              <img src="/driftlizrd-splat-lime.png" className="dl-splat dl-splat-2" alt="" />
              <img src="/driftlizrd-sticker-star.png" className="dl-sticker dl-star" alt="" />
              <img
                src="/driftlizrd-sticker-skullflower.png"
                className="dl-sticker dl-skull"
                alt=""
              />
              <img src="/driftlizrd-sticker-heart.png" className="dl-sticker dl-heart" alt="" />
            </>
          ) : app.key === "northline" ? (
            <>
              <div className="nl-grid" />
              <div className="nl-glow nl-glow-1" />
              <div className="nl-glow nl-glow-2" />
              <div className="nl-hud-line nl-hud-line-1" />
              <div className="nl-hud-line nl-hud-line-2" />
              <div className="nl-chip nl-chip-1">motion</div>
              <div className="nl-chip nl-chip-2">locked in</div>
              <div className="nl-chip nl-chip-3">all gas</div>
            </>
          ) : null}
        </div>

        {app.key !== "bloomboard" && (
          <div className="login-logo-wrap branded-login-logo-wrap" aria-hidden="true">
            <img
              src={app.logoSrc || "/cheesedrawer-logo1.png"}
              alt={app.appName}
              className="login-logo branded-login-logo"
            />
          </div>
        )}

        <div className="auth-card branded-auth-card">
          <div className="auth-brand branded-auth-brand">
            <h1 className="auth-title branded-auth-title">{app.loginTitle}</h1>
            <p className="auth-subtitle branded-auth-subtitle">{app.loginSubtitle}</p>
          </div>

          <form className="auth-form branded-auth-form" onSubmit={handleSubmit}>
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

            <button type="submit" className="auth-submit branded-auth-submit" disabled={busy}>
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

          <div className="auth-switch branded-auth-switch">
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
  );
}