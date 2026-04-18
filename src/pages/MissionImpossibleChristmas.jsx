// src/pages/MissionImpossibleChristmas.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiX, FiCheckCircle, FiHelpCircle } from "react-icons/fi";

/* ===== Mission Controls ===== */
const SEEN_KEY = "cd_xmas_mission_seen_2025";
const ACCEPTED_KEY = "cd_xmas_mission_accepted_2025";

const SELF_DESTRUCT_SECONDS = 60;     // briefing countdown
const FUNDS_RELEASE_SECONDS = 90;     // dramatic deposit countdown
const MISSION_AMOUNT = 150;           // 💵 amount she must spend

function pad2(n) {
  return String(n).padStart(2, "0");
}

export default function MissionImpossibleChristmas() {
  const navigate = useNavigate();

  const [phase, setPhase] = useState("briefing"); // briefing | accepted
  const [selfDestruct, setSelfDestruct] = useState(SELF_DESTRUCT_SECONDS);
  const [countdown, setCountdown] = useState(FUNDS_RELEASE_SECONDS);

  const beepRef = useRef(0);
  const [beepLine, setBeepLine] = useState("");

  const acceptedAlready = useMemo(() => {
    try {
      return localStorage.getItem(ACCEPTED_KEY) === "1";
    } catch {
      return false;
    }
  }, []);

  /* mark as seen */
  useEffect(() => {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {}
  }, []);

  /* self destruct timer */
  useEffect(() => {
    const t = setInterval(() => {
      setSelfDestruct((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  /* fun secure-channel “beep” */
  useEffect(() => {
    const t = setInterval(() => {
      beepRef.current += 1;
      const dots = ".".repeat(beepRef.current % 4);
      setBeepLine(`SECURE CHANNEL ACTIVE${dots}`);
    }, 650);
    return () => clearInterval(t);
  }, []);

  /* funds release countdown */
  useEffect(() => {
    if (phase !== "accepted") return;

    setCountdown(FUNDS_RELEASE_SECONDS);
    const t = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);

    return () => clearInterval(t);
  }, [phase]);

  function acceptMission() {
    try {
      localStorage.setItem(ACCEPTED_KEY, "1");
    } catch {}
    setPhase("accepted");
  }

  function closeToDashboard() {
    navigate("/", { replace: true });
  }

  function askAgent() {
    const prompt =
      "Agent Goodballet — I have $150 from my Christmas Self-Spend Mission. Help me decide how to spend it on myself (clothes, jewelry, shoes, fun stuff). Be honest and specific.";
    navigate(`/ai?prefill=${encodeURIComponent(prompt)}`);
  }

  const dangerPulse = selfDestruct <= 10;

  return (
    <div className="xmas-mission">
      <div className="xmas-card">
        <header className={`xmas-top ${dangerPulse ? "danger" : ""}`}>
          <div>
            <div className="xmas-eyebrow">🎄 TOP SECRET • CHRISTMAS DIVISION</div>
            <h1>
              MISSION: HOLLY JOLLY PROTOCOL{" "}
              <span className="xmas-tag">CONFIDENTIAL</span>
            </h1>
            <div className="xmas-sub">
              <span className="xmas-beep">{beepLine}</span>
              <span>•</span>
              Self-destruct in{" "}
              <strong className={dangerPulse ? "danger-text" : ""}>
                {pad2(selfDestruct)}
              </strong>{" "}
              seconds
            </div>
          </div>

          <button className="xmas-close" onClick={closeToDashboard}>
            <FiX />
          </button>
        </header>

        <main className="xmas-body">
          {phase === "briefing" && (
            <>
              <p className="xmas-lede">Good morning, Agent Nicole.</p>

              <p>Your mission, should you choose to accept it:</p>

              <div className="xmas-mission-box">
                <div className="xmas-line">
                  <span className="dot" />
                  <span>
                    <strong>${MISSION_AMOUNT}</strong> will be deposited into
                    your account.
                  </span>
                </div>

                <div className="xmas-line">
                  <span className="dot" />
                  <span>
                    You must spend <strong>every dollar</strong> on{" "}
                    <strong>YOURSELF</strong>.
                  </span>
                </div>

                <div className="xmas-line">
                  <span className="dot" />
                  <span>
                    No practical items. No gifts for others. No exceptions.
                  </span>
                </div>

                <div className="xmas-line">
                  <span className="dot" />
                  <span>
                    If guidance is required, consult{" "}
                    <strong>Agent Goodballet</strong>.
                  </span>
                </div>
              </div>

              <div className="xmas-note">
                🎁 <strong>Mission Rule:</strong> This money is for Nicole only.
              </div>

              {acceptedAlready && (
                <div className="xmas-already">
                  Status: Mission already accepted ✅
                </div>
              )}

              <div className="xmas-actions">
                <button className="btn secondary" onClick={askAgent}>
                  <FiHelpCircle /> Ask Agent Goodballet
                </button>

                <button
                  className="btn primary"
                  onClick={acceptMission}
                  disabled={acceptedAlready}
                >
                  <FiCheckCircle /> Accept Mission
                </button>
              </div>
            </>
          )}

          {phase === "accepted" && (
            <>
              <div className="xmas-accepted">
                <h2>✅ Mission Accepted</h2>
                <p>Initiating funds release sequence…</p>

                <div className="countdown">
                  <div className="num">{pad2(countdown)}</div>
                  <div className="label">seconds</div>
                </div>

                {countdown === 0 && (
                  <div className="release">
                    🎄 <strong>${MISSION_AMOUNT}</strong> authorized. Proceed to
                    self-spoil.
                  </div>
                )}
              </div>

              <div className="xmas-actions">
                <button className="btn secondary" onClick={askAgent}>
                  <FiHelpCircle /> Ask Agent Goodballet
                </button>
                <button className="btn primary" onClick={closeToDashboard}>
                  Return to Dashboard
                </button>
              </div>
            </>
          )}
        </main>
      </div>

      {/* ===== Styles (inline for speed — move later if desired) ===== */}
      <style>{`
        .xmas-mission {
          min-height: calc(100vh - 60px);
          display:flex;
          align-items:center;
          justify-content:center;
          background: linear-gradient(180deg, #fff4c2, #fffdf6);
          padding:16px;
        }
        .xmas-card {
          width:min(860px, 100%);
          background:#fff;
          border-radius:20px;
          box-shadow:0 20px 50px rgba(0,0,0,0.15);
          overflow:hidden;
        }
        .xmas-top {
          background: linear-gradient(90deg, #0f0f0f, #2a2a2a);
          color:#fff;
          padding:18px;
          display:flex;
          justify-content:space-between;
          gap:16px;
        }
        .xmas-top.danger {
          animation:pulse 1s infinite;
        }
        @keyframes pulse {
          0%,100%{filter:none;}
          50%{filter:brightness(1.15);}
        }
        .xmas-eyebrow {
          font-size:12px;
          letter-spacing:0.14em;
          font-weight:800;
          opacity:.85;
        }
        h1 {
          margin:6px 0;
          font-size:22px;
        }
        .xmas-tag {
          font-size:11px;
          background:#1b8f3a;
          padding:4px 8px;
          border-radius:999px;
          margin-left:8px;
        }
        .xmas-sub {
          font-size:13px;
          opacity:.85;
          display:flex;
          gap:8px;
          flex-wrap:wrap;
        }
        .xmas-close {
          background:rgba(255,255,255,.15);
          border:none;
          color:#fff;
          width:40px;
          height:40px;
          border-radius:12px;
          cursor:pointer;
        }
        .xmas-body {
          padding:20px;
        }
        .xmas-lede {
          font-size:18px;
          font-weight:800;
        }
        .xmas-mission-box {
          margin:16px 0;
          padding:14px;
          background:#f7f7f7;
          border-radius:14px;
          border:1px dashed #ccc;
        }
        .xmas-line {
          display:flex;
          gap:10px;
          padding:6px 0;
        }
        .dot {
          width:10px;
          height:10px;
          background:#d10000;
          border-radius:50%;
          margin-top:6px;
        }
        .xmas-note {
          font-size:14px;
          margin-bottom:12px;
        }
        .xmas-actions {
          display:flex;
          gap:10px;
          flex-wrap:wrap;
          justify-content:flex-end;
        }
        .btn {
          padding:10px 14px;
          border-radius:14px;
          font-weight:800;
          border:none;
          cursor:pointer;
          display:flex;
          align-items:center;
          gap:8px;
        }
        .btn.primary {
          background:#1b8f3a;
          color:#fff;
        }
        .btn.secondary {
          background:#eee;
        }
        .xmas-accepted {
          text-align:center;
        }
        .countdown {
          margin:16px auto;
          display:inline-flex;
          gap:10px;
          padding:12px 16px;
          background:#f0f0f0;
          border-radius:16px;
        }
        .num {
          font-size:42px;
          font-weight:900;
        }
        .release {
          margin-top:12px;
          font-weight:800;
        }
      `}</style>
    </div>
  );
}
