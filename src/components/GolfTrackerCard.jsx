import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "northline_golf_rounds_v1";

function formatStamp(ts) {
  if (!ts) return "No rounds logged yet";
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function GolfTrackerCard() {
  const [rounds, setRounds] = useState([]);
  const [course, setCourse] = useState("");
  const [score, setScore] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      setRounds(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rounds));
    } catch {
      // ignore
    }
  }, [rounds]);

  function addRound(e) {
    e.preventDefault();
    if (!course.trim()) return;

    const next = {
      id: Date.now(),
      course: course.trim(),
      score: score.trim() || "-",
      notes: notes.trim() || "",
      createdAt: Date.now(),
    };

    setRounds((prev) => [next, ...prev].slice(0, 12));
    setCourse("");
    setScore("");
    setNotes("");
  }

  function removeRound(id) {
    setRounds((prev) => prev.filter((round) => round.id !== id));
  }

  const latestRound = useMemo(() => rounds[0]?.createdAt || null, [rounds]);

  return (
    <div className="north-golf-card">
      <div className="north-stat-strip">
        <div className="north-stat-tile">
          <div className="north-stat-label">Last round</div>
          <div className="north-stat-value north-stat-value--small">
            {formatStamp(latestRound)}
          </div>
        </div>

        <div className="north-stat-tile">
          <div className="north-stat-label">Rounds logged</div>
          <div className="north-stat-value">{rounds.length}</div>
        </div>
      </div>

      <form onSubmit={addRound} className="north-golf-form">
        <input
          value={course}
          onChange={(e) => setCourse(e.target.value)}
          placeholder="Course played"
        />
        <input
          value={score}
          onChange={(e) => setScore(e.target.value)}
          placeholder="Score"
        />
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes, vibes, what was working..."
        />
        <button type="submit" className="cd-btn primary">
          Log
        </button>
      </form>

      <div className="north-workout-list">
        {rounds.length === 0 && (
          <p className="north-muted-copy">
            No rounds logged yet. Start tracking where you played and how it went.
          </p>
        )}

        {rounds.map((round) => (
          <div key={round.id} className="north-workout-item">
            <div>
              <div className="north-workout-name">
                {round.course} {round.score !== "-" ? `• ${round.score}` : ""}
              </div>
              <div className="north-workout-meta">
                {formatStamp(round.createdAt)}
                {round.notes ? ` • ${round.notes}` : ""}
              </div>
            </div>

            <button type="button" onClick={() => removeRound(round.id)}>
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}