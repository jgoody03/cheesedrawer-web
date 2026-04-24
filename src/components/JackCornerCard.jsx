import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "driftlizrd_jack_status";

const JACK_MOVES = [
  "Demand attention. Ignore responsibilities. Repeat.",
  "Convince everyone you have never been fed in your life.",
  "Get a bonus walk just for being ridiculously cute.",
  "Act deeply offended until treats appear.",
  "Request a luxury dinner topper immediately.",
  "Do one lap around the house like it’s a race circuit.",
  "Accept compliments like the tiny king you are.",
];

function dailyPick(list) {
  const d = new Date();
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return list[hash % list.length];
}

function formatStamp(ts) {
  if (!ts) return "Not logged yet";
  const d = new Date(ts);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function JackCornerCard() {
  const [lastWalkAt, setLastWalkAt] = useState(null);
  const [lastTreatAt, setLastTreatAt] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      setLastWalkAt(parsed.lastWalkAt || null);
      setLastTreatAt(parsed.lastTreatAt || null);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lastWalkAt,
          lastTreatAt,
        })
      );
    } catch {
      // ignore
    }
  }, [lastWalkAt, lastTreatAt]);

  const todaysMove = useMemo(() => dailyPick(JACK_MOVES), []);

  return (
    <div>
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 14 }}>
        <img src="/jack.png" alt="Jack" className="drift-jack-photo" />
        <div>
          <p style={{ margin: "0 0 6px 0", fontWeight: 800 }}>Today’s Jack Move</p>
          <p style={{ margin: 0 }}>{todaysMove}</p>
        </div>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        <div
          style={{
            background: "rgba(255,255,255,0.72)",
            padding: "10px 12px",
            borderRadius: 12,
          }}
        >
          <strong>Last walk:</strong> {formatStamp(lastWalkAt)}
        </div>

        <div
          style={{
            background: "rgba(255,255,255,0.72)",
            padding: "10px 12px",
            borderRadius: 12,
          }}
        >
          <strong>Last treat:</strong> {formatStamp(lastTreatAt)}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
        <button
          type="button"
          className="cd-btn primary"
          onClick={() => setLastWalkAt(Date.now())}
        >
          Log Walk
        </button>

        <button
          type="button"
          className="cd-btn"
          onClick={() => setLastTreatAt(Date.now())}
        >
          Log Treat
        </button>
      </div>
    </div>
  );
}