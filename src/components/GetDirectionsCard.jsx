import { useEffect, useMemo, useState } from "react";
import { FiNavigation, FiHome } from "react-icons/fi";

const HOME_KEY = "cd_home_address";

function isIOS() {
  const ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject("Geolocation not supported");
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}

export default function GetDirectionsCard() {
  const [destination, setDestination] = useState("");
  const [homeAddress, setHomeAddress] = useState(() => {
    try {
      return localStorage.getItem(HOME_KEY) || "";
    } catch {
      return "";
    }
  });

  // Suggestions
  const [suggestions, setSuggestions] = useState([]);
  const [openSug, setOpenSug] = useState(false);
  const [loadingSug, setLoadingSug] = useState(false);

  const query = useMemo(() => destination.trim(), [destination]);

  useEffect(() => {
    if (!query || query.length < 3) {
      setSuggestions([]);
      setOpenSug(false);
      return;
    }

    const ac = new AbortController();
    const t = setTimeout(async () => {
      try {
        setLoadingSug(true);
        // OpenStreetMap Nominatim (simple, no key). Limit results for UI.
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=6&addressdetails=1&q=${encodeURIComponent(
          query
        )}`;

        const res = await fetch(url, {
          signal: ac.signal,
          headers: {
            // Some providers like a bit of identification
            "Accept": "application/json",
          },
        });

        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();

        const list = (data || []).map((x) => ({
          id: `${x.place_id}`,
          label: x.display_name,
        }));

        setSuggestions(list);
        setOpenSug(true);
      } catch (e) {
        if (e.name !== "AbortError") {
          setSuggestions([]);
          setOpenSug(false);
        }
      } finally {
        setLoadingSug(false);
      }
    }, 250); // debounce

    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [query]);

  function pickSuggestion(label) {
    setDestination(label);
    setOpenSug(false);
  }

  function saveHome() {
    const trimmed = destination.trim();
    if (!trimmed) return;
    try {
      localStorage.setItem(HOME_KEY, trimmed);
    } catch {}
    setHomeAddress(trimmed);
  }

  async function openMaps(dest) {
    const trimmed = (dest || "").trim();
    if (!trimmed) return;

    // Try to get precise origin; fallback to Google’s auto-detect
    let origin = "";
    try {
      const { lat, lng } = await getCurrentPosition();
      origin = `${lat},${lng}`;
    } catch {
      origin = "";
    }

    // Web URL always works (if iOS allows leaving PWA)
    const webUrl =
      origin
        ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
            origin
          )}&destination=${encodeURIComponent(trimmed)}`
        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(trimmed)}`;

    // iOS: try Google Maps app deep link first, then fallback to web
if (isIOS()) {
  const appUrl = origin
    ? `comgooglemaps://?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(trimmed)}&directionsmode=driving`
    : `comgooglemaps://?daddr=${encodeURIComponent(trimmed)}&directionsmode=driving`;

  const start = Date.now();
  window.location.assign(appUrl);

  setTimeout(() => {
    // If we’re still visible after ~700ms, assume the app didn’t open
    if (document.visibilityState === "visible" && Date.now() - start < 2000) {
      window.location.assign(webUrl);
    }
  }, 700);

  return;
}

    // Android/desktop: use assign (more reliable than window.open in some contexts)
    window.open(webUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="dashboard-card cd-card cd-card--tint-sky">
      <div className="card-header">
        <div className="card-header-main">
          <span className="card-icon card-icon-sky">
            <FiNavigation />
          </span>
          <div>
            <h3>Get Directions</h3>
            <span className="card-subtitle">Quick route to wherever you’re headed.</span>
          </div>
        </div>
      </div>

<div style={{ marginTop: 8 }} className="cd-autocomplete-wrap">
  <input
    type="text"
    inputMode="text"
    autoComplete="street-address"
    placeholder="Start typing an address…"
    className="cd-input"
    value={destination}
    onChange={(e) => setDestination(e.target.value)}
    onFocus={() => suggestions.length && setOpenSug(true)}
    onBlur={() => setTimeout(() => setOpenSug(false), 150)}
  />

{openSug && (
  <div className="cd-autocomplete-dropdown">
    {loadingSug && <div className="cd-autocomplete-muted">Searching…</div>}

    {!loadingSug && suggestions.length > 0 && suggestions.map((s) => (
      <button
        key={s.id}
        type="button"
        className="cd-autocomplete-item"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => pickSuggestion(s.label)}
      >
        {s.label}
      </button>
    ))}

    {!loadingSug && suggestions.length === 0 && (
      <div className="cd-autocomplete-muted">No matches yet — keep typing.</div>
    )}
  </div>
)}
</div>

      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
        <button
          className="cd-btn-primary"
          type="button"
          disabled={!destination.trim()}
          onClick={() => openMaps(destination)}
        >
          Go from here →
        </button>

        {homeAddress ? (
          <button
            className="cd-btn-secondary"
            type="button"
            onClick={() => openMaps(homeAddress)}
            title="Go Home"
          >
            <FiHome style={{ marginRight: 6 }} />
            Home
          </button>
        ) : (
          <button
            className="cd-btn-secondary"
            type="button"
            disabled={!destination.trim()}
            onClick={saveHome}
            title="Save as Home"
          >
            <FiHome style={{ marginRight: 6 }} />
            Save Home
          </button>
        )}
      </div>
    </div>
  );
}
