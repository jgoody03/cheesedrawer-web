// src/components/WeatherWidget.jsx
import React, { useEffect, useMemo, useState } from "react";

const DEFAULT_LOCATION = {
  name: "Your area",
  latitude: 39.95,
  longitude: -75.16,
};

function mapWeatherCode(code) {
  if (code == null) return { label: "Unknown", icon: "🌤️" };
  if ([0].includes(code)) return { label: "Clear sky", icon: "☀️" };
  if ([1, 2].includes(code)) return { label: "Partly cloudy", icon: "⛅" };
  if ([3].includes(code)) return { label: "Cloudy", icon: "☁️" };
  if ([45, 48].includes(code)) return { label: "Foggy", icon: "🌫️" };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: "Drizzle", icon: "🌦️" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: "Rain", icon: "🌧️" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: "Snow", icon: "❄️" };
  if ([95, 96, 99].includes(code)) return { label: "Stormy", icon: "⛈️" };
  return { label: "Mixed conditions", icon: "🌤️" };
}

function shortDayLabel(isoDate) {
  // Force local-midday to avoid timezone edge cases
  const d = new Date(`${isoDate}T12:00:00`);
  return d.toLocaleDateString(undefined, { weekday: "short" });
}

export default function WeatherWidget() {
  const [loading, setLoading] = useState(true);
  const [locationLabel, setLocationLabel] = useState(DEFAULT_LOCATION.name);
  const [currentTemp, setCurrentTemp] = useState(null);
  const [currentCode, setCurrentCode] = useState(null);
  const [daily, setDaily] = useState([]); // [{ date, max, min, code }]
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(false);

  // ✅ store last coords so we can link to full forecast reliably
  const [coords, setCoords] = useState({
    latitude: DEFAULT_LOCATION.latitude,
    longitude: DEFAULT_LOCATION.longitude,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadWeather(lat, lon, label) {
      try {
        setLoading(true);
        setError(null);

        const url =
          `https://api.open-meteo.com/v1/forecast` +
          `?latitude=${lat}` +
          `&longitude=${lon}` +
          `&current_weather=true` +
          `&daily=temperature_2m_max,temperature_2m_min,weathercode` +
          `&timezone=auto` +
          `&temperature_unit=fahrenheit`;

        const res = await fetch(url);
        if (!res.ok) throw new Error(`Weather request failed (${res.status})`);

        const data = await res.json();
        if (cancelled) return;

        setCoords({ latitude: lat, longitude: lon });

        const current = data.current_weather || {};
        setCurrentTemp(current.temperature ?? null);
        setCurrentCode(current.weathercode ?? null);
        setLocationLabel(label);

        const d = data.daily || {};
        const times = d.time || [];
        const maxes = d.temperature_2m_max || [];
        const mins = d.temperature_2m_min || [];
        const codes = d.weathercode || [];

        const combined = times.map((t, idx) => ({
          date: t,
          max: maxes[idx],
          min: mins[idx],
          code: codes[idx],
        }));

        setDaily(combined);
      } catch (err) {
        console.error("Error loading weather:", err);
        if (!cancelled) setError("Unable to load weather right now.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (cancelled) return;
          const { latitude, longitude } = pos.coords;
          loadWeather(latitude, longitude, "Near you");
        },
        () => {
          loadWeather(DEFAULT_LOCATION.latitude, DEFAULT_LOCATION.longitude, DEFAULT_LOCATION.name);
        },
        { timeout: 7000 }
      );
    } else {
      loadWeather(DEFAULT_LOCATION.latitude, DEFAULT_LOCATION.longitude, DEFAULT_LOCATION.name);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const currentMapped = useMemo(() => mapWeatherCode(currentCode), [currentCode]);
  const daysToShow = expanded ? daily : daily.slice(0, 6);

  const todayMax = daily?.[0]?.max;
  const todayMin = daily?.[0]?.min;

  // ✅ NOAA full forecast link (stable)
  function openFullForecast() {
    const lat = Number(coords.latitude).toFixed(4);
    const lon = Number(coords.longitude).toFixed(4);
    const url = `https://forecast.weather.gov/MapClick.php?lat=${lat}&lon=${lon}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="weather-card-body">
      <div className="weather-top">
        <div className="weather-main">
          {loading ? (
            <>
              <div className="weather-temp">--</div>
              <div className="weather-condition">Loading forecast…</div>
              <div className="weather-location">{locationLabel}</div>
            </>
          ) : error ? (
            <>
              <div className="weather-temp">--</div>
              <div className="weather-condition">Oops</div>
              <div className="weather-location">{error}</div>
            </>
          ) : (
            <>
              <div className="weather-temp">
                {currentTemp != null ? `${Math.round(currentTemp)}°` : "--"}
              </div>
              <div className="weather-condition">{currentMapped.label}</div>
              <div className="weather-location">{locationLabel}</div>

              {(todayMax != null || todayMin != null) && (
                <div className="weather-meta">
                  Today:&nbsp;
                  {todayMax != null ? `High ${Math.round(todayMax)}°` : "High —"} ·{" "}
                  {todayMin != null ? `Low ${Math.round(todayMin)}°` : "Low —"}
                </div>
              )}
            </>
          )}
        </div>

        <div className="weather-icon-stack">
          <div className="weather-icon-circle" aria-hidden="true">
            <span className="weather-icon-emoji">
              {loading || error ? "🌤️" : currentMapped.icon}
            </span>
          </div>

          <button
            type="button"
            className="weather-toggle-btn"
            onClick={() => setExpanded((prev) => !prev)}
            disabled={loading || !!error}
          >
            {expanded ? "Show less" : "7-day outlook"}
          </button>

          {/* ✅ NEW: open full forecast */}
          <button
            type="button"
            className="weather-toggle-btn"
            onClick={openFullForecast}
            disabled={loading || !!error}
            title="Open full forecast in a new tab"
          >
            Full forecast
          </button>
        </div>
      </div>

      {!loading && !error && daysToShow.length > 0 && (
        <div className="weather-forecast-strip" aria-label="Forecast">
          {daysToShow.map((d, idx) => {
            const mapped = mapWeatherCode(d.code);
            return (
              <div key={d.date} className="weather-forecast-day">
                <div className="weather-forecast-dayname">
                  {idx === 0 ? "Today" : shortDayLabel(d.date)}
                </div>
                <div className="weather-forecast-icon" aria-hidden="true">
                  {mapped.icon}
                </div>
                <div className="weather-forecast-temps">
                  <span className="weather-forecast-max">
                    {d.max != null ? Math.round(d.max) : "--"}°
                  </span>
                  <span className="weather-forecast-min">
                    {d.min != null ? Math.round(d.min) : "--"}°
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && <p className="weather-note">Weather is being shy right now. Try again in a bit.</p>}
    </div>
  );
}
