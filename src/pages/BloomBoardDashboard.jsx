import { APP_CONFIG } from "../config/appConfig";
import DadJokeWidget from "../components/shared/DadJokeWidget";

export default function BloomBoardDashboard() {
  const app = APP_CONFIG.bloomboard;

  return (
    <div className={`dashboard-page family-dashboard ${app.themeClass}`}>
      <section className="cd-card family-hero-card cd-card--tint-purple" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div className="family-app-kicker">{app.appName}</div>
          <h1 className="family-app-title">{app.title}</h1>
          <p className="family-app-subtitle">{app.heroMessage}</p>
        </div>
      </section>

      <section className="dashboard-main-grid" style={{ marginTop: 12 }}>
        <div className="dashboard-card cd-card cd-card--tint-gold">
          <div className="cd-card-pad">
            <h3>College Prep</h3>
            <p>Palm Beach State planning, deadlines, and next steps.</p>
          </div>
        </div>

        <div className="dashboard-card cd-card cd-card--tint-coral">
          <div className="cd-card-pad">
            <h3>Teacher Journey</h3>
            <p>Long-term goals, milestones, and reminders.</p>
          </div>
        </div>

        <div className="dashboard-card cd-card cd-card--tint-sky">
          <div className="cd-card-pad">
            <h3>Pet Care</h3>
            <p>Dog and cat reminders, supplies, and care notes.</p>
          </div>
        </div>

        <div className="dashboard-card cd-card">
          <div className="cd-card-pad">
            <DadJokeWidget variant="bloomboard" />
          </div>
        </div>
      </section>
    </div>
  );
}