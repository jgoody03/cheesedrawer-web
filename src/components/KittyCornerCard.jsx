import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "northline_kitty_status_v1";

const KITTY_MOVES = [
  "Judge everybody from a slightly elevated surface.",
  "Demand food like this is a five-star operation.",
  "Disappear for no reason. Reappear dramatically.",
  "Knock something over to keep the household humble.",
  "Accept affection only on highly specific terms.",
  "Stare into the distance like you know secrets.",
  "Take over the best seat in the room immediately.",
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

export default function KittyCornerCard() {
  const [lastFedAt, setLastFedAt] = useState(null);
  const [lastTreatAt, setLastTreatAt] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      setLastFedAt(parsed.lastFedAt || null);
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
          lastFedAt,
          lastTreatAt,
        })
      );
    } catch {
      // ignore
    }
  }, [lastFedAt, lastTreatAt]);

  const todaysMove = useMemo(() => dailyPick(KITTY_MOVES), []);

  return (
    <div className="north-kitty-card">
      <div className="north-kitty-top">
        <img src="/taco.png" alt="Kitty" className="north-kitty-photo" />
        <div>
          <div className="north-kitty-title">Taco's status: elite</div>
          <div className="north-kitty-sub">{todaysMove}</div>
        </div>
      </div>

      <div className="north-kitty-status-list">
        <div className="north-kitty-status-item">
          <strong>Last fed:</strong> {formatStamp(lastFedAt)}
        </div>
        <div className="north-kitty-status-item">
          <strong>Last treat:</strong> {formatStamp(lastTreatAt)}
        </div>
      </div>

      <div className="north-kitty-actions">
        <button
          type="button"
          className="cd-btn primary"
          onClick={() => setLastFedAt(Date.now())}
        >
          Log Food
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