// src/components/CheeseHeader.jsx
import { useNavigate } from "react-router-dom";
import { FiLogOut } from "react-icons/fi";
import { auth } from "../firebase";

export default function CheeseHeader({ user }) {
  console.log("CHEESE HEADER RENDERED, user =", user?.email);

  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await auth.signOut();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Error signing out:", err);
      alert("Could not sign out right now.");
    }
  }

  return (
    <header className="cd-header">
      <div className="cd-header-inner">
        {/* Left: logo + title */}
        <div className="cd-header-left">
          <div className="cd-logo-mark">
            <span className="cd-logo-cheese">🧀</span>
          </div>
          <div className="cd-logo-text">
            <div className="cd-logo-title">Nicole&apos;s CheeseDrawer</div>
            <div className="cd-logo-tagline">A cozy little kitchen helper</div>
          </div>
        </div>

        {/* Right: logout (only if logged in) */}
        <div className="cd-header-right">
          {user && (
            <button
              type="button"
              className="cd-logout-btn"
              onClick={handleLogout}
            >
              <FiLogOut className="cd-logout-icon" />
              <span>Log out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
