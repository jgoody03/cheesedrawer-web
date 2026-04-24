import { auth } from "../firebase";
import { useNavigate, useOutletContext } from "react-router-dom";
import ScheduleMini from "../components/ScheduleMini";
import JackCornerCard from "../components/JackCornerCard";
import MiniWeatherCard from "../components/MiniWeatherCard";
import DadJokeWidget from "../components/shared/DadJokeWidget";
import PBSCChecklistCard from "../components/PBSCChecklistCard";
import TeacherJourneyCard from "../components/TeacherJourneyCard";
import TapePlayerCard from "../components/TapePlayerCard";

function DriftCard({ title, kicker, children }) {
  return (
    <div className="dashboard-card cd-card">
      <div className="cd-card-pad">
        {kicker ? (
          <div
            style={{
              fontSize: "0.74rem",
              fontWeight: 900,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              opacity: 0.68,
              marginBottom: 6,
            }}
          >
            {kicker}
          </div>
        ) : null}
        <h3 style={{ marginTop: 0 }}>{title}</h3>
        {children}
      </div>
    </div>
  );
}

export default function BloomBoardDashboard() {
  const outletContext = useOutletContext() || {};
  const user = outletContext.user || auth.currentUser || null;
  const navigate = useNavigate();

  return (
    <div
      className="dashboard-page family-dashboard theme-bloomboard driftlizrd-dashboard"
      style={{ padding: 24 }}
    >
      <section className="cd-card family-hero-card drift-hero-card" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div
            style={{
              fontSize: "0.78rem",
              fontWeight: 900,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#ff4faf",
              marginBottom: 6,
            }}
          >
            DriftLizrd
          </div>
          <h1 className="family-app-title" style={{ marginTop: 0 }}>
            Stay weird. Stay moving.
          </h1>
          <p className="family-app-subtitle" style={{ maxWidth: 620 }}>
            Your weird little universe for school prep, Jack updates, life stuff, and keeping the
            chaos pointed in a useful direction.
          </p>
        </div>
      </section>

      <section className="cd-card drift-weather-mini" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div
            style={{
              fontSize: "0.74rem",
              fontWeight: 900,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              opacity: 0.68,
              marginBottom: 10,
            }}
          >
            Forecast
          </div>
          <MiniWeatherCard />
        </div>
      </section>

      <section className="dashboard-main-grid" style={{ marginTop: 12 }}>
                <DriftCard title="Ask Anything" kicker="AI">
          <p style={{ marginTop: 0 }}>
            General questions, school prep, Jack ideas, life stuff, random thoughts, or whatever’s
            on your mind.
          </p>

          <button
            type="button"
            className="cd-btn primary"
onClick={() => navigate("/ai?app=bloomboard")}          >
            Open Chat
          </button>
        </DriftCard>

        <DriftCard title="Little Schedule" kicker="Stay on track (ish)">
          <ScheduleMini />
        </DriftCard>

        <DriftCard title="Jack’s Corner 🐾" kicker="VIP">
          <JackCornerCard />
        </DriftCard>

<DriftCard title="Palm Beach State 🎓" kicker="Up Next">
  <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
    <img
      src="/pbsc-logo.png"
      alt="PBSC"
      style={{ width: 56, height: 56, objectFit: "contain" }}
    />
    <p style={{ margin: 0 }}>
      August prep, move planning, first-week survival, and all the important stuff in one place.
    </p>
  </div>

  <PBSCChecklistCard />
</DriftCard>

<DriftCard title="Teacher Journey" kicker="Big Picture">
  <TeacherJourneyCard />
</DriftCard>
        <DriftCard title="Dad Chat 😎" kicker="Daily Drop">
          <DadJokeWidget variant="bloomboard" />
        </DriftCard>

<DriftCard title="Soundtrack" kicker="Tape Deck">
  <TapePlayerCard
    title="Drift Tape"
    subtitle="press play and vibe out"
    audioSrc="/audio/driftlizrd-song.mp3"
    theme="bloomboard"
    label="Side A • DriftLizrd"
    sticker="chaos mode"
  />
</DriftCard>
        <DriftCard title="Your Space" kicker="Mood Board">
          <p style={{ marginTop: 0 }}>
            Bright colors, good playlists, weird energy, and forward motion.
          </p>
        </DriftCard>
      </section>

      <div style={{ padding: 16, opacity: 0.55, color: "#fff" }}>
        Signed in as: {user?.email}
      </div>
    </div>
  );
}