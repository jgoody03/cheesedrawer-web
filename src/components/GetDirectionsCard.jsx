// src/components/GetDirectionsCard.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { FiNavigation, FiHome } from "react-icons/fi";

const HOME_KEY = "cd_home_address";

function isIOS() {
  const ua = navigator.userAgent || "";
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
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

// Small helper: compute a “box” around the user to keep results nearby
function makeViewbox(lat, lng, miles = 60) {
  // rough conversion: 1 deg lat ≈ 69 miles
  const latDelta = miles / 69;
  // lon delta shrinks by latitude
  const lonDelta = miles / (69 * Math.cos((lat * Math.PI) / 180));

  const left = lng - lonDelta;
  const right = lng + lonDelta;
  const top = lat + latDelta;
  const bottom = lat - latDelta;

  // nominatim wants: left,top,right,bottom
  return `${left},${top},${right},${bottom}`;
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

  // Local bias
  const [bias, setBias] = useState(null); // { lat, lng, countryCode? }
  const biasLoadedRef = useRef(false);

  const query = useMemo(() => destination.trim(), [destination]);

  // Grab location once (best effort) to bias suggestions locally
  useEffect(() => {
    if (biasLoadedRef.current) return;
    biasLoadedRef.current = true;

    (async () => {
      try {
        const { lat, lng } = await getCurrentPosition();

        // Optional: ask Nominatim what country we’re in to restrict results
        // (best effort; if it fails we still keep lat/lng bias)
        let countryCode = "";
        try {
          const revUrl =
            `https://nominatim.openstreetmap.org/reverse?format=json` +
            `&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}` +
            `&zoom=10&addressdetails=1`;

          const revRes = await fetch(revUrl, {
            headers: { Accept: "application/json" },
          });

          if (revRes.ok) {
            const rev = await revRes.json();
            countryCode = rev?.address?.country_code
              ? String(rev.address.country_code).toLowerCase()
              : "";
          }
        } catch {
          // ignore
        }

        setBias({ lat, lng, countryCode });
      } catch {
        // user denied geo or not available — we’ll just do global search
        setBias(null);
      }
    })();
  }, []);

  // Autocomplete search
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

        // Base URL
        let url =
          `https://nominatim.openstreetmap.org/search?format=json` +
          `&limit=6&addressdetails=1` +
          `&q=${encodeURIComponent(query)}`;

        // Prefer local language ordering/display if possible
        // (browser locale; fallback to en-US)
        const lang = navigator.language || "en-US";

        // If we have a geo bias, keep results near the user
        if (bias?.lat != null && bias?.lng != null) {
          // Restrict results into a box around the user (prevents “other countries” results)
          const vb = makeViewbox(bias.lat, bias.lng, 60);
          url += `&viewbox=${encodeURIComponent(vb)}&bounded=1`;

          // Optional: restrict to the detected country code (tightens results further)
          if (bias.countryCode) {
            url += `&countrycodes=${encodeURIComponent(bias.countryCode)}`;
          }
        } else {
          // If no geo is available, you *can* optionally default to US:
          // url += `&countrycodes=us`;
          // I’m leaving it off to avoid wrong behavior for users outside the US.
        }

        const res = await fetch(url, {
          signal: ac.signal,
          headers: {
            Accept: "application/json",
            "Accept-Language": lang,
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
    }, 250);

    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [query, bias]);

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

    let origin = "";
    try {
      const { lat, lng } = await getCurrentPosition();
      origin = `${lat},${lng}`;
    } catch {
      origin = "";
    }

    const webUrl = origin
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
          origin
        )}&destination=${encodeURIComponent(trimmed)}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(trimmed)}`;

    if (isIOS()) {
      const appUrl = origin
        ? `comgooglemaps://?saddr=${encodeURIComponent(
            origin
          )}&daddr=${encodeURIComponent(trimmed)}&directionsmode=driving`
        : `comgooglemaps://?daddr=${encodeURIComponent(trimmed)}&directionsmode=driving`;

      const start = Date.now();
      window.location.assign(appUrl);

      setTimeout(() => {
        if (document.visibilityState === "visible" && Date.now() - start < 2000) {
          window.location.assign(webUrl);
        }
      }, 700);

      return;
    }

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

            {!loadingSug &&
              suggestions.length > 0 &&
              suggestions.map((s) => (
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
