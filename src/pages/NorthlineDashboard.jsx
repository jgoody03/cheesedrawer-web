import { APP_CONFIG } from "../config/appConfig";
import DadJokeWidget from "../components/shared/DadJokeWidget";

export default function NorthlineDashboard() {
  const app = APP_CONFIG.northline;

  return (
    <div className={`dashboard-page family-dashboard ${app.themeClass}`}>
      <section className="cd-card family-hero-card cd-card--tint-sky" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div className="family-app-kicker">{app.appName}</div>
          <h1 className="family-app-title">{app.title}</h1>
          <p className="family-app-subtitle">{app.heroMessage}</p>
        </div>
      </section>

      <section className="dashboard-main-grid" style={{ marginTop: 12 }}>
        <div className="dashboard-card cd-card">
          <div className="cd-card-pad">
            <h3>Culinary School Prep</h3>
            <p>Gear, deadlines, school planning, and launch notes.</p>
          </div>
        </div>

        <div className="dashboard-card cd-card cd-card--tint-gold">
          <div className="cd-card-pad">
            <h3>Sports + Golf</h3>
            <p>Training, tee times, and game plan space.</p>
          </div>
        </div>

        <div className="dashboard-card cd-card cd-card--tint-coral">
          <div className="cd-card-pad">
            <h3>Garage</h3>
            <p>Car goals, notes, ideas, and reminders.</p>
          </div>
        </div>

        <div className="dashboard-card cd-card">
          <div className="cd-card-pad">
            <DadJokeWidget variant="northline" />
          </div>
        </div>
      </section>
    </div>
  );
}