import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "northline_workouts_v1";

function formatStamp(ts) {
  if (!ts) return "No workouts logged yet";
  const d = new Date(ts);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function WorkoutTrackerCard() {
  const [entries, setEntries] = useState([]);
  const [exercise, setExercise] = useState("");
  const [sets, setSets] = useState("");
  const [reps, setReps] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      setEntries(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // ignore
    }
  }, [entries]);

  function addEntry(e) {
    e.preventDefault();
    if (!exercise.trim()) return;

    const next = {
      id: Date.now(),
      exercise: exercise.trim(),
      sets: sets.trim() || "-",
      reps: reps.trim() || "-",
      createdAt: Date.now(),
    };

    setEntries((prev) => [next, ...prev].slice(0, 12));
    setExercise("");
    setSets("");
    setReps("");
  }

  function removeEntry(id) {
    setEntries((prev) => prev.filter((entry) => entry.id !== id));
  }

  const latestWorkout = useMemo(() => entries[0]?.createdAt || null, [entries]);

  return (
    <div className="north-workout-card">
      <div className="north-stat-strip">
        <div className="north-stat-tile">
          <div className="north-stat-label">Last session</div>
          <div className="north-stat-value north-stat-value--small">
            {formatStamp(latestWorkout)}
          </div>
        </div>

        <div className="north-stat-tile">
          <div className="north-stat-label">Logged lifts</div>
          <div className="north-stat-value">{entries.length}</div>
        </div>
      </div>

      <form onSubmit={addEntry} className="north-workout-form">
        <input
          value={exercise}
          onChange={(e) => setExercise(e.target.value)}
          placeholder="Exercise"
        />
        <input
          value={sets}
          onChange={(e) => setSets(e.target.value)}
          placeholder="Sets"
        />
        <input
          value={reps}
          onChange={(e) => setReps(e.target.value)}
          placeholder="Reps"
        />
        <button type="submit" className="cd-btn primary">
          Log
        </button>
      </form>

      <div className="north-workout-list">
        {entries.length === 0 && (
          <p className="north-muted-copy">
            No lifts logged yet. Start with one and build the streak.
          </p>
        )}

        {entries.map((entry) => (
          <div key={entry.id} className="north-workout-item">
            <div>
              <div className="north-workout-name">{entry.exercise}</div>
              <div className="north-workout-meta">
                {entry.sets} sets • {entry.reps} reps
              </div>
            </div>

            <button type="button" onClick={() => removeEntry(entry.id)}>
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}