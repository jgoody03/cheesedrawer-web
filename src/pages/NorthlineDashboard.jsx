import { auth } from "../firebase";
import { useNavigate, useOutletContext } from "react-router-dom";
import GolfTrackerCard from "../components/GolfTrackerCard";
import KittyCornerCard from "../components/KittyCornerCard";
import DadJokeWidget from "../components/shared/DadJokeWidget";
import MiniWeatherCard from "../components/MiniWeatherCard";
import TapePlayerCard from "../components/TapePlayerCard";

function NorthCard({ title, kicker, children }) {
  return (
    <div className="dashboard-card cd-card">
      <div className="cd-card-pad">
        {kicker && <div className="north-kicker">{kicker}</div>}
        <h3 style={{ marginTop: 0 }}>{title}</h3>
        {children}
      </div>
    </div>
  );
}

export default function NorthlineDashboard() {
  const outletContext = useOutletContext() || {};
  const user = outletContext.user || auth.currentUser || null;
  const navigate = useNavigate();

  return (
    <div className="dashboard-page family-dashboard theme-northline northline-dashboard" style={{ padding: 24 }}>
      <section className="cd-card north-hero-card" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div className="north-eyebrow">Northline</div>
          <h1 className="family-app-title" style={{ marginTop: 0 }}>
            Lock in. Stay moving.
          </h1>
          <p className="family-app-subtitle">
            Golf, culinary school, music, motion, and whatever’s next.
          </p>
        </div>
      </section>

      <section className="cd-card north-weather-card" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div className="north-eyebrow" style={{ marginBottom: 10 }}>Forecast</div>
          <MiniWeatherCard />
        </div>
      </section>

      <section className="dashboard-main-grid" style={{ marginTop: 12 }}>
                      <NorthCard title="Ask Anything" kicker="AI">
          <p style={{ marginTop: 0 }}>
            General questions, plans, golf thoughts, school stuff, or whatever’s on your mind.
          </p>

          <button
            type="button"
            className="cd-btn primary"
            onClick={() => navigate("/ai?app=northline")}
          >
            Open Chat
          </button>
        </NorthCard>


        <NorthCard title="Fitness Plan 💪" kicker="Today">
          <p style={{ marginTop: 0 }}>
            Follow the split, log the work, and track cardio in one place.
          </p>

          <div className="north-check-item" style={{ marginBottom: 12 }}>
            <strong>Today’s track:</strong> Hybrid performance split for strength, golf, and conditioning.
          </div>

          <button
            type="button"
            className="cd-btn primary"
            onClick={() => navigate("/northline/fitness")}
          >
            Open Fitness
          </button>
        </NorthCard>

        <NorthCard title="Golf Tracker ⛳" kicker="Rounds">
          <GolfTrackerCard />
        </NorthCard>

        <NorthCard title="Culinary Track 🍳" kicker="Fall Launch">
          <div style={{ display: "grid", gap: 8 }}>
            <div className="north-check-item">• School start in the fall</div>
            <div className="north-check-item">• Gear and kitchen prep</div>
            <div className="north-check-item">• Schedule, deadlines, and launch notes</div>
            <div className="north-check-item">• Keep the next move obvious</div>
          </div>
        </NorthCard>

        <NorthCard title="Taco's Corner 🐈" kicker="House Legend">
          <KittyCornerCard />
        </NorthCard>

        <NorthCard title="Music Fuel 🎧" kicker="Vibe">
          <p style={{ marginTop: 0 }}>
            Lock in. Find the tracks that make everything hit harder.
          </p>
          <div className="north-music-tags">
            <span className="north-music-tag">late night</span>
            <span className="north-music-tag">locked in</span>
            <span className="north-music-tag">drip</span>
            <span className="north-music-tag">no skips</span>
          </div>
        </NorthCard>
<NorthCard title="Tape Deck" kicker="Sound">
  <TapePlayerCard
    title="Northline Tape"
    subtitle="lock in and hit play"
    audioSrc="/audio/northline-song.mp3"
    theme="northline"
    label="Side B • Northline"
    sticker="locked in"
  />
</NorthCard>
        <NorthCard title="Dad Chat 😎" kicker="Daily Drop">
          <DadJokeWidget variant="northline" />
        </NorthCard>

      </section>

      <div style={{ padding: 16, opacity: 0.5 }}>
        Signed in as: {user?.email}
      </div>
    </div>
  );
}