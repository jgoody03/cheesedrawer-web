// src/pages/Profile.jsx
import { useEffect, useMemo, useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import { signOut, updateProfile } from "firebase/auth";

import {
  FiUser,
  FiHome,
  FiImage,
  FiCoffee,
  FiShoppingCart,
  FiBookOpen,
  FiMail,
  FiSave,
  FiLogOut,
  FiEdit3,
} from "react-icons/fi";

function firstInitial(text) {
  return (text || "?").trim().charAt(0).toUpperCase() || "?";
}

function isValidUrl(url) {
  if (!url) return true;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function Profile() {
  const outletContext = useOutletContext() || {};
  const outletUser = outletContext.user;
  const user = outletUser || auth.currentUser || null;

  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const [previewBroken, setPreviewBroken] = useState(false);

  // form fields
  const [displayName, setDisplayName] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [favoriteDrink, setFavoriteDrink] = useState("");
  const [favoriteStore, setFavoriteStore] = useState("");
  const [littleBio, setLittleBio] = useState("");

  const emailLabel = useMemo(() => user?.email || "", [user]);
  const avatarLetter = useMemo(
    () => firstInitial(displayName || user?.displayName || emailLabel),
    [displayName, user, emailLabel]
  );

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    async function loadProfile() {
      setError("");
      setStatus("");
      setPreviewBroken(false);

      try {
        const ref = doc(db, "users", user.uid);
        const snap = await getDoc(ref);

        if (snap.exists()) {
          const data = snap.data() || {};
          setDisplayName(data.displayName || user.displayName || "");
          setHouseholdName(data.householdName || "");
          setPhotoUrl(data.photoUrl || "");
          setFavoriteDrink(data.favoriteDrink || "");
          setFavoriteStore(data.favoriteStore || "");
          setLittleBio(data.littleBio || "");
        } else {
          setDisplayName(user.displayName || user.email || "");
        }
      } catch (err) {
        console.error("Error loading profile:", err);
        setError("Could not load your profile right now.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [user]);

  async function handleSave(e) {
    e.preventDefault();
    if (!user) {
      setError("You need to be signed in to update your profile.");
      return;
    }

    setError("");
    setStatus("");

    const dn = displayName.trim();
    const hn = householdName.trim();
    const pu = photoUrl.trim();
    const fd = favoriteDrink.trim();
    const fs = favoriteStore.trim();
    const lb = littleBio.trim();

    if (!isValidUrl(pu)) {
      setError("Photo URL must be a valid http/https link (or leave it blank).");
      return;
    }

    setSaving(true);

    try {
      const ref = doc(db, "users", user.uid);

      await setDoc(
        ref,
        {
          displayName: dn || null,
          householdName: hn || null,
          photoUrl: pu || null,
          favoriteDrink: fd || null,
          favoriteStore: fs || null,
          littleBio: lb || null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      if (dn && dn !== user.displayName) {
        await updateProfile(user, { displayName: dn });
      }

      setStatus("Profile saved ✨");
      setTimeout(() => setStatus(""), 2600);
    } catch (err) {
      console.error("Error saving profile:", err);
      setError("Something went wrong saving your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Error signing out:", err);
      alert("Could not sign out right now.");
    }
  }

  if (!user) {
    return (
      <div className="cd-page">
        <header className="cd-page-header">
          <h2 className="cd-page-title">
            <FiUser />
            Profile
          </h2>
          <p className="cd-page-subtitle">You need to be signed in to see your profile.</p>
        </header>
      </div>
    );
  }

  return (
    <div className="cd-page">
      {/* Header */}
      <header className="cd-page-header">
        <h2 className="cd-page-title">
          <FiUser />
          Profile
        </h2>
        <p className="cd-page-subtitle">
          A cozy little space for your name + home vibe. We’ll use this to personalize the dashboard and MagicAssistant.
        </p>
      </header>

      {loading ? (
        <p>Loading your profile…</p>
      ) : (
        <div className="cd-grid cd-grid-2 profile-layout">
          {/* Left: summary */}
          <section className="cd-card">
            <div className="profile-avatar-wrap">
              {photoUrl && !previewBroken ? (
                <img
                  src={photoUrl}
                  alt={displayName || user.email || "Profile"}
                  className="profile-avatar"
                  onError={() => setPreviewBroken(true)}
                />
              ) : (
                <div className="profile-avatar placeholder">{avatarLetter}</div>
              )}
            </div>

            <div className="profile-main-info">
              <div className="profile-name">
                {displayName || user.displayName || user.email || "Your name here"}
              </div>

              <div className="profile-email">
                <FiMail style={{ marginRight: 6 }} />
                {emailLabel}
              </div>

              {householdName && (
                <div className="profile-household">
                  <FiHome style={{ marginRight: 6 }} />
                  Home: <strong>{householdName}</strong>
                </div>
              )}

              {favoriteDrink && (
                <div className="profile-pill">
                  <FiCoffee style={{ marginRight: 6 }} />
                  Favorite drink: {favoriteDrink}
                </div>
              )}

              {favoriteStore && (
                <div className="profile-pill">
                  <FiShoppingCart style={{ marginRight: 6 }} />
                  Go-to store: {favoriteStore}
                </div>
              )}

              {littleBio && (
                <div className="cd-help" style={{ marginTop: 10 }}>
                  <FiBookOpen style={{ marginRight: 6, verticalAlign: "middle" }} />
                  {littleBio}
                </div>
              )}

              {previewBroken && photoUrl && (
                <div className="cd-help" style={{ marginTop: 10 }}>
                  Image preview couldn’t load — the URL might be blocked or invalid.
                </div>
              )}
            </div>

            <button type="button" className="profile-logout-btn" onClick={handleLogout} style={{ marginTop: 12 }}>
              <FiLogOut style={{ marginRight: 6 }} />
              Log out
            </button>
          </section>

          {/* Right: form */}
          <section className="cd-card">
            <div className="card-header-main">
              <span className="card-icon card-icon-purple" aria-hidden="true">
                <FiEdit3 />
              </span>
              <div className="card-header">
                <h3>Edit profile</h3>
                <div className="card-subtitle">These are used across the app (Dashboard, Assistant, etc.)</div>
              </div>
            </div>

            <form onSubmit={handleSave} className="profile-form" style={{ marginTop: 12 }}>
              <div className="profile-field">
                <label>
                  <FiEdit3 style={{ marginRight: 6 }} />
                  Display name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nicole, The Drawer Boss, etc."
                />
              </div>

              <div className="profile-field">
                <label>
                  <FiHome style={{ marginRight: 6 }} />
                  Household name
                </label>
                <input
                  type="text"
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  placeholder="Our kitchen, Casa Cozy, etc."
                />
              </div>

              <div className="profile-field">
                <label>
                  <FiImage style={{ marginRight: 6 }} />
                  Photo URL
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => {
                    setPhotoUrl(e.target.value);
                    setPreviewBroken(false);
                  }}
                  placeholder="https://…"
                />
              </div>

              <div className="profile-field">
                <label>
                  <FiCoffee style={{ marginRight: 6 }} />
                  Favorite cozy drink
                </label>
                <input
                  type="text"
                  value={favoriteDrink}
                  onChange={(e) => setFavoriteDrink(e.target.value)}
                  placeholder="Iced vanilla latte, chai…"
                />
              </div>

              <div className="profile-field">
                <label>
                  <FiShoppingCart style={{ marginRight: 6 }} />
                  Go-to grocery store
                </label>
                <input
                  type="text"
                  value={favoriteStore}
                  onChange={(e) => setFavoriteStore(e.target.value)}
                  placeholder="Publix, Costco, Trader Joe’s…"
                />
              </div>

              <div className="profile-field">
                <label>
                  <FiBookOpen style={{ marginRight: 6 }} />
                  Little bio
                </label>
                <textarea
                  rows={3}
                  value={littleBio}
                  onChange={(e) => setLittleBio(e.target.value)}
                  placeholder="One or two sentences about your cozy life."
                />
              </div>

              {error && <div className="error profile-error">{error}</div>}
              {status && <div className="profile-status">{status}</div>}

              <button type="submit" disabled={saving}>
                {saving ? (
                  "Saving…"
                ) : (
                  <>
                    <FiSave style={{ marginRight: 6 }} />
                    Save profile
                  </>
                )}
              </button>

              <p className="profile-footnote">
                Next up: we’ll use these to make MagicAssistant more “you” (store-based grocery nudges, drink reminders, etc.)
              </p>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
