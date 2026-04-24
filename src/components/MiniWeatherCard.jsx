import { useEffect, useState } from "react";

const FALLBACK_LOCATION = {
  city: "Sugar Hill",
  latitude: 34.1068,
  longitude: -83.9977,
};

function mapWeatherCode(code) {
  if (code === 0) return { label: "Clear", icon: "☀" };
  if ([1, 2, 3].includes(code)) return { label: "Partly cloudy", icon: "⛅" };
  if ([45, 48].includes(code)) return { label: "Fog", icon: "🌫" };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: "Drizzle", icon: "🌦" };
  if ([61, 63, 65, 66, 67].includes(code)) return { label: "Rain", icon: "🌧" };
  if ([71, 73, 75, 77].includes(code)) return { label: "Snow", icon: "❄" };
  if ([80, 81, 82].includes(code)) return { label: "Showers", icon: "🌦" };
  if ([95, 96, 99].includes(code)) return { label: "Storms", icon: "⛈" };
  return { label: "Current conditions", icon: "☀" };
}

async function fetchWeather(latitude, longitude, cityLabel = "Local") {
  const weatherRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&forecast_days=1&timezone=auto`
  );

  if (!weatherRes.ok) {
    throw new Error(`Weather request failed: ${weatherRes.status}`);
  }

  const weatherData = await weatherRes.json();
  const mapped = mapWeatherCode(weatherData?.current?.weather_code);

  return {
    loading: false,
    city: cityLabel,
    temp:
      typeof weatherData?.current?.temperature_2m === "number"
        ? Math.round(weatherData.current.temperature_2m)
        : "--",
    condition: mapped.label,
    icon: mapped.icon,
    high:
      typeof weatherData?.daily?.temperature_2m_max?.[0] === "number"
        ? Math.round(weatherData.daily.temperature_2m_max[0])
        : "--",
    low:
      typeof weatherData?.daily?.temperature_2m_min?.[0] === "number"
        ? Math.round(weatherData.daily.temperature_2m_min[0])
        : "--",
  };
}

async function reverseGeocode(latitude, longitude) {
  try {
    const geoRes = await fetch(
      `https://geocode.maps.co/reverse?lat=${latitude}&lon=${longitude}`
    );

    if (!geoRes.ok) {
      throw new Error(`Reverse geocode failed: ${geoRes.status}`);
    }

    const geoData = await geoRes.json();

    return (
      geoData?.address?.city ||
      geoData?.address?.town ||
      geoData?.address?.village ||
      geoData?.address?.county ||
      "Local"
    );
  } catch (err) {
    console.error("MiniWeatherCard reverse geocode error:", err);
    return "Local";
  }
}

export default function MiniWeatherCard() {
  const [state, setState] = useState({
    loading: true,
    city: "Loading",
    temp: "--",
    condition: "Loading...",
    icon: "☀",
    high: "--",
    low: "--",
  });

  useEffect(() => {
    let cancelled = false;

    async function loadFallbackWeather() {
      try {
        const fallback = await fetchWeather(
          FALLBACK_LOCATION.latitude,
          FALLBACK_LOCATION.longitude,
          FALLBACK_LOCATION.city
        );

        if (!cancelled) {
          setState(fallback);
        }
      } catch (err) {
        console.error("MiniWeatherCard fallback weather error:", err);
        if (!cancelled) {
          setState({
            loading: false,
            city: FALLBACK_LOCATION.city,
            temp: "--",
            condition: "Weather unavailable",
            icon: "☀",
            high: "--",
            low: "--",
          });
        }
      }
    }

    async function loadWeather() {
      try {
        if (!navigator.geolocation) {
          await loadFallbackWeather();
          return;
        }

        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const { latitude, longitude } = pos.coords;
              const city = await reverseGeocode(latitude, longitude);
              const weather = await fetchWeather(latitude, longitude, city);

              if (!cancelled) {
                setState(weather);
              }
            } catch (err) {
              console.error("MiniWeatherCard live weather error:", err);
              await loadFallbackWeather();
            }
          },
          async (err) => {
            console.error("MiniWeatherCard geolocation error:", err);
            await loadFallbackWeather();
          },
          {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 300000,
          }
        );
      } catch (err) {
        console.error("MiniWeatherCard general load error:", err);
        await loadFallbackWeather();
      }
    }

    loadWeather();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mini-weather-card">
      <div className="mini-weather-top">
        <div className="mini-weather-icon">{state.icon}</div>
        <div>
          <div className="mini-weather-city">{state.city}</div>
          <div className="mini-weather-condition">
            {state.loading ? "Loading..." : state.condition}
          </div>
        </div>
      </div>

      <div className="mini-weather-temp">
        {state.temp !== "--" ? `${state.temp}°` : "--"}
      </div>

      <div className="mini-weather-range">
        H: {state.high !== "--" ? `${state.high}°` : "--"} • L:{" "}
        {state.low !== "--" ? `${state.low}°` : "--"}
      </div>
    </div>
  );
}