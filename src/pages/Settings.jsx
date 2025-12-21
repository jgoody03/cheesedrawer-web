// src/pages/Settings.jsx
import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  subscribeUserToPush,
  unsubscribeUserFromPush,
} from "../push/subscribeToPush";

import { FiSettings, FiBell, FiSliders } from "react-icons/fi";

/* =========================
   Secret Snow Controls
========================= */
const SNOW_MODE_KEY = "cd_snow_mode";
const SHOW_SNOW_CONTROLS_KEY = "cd_show_snow_controls";

const SNOW_MODES = [
  { key: "off", label: "Off" },
  { key: "subtle", label: "Subtle" },
  { key: "cozy", label: "Cozy" },
  { key: "blizzard", label: "Blizzard" },
];

function readSnowMode() {
  try {
    return localStorage.getItem(SNOW_MODE_KEY) || "cozy";
  } catch {
    return "cozy";
  }
}

function writeSnowMode(mode) {
  try {
    localStorage.setItem(SNOW_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

function readShowSnowControls() {
  try {
    return localStorage.getItem(SHOW_SNOW_CONTROLS_KEY) === "1";
  } catch {
    return false;
  }
}

function writeShowSnowControls(val) {
  try {
    localStorage.setItem(SHOW_SNOW_CONTROLS_KEY, val ? "1" : "0");
  } catch {
    // ignore
  }
}

function applySnowModeToBody(mode) {
  // CSS can key off this:
  // body[data-snow="off" | "subtle" | "cozy" | "blizzard"]
  document.body.dataset.snow = mode;
}

/* =========================
   Assistant vibe (local-only)
========================= */
const ASSISTANT_MODE_KEY = "cd_assistant_mode";

const ASSISTANT_MODES = [
  { key: "cozy", label: "Cozy", desc: "Warm, calm, supportive" },
  { key: "sassy", label: "Sassy-lite", desc: "Playful, light teasing" },
  { key: "roast", label: "Roast-me", desc: "Funny but still loving" },
];

function readAssistantMode() {
  try {
    return localStorage.getItem(ASSISTANT_MODE_KEY) || "cozy";
  } catch {
    return "cozy";
  }
}

function writeAssistantMode(mode) {
  try {
    localStorage.setItem(ASSISTANT_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export default function Settings() {
  const outletContext = useOutletContext() || {};
  const outletUser = outletContext.user;
  const user = outletUser || auth.currentUser || null;

  // Push notifications
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [checking, setChecking] = useState(true);
  const [working, setWorking] = useState(false);

  // Assistant vibe
  const [assistantMode, setAssistantMode] = useState(() => readAssistantMode());
  const assistantModeLabel = useMemo(() => {
    return ASSISTANT_MODES.find((m) => m.key === assistantMode)?.label || "Cozy";
  }, [assistantMode]);

  // Secret snow
  const [showSnowControls, setShowSnowControls] = useState(() =>
    readShowSnowControls()
  );
  const [snowMode, setSnowMode] = useState(() => readSnowMode());
  const [snowTapCount, setSnowTapCount] = useState(0);

  // Apply snow mode immediately + persist changes
  useEffect(() => {
    applySnowModeToBody(snowMode);
    writeSnowMode(snowMode);
  }, [snowMode]);

  // Persist unlock state (so you don't have to tap 5 times every time)
  useEffect(() => {
    writeShowSnowControls(showSnowControls);
  }, [showSnowControls]);

  // Watch Firestore for whether a pushSubscription doc exists.
  useEffect(() => {
    if (!user) {
      setNotificationsEnabled(false);
      setChecking(false);
      return;
    }

    const ref = doc(db, "users", user.uid, "meta", "pushSubscription");
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setNotificationsEnabled(snap.exists());
        setChecking(false);
      },
      () => {
        setNotificationsEnabled(false);
        setChecking(false);
      }
    );

    return () => unsub();
  }, [user]);

  function handleAppearanceTitleTap() {
    setSnowTapCount((prev) => {
      const next = prev + 1;

      // unlock at 5 taps
      if (next >= 5) {
        setShowSnowControls(true);
        return 0;
      }
      return next;
    });
  }

  async function handleToggleNotifications(next) {
    if (!user) {
      alert("You need to be logged in to change notification settings.");
      return;
    }

    try {
      setWorking(true);

      // iOS / Safari “denied” handling
      if (
        next &&
        typeof Notification !== "undefined" &&
        Notification.permission === "denied"
      ) {
        setWorking(false);
        setNotificationsEnabled(false);
        alert(
          "Notifications are currently blocked for this browser on your iPhone.\n\n" +
            "Go to iPhone Settings → Notifications → Safari (or your browser/PWA) " +
            "and enable notifications, then come back here and turn this switch on again."
        );
        return;
      }

      if (next) {
        await subscribeUserToPush(user);
      } else {
        await unsubscribeUserFromPush(user);
      }
    } catch (err) {
      console.error("Error updating notification settings:", err);
      alert("Something went wrong updating notifications.");
    } finally {
      setWorking(false);
    }
  }

  function handleAssistantModeChange(mode) {
    setAssistantMode(mode);
    writeAssistantMode(mode);
  }

  return (
    <div className="settings-page">
      {/* Top header */}
      <div className="cd-card">
        <h2 className="settings-title" style={{ margin: 0 }}>
          <FiSettings style={{ marginRight: 8, verticalAlign: "middle" }} />
          Settings
        </h2>

        <p className="settings-subtitle cd-muted" style={{ marginTop: 8 }}>
          App-level preferences, notifications, and a few switches behind the
          scenes.
        </p>
      </div>

      {/* Appearance + Secret Snow */}
      <div className="cd-card" style={{ marginTop: 12 }}>
        <h3
          className="cd-section-title"
          style={{ margin: 0, cursor: "pointer", userSelect: "none" }}
          onClick={handleAppearanceTitleTap}
          title="(psst)"
        >
          Appearance
        </h3>

        <p className="cd-muted" style={{ marginTop: 8, marginBottom: 0 }}>
          Theme tweaks live here. (There’s a secret snow setting if you tap this
          header 5 times.)
        </p>

        {showSnowControls && (
          <div style={{ marginTop: 12 }}>
            <div className="cd-muted" style={{ marginBottom: 8 }}>
              ❄️ Secret snow setting
            </div>

            <div className="assistant-mode-group">
              {SNOW_MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  className={
                    "assistant-mode-btn" + (snowMode === m.key ? " active" : "")
                  }
                  onClick={() => setSnowMode(m.key)}
                >
                  <div className="mode-title">{m.label}</div>
                  <div className="mode-desc">
                    {m.key === "off" && "No snow at all."}
                    {m.key === "subtle" && "Light drift in the background."}
                    {m.key === "cozy" && "A nice visible snowfall."}
                    {m.key === "blizzard" && "Maximum snow. No regrets."}
                  </div>
                  {snowMode === m.key && (
                    <div className="mode-active-tag">Active</div>
                  )}
                </button>
              ))}
            </div>

            <div className="cd-muted" style={{ marginTop: 10, fontSize: 13 }}>
              Applied instantly. (CSS reads <code>body[data-snow]</code>.)
            </div>
          </div>
        )}
      </div>

      {/* Assistant vibe */}
      <section className="cd-card" style={{ marginTop: 12 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <div
            aria-hidden="true"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid rgba(0,0,0,0.08)",
              background: "rgba(246,216,138,0.35)",
              flexShrink: 0,
            }}
          >
            <FiSliders />
          </div>

          <div style={{ minWidth: 0 }}>
            <h3 className="cd-section-title" style={{ margin: 0 }}>
              Assistant vibe
            </h3>
            <div className="cd-muted" style={{ marginTop: 6 }}>
              Choose how she talks to you. <strong>Current:</strong>{" "}
              {assistantModeLabel}
            </div>
          </div>
        </div>

        <div className="assistant-mode-group" style={{ marginTop: 12 }}>
          {ASSISTANT_MODES.map(({ key, label, desc }) => {
            const active = assistantMode === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleAssistantModeChange(key)}
                className={`assistant-mode-btn ${active ? "active" : ""}`}
              >
                <div className="mode-title">{label}</div>
                <div className="mode-desc">{desc}</div>
                {active && <div className="mode-active-tag">Active</div>}
              </button>
            );
          })}
        </div>

        <p className="cd-muted" style={{ marginTop: 12, marginBottom: 0 }}>
          Tip: This changes the tone of replies. Roast mode is still meant to be
          kind.
        </p>
      </section>

      {/* Notifications */}
      <div
        className="settings-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 12,
          marginTop: 12,
        }}
      >
        <section className="cd-card">
          <h3 className="cd-section-title" style={{ marginTop: 0 }}>
            <FiBell style={{ marginRight: 6, verticalAlign: "middle" }} />
            Notifications
          </h3>

          <p className="cd-muted" style={{ marginTop: 6 }}>
            Let CheeseDrawer gently tap you on the shoulder with reminders, cozy
            messages, and nudges.
          </p>

          <div
            className="settings-toggle-row"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginTop: 10,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div className="settings-toggle-label" style={{ fontWeight: 800 }}>
                Push notifications{" "}
                {checking && (
                  <span className="settings-tag" style={{ marginLeft: 8 }}>
                    Checking…
                  </span>
                )}
                {working && !checking && (
                  <span className="settings-tag" style={{ marginLeft: 8 }}>
                    Saving…
                  </span>
                )}
              </div>
              <div className="cd-muted" style={{ marginTop: 4, fontSize: 13 }}>
                Turn this on to allow CheeseDrawer to send notifications to this
                device.
              </div>
            </div>

            <label className="switch" style={{ flexShrink: 0 }}>
              <input
                type="checkbox"
                onChange={(e) => handleToggleNotifications(e.target.checked)}
                checked={notificationsEnabled}
                disabled={checking || working}
              />
              <span className="slider" />
            </label>
          </div>

          <p className="cd-muted" style={{ marginTop: 10, marginBottom: 0 }}>
            On iPhone, this works best when CheeseDrawer is installed to your
            Home Screen as a PWA and you&apos;ve allowed notifications in Safari.
          </p>
        </section>
      </div>
    </div>
  );
}
