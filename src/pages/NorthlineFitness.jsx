import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { auth } from "../firebase";
import {
  getActiveWorkoutPlan,
  getRecentWorkoutSessions,
  saveWorkoutSession,
  seedNorthlineFitnessIfNeeded,
} from "../services/northlineFitnessService";

const DAY_LABELS = {
  sunday: "Sunday",
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
};

const DAY_ORDER = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

function getTodayKey() {
  const day = new Date().getDay();

  return [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ][day];
}

function formatDate(value) {
  if (!value) return "—";

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : typeof value === "number"
      ? new Date(value)
      : new Date(value);

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function makeInitialExerciseState(exercises = []) {
  return exercises.map((exercise) => ({
    exerciseId: exercise.id,
    name: exercise.name,
    targetSets: exercise.targetSets,
    targetReps: exercise.targetReps,
    restSeconds: exercise.restSeconds || 0,
    notes: exercise.notes || "",
    sets: Array.from({ length: Number(exercise.targetSets || 1) }, (_, index) => ({
      setNumber: index + 1,
      weight: "",
      reps: "",
      done: false,
    })),
  }));
}

function calculateCompletion(exerciseState) {
  const allSets = exerciseState.flatMap((exercise) => exercise.sets || []);
  if (!allSets.length) return 0;

  const doneSets = allSets.filter((set) => set.done).length;
  return Math.round((doneSets / allSets.length) * 100);
}

function NorthFitnessCard({ title, kicker, children, className = "" }) {
  return (
    <div className={`dashboard-card cd-card ${className}`}>
      <div className="cd-card-pad">
        {kicker ? <div className="north-kicker">{kicker}</div> : null}
        <h3 style={{ marginTop: 0 }}>{title}</h3>
        {children}
      </div>
    </div>
  );
}

export default function NorthlineFitness() {
  const navigate = useNavigate();
  const outletContext = useOutletContext() || {};
  const user = outletContext.user || auth.currentUser || null;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [plan, setPlan] = useState(null);
  const [selectedDayKey, setSelectedDayKey] = useState(getTodayKey());
  const [exerciseState, setExerciseState] = useState([]);
  const [sessionNotes, setSessionNotes] = useState("");
  const [recentSessions, setRecentSessions] = useState([]);
  const [error, setError] = useState("");

  const selectedDay = plan?.days?.[selectedDayKey] || null;
  const todayKey = getTodayKey();
  const todaysDay = plan?.days?.[todayKey] || null;

  const completionPercent = useMemo(
    () => calculateCompletion(exerciseState),
    [exerciseState]
  );

  const totalSets = useMemo(
    () => exerciseState.flatMap((exercise) => exercise.sets || []).length,
    [exerciseState]
  );

  const completedSets = useMemo(
    () =>
      exerciseState
        .flatMap((exercise) => exercise.sets || [])
        .filter((set) => set.done).length,
    [exerciseState]
  );

  const workoutsThisWeek = useMemo(() => {
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    return recentSessions.filter((session) => {
      const ts = session.completedAtMs || session.createdAtMs || 0;
      return ts >= sevenDaysAgo;
    }).length;
  }, [recentSessions]);

  useEffect(() => {
    let alive = true;

    async function loadFitness() {
      if (!user?.uid) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        await seedNorthlineFitnessIfNeeded(user.uid);

        const [activePlan, sessions] = await Promise.all([
          getActiveWorkoutPlan(user.uid),
          getRecentWorkoutSessions(user.uid, 8),
        ]);

        if (!alive) return;

        setPlan(activePlan);
        setRecentSessions(sessions);

        const currentDay = activePlan?.days?.[selectedDayKey] || activePlan?.days?.[todayKey];
        setExerciseState(makeInitialExerciseState(currentDay?.exercises || []));
      } catch (err) {
        console.error("Northline fitness load error:", err);
        if (alive) {
          setError("Could not load fitness plan. Check Firestore rules and try again.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadFitness();

    return () => {
      alive = false;
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!plan?.days?.[selectedDayKey]) return;
    setExerciseState(makeInitialExerciseState(plan.days[selectedDayKey].exercises || []));
    setSessionNotes("");
  }, [selectedDayKey, plan]);

  function updateSet(exerciseId, setNumber, patch) {
    setExerciseState((prev) =>
      prev.map((exercise) => {
        if (exercise.exerciseId !== exerciseId) return exercise;

        return {
          ...exercise,
          sets: exercise.sets.map((set) =>
            set.setNumber === setNumber ? { ...set, ...patch } : set
          ),
        };
      })
    );
  }

  function markExerciseComplete(exerciseId) {
    setExerciseState((prev) =>
      prev.map((exercise) => {
        if (exercise.exerciseId !== exerciseId) return exercise;

        return {
          ...exercise,
          sets: exercise.sets.map((set) => ({ ...set, done: true })),
        };
      })
    );
  }

  async function handleSaveWorkout() {
    if (!user?.uid || !plan || !selectedDay) return;

    try {
      setSaving(true);
      setError("");

      const nowMs = Date.now();

      const session = {
        planId: plan.planId || plan.id,
        planTitle: plan.title,
        dayKey: selectedDayKey,
        dayLabel: DAY_LABELS[selectedDayKey],
        dayTitle: selectedDay.title,
        dayFocus: selectedDay.focus,
        status: completionPercent === 100 ? "completed" : "partial",
        completionPercent,
        completedSets,
        totalSets,
        exercises: exerciseState,
        userNotes: sessionNotes.trim(),
        startedAtMs: nowMs,
        completedAtMs: nowMs,
      };

      await saveWorkoutSession(user.uid, session);

      const sessions = await getRecentWorkoutSessions(user.uid, 8);
      setRecentSessions(sessions);
      setSessionNotes("");

      alert(
        completionPercent === 100
          ? "Workout saved. Locked in."
          : "Partial workout saved. Still counts."
      );
    } catch (err) {
      console.error("Save workout error:", err);
      setError("Could not save workout. Check Firestore rules and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (!user?.uid) {
    return (
      <div
        className="dashboard-page family-dashboard theme-northline northline-dashboard"
        style={{ padding: 24 }}
      >
        <section className="cd-card north-hero-card">
          <div className="cd-card-pad">
            <div className="north-eyebrow">Northline Fitness</div>
            <h1 className="family-app-title" style={{ marginTop: 0 }}>
              Sign in required.
            </h1>
            <p className="family-app-subtitle">Log in to use the fitness guide.</p>
          </div>
        </section>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className="dashboard-page family-dashboard theme-northline northline-dashboard"
        style={{ padding: 24 }}
      >
        <section className="cd-card north-hero-card">
          <div className="cd-card-pad">
            <div className="north-eyebrow">Northline Fitness</div>
            <h1 className="family-app-title" style={{ marginTop: 0 }}>
              Loading the plan…
            </h1>
            <p className="family-app-subtitle">Getting today’s workout ready.</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div
      className="dashboard-page family-dashboard theme-northline northline-dashboard"
      style={{ padding: 24 }}
    >
      <section className="cd-card north-hero-card" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div className="north-eyebrow">Northline Fitness</div>
          <h1 className="family-app-title" style={{ marginTop: 0 }}>
            Stay on plan. Log the work.
          </h1>
          <p className="family-app-subtitle">
            {plan?.title || "Northline Hybrid Performance"} — strength, golf performance,
            conditioning, and recovery.
          </p>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <button type="button" className="cd-btn primary" onClick={() => navigate("/northline")}>
              Back to Northline
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <section className="cd-card" style={{ marginTop: 12 }}>
          <div className="cd-card-pad">
            <div style={{ color: "#ff8a8a", fontWeight: 800 }}>{error}</div>
          </div>
        </section>
      ) : null}

      <section className="dashboard-main-grid" style={{ marginTop: 12 }}>
        <NorthFitnessCard title="Today’s Track" kicker="Now">
          <div className="north-stat-strip">
            <div className="north-stat-tile">
              <div className="north-stat-label">Today</div>
              <div className="north-stat-value north-stat-value--small">
                {todaysDay?.title || "No plan loaded"}
              </div>
            </div>

            <div className="north-stat-tile">
              <div className="north-stat-label">This week</div>
              <div className="north-stat-value">{workoutsThisWeek}</div>
            </div>
          </div>
        </NorthFitnessCard>

        <NorthFitnessCard title="Choose Workout Day" kicker="Split">
          <div className="north-day-picker">
            {DAY_ORDER.map((dayKey) => (
              <button
                key={dayKey}
                type="button"
                className={
                  selectedDayKey === dayKey
                    ? "north-day-pill north-day-pill--active"
                    : "north-day-pill"
                }
                onClick={() => setSelectedDayKey(dayKey)}
              >
                {DAY_LABELS[dayKey]}
              </button>
            ))}
          </div>

          <div className="north-check-item" style={{ marginTop: 12 }}>
            <strong>{selectedDay?.title}</strong>
            <div style={{ marginTop: 4, opacity: 0.75 }}>{selectedDay?.focus}</div>
          </div>
        </NorthFitnessCard>

        <NorthFitnessCard title="Workout Progress" kicker="Session">
          <div className="north-progress-wrap">
            <div className="north-progress-top">
              <span>{completionPercent}% complete</span>
              <span>
                {completedSets}/{totalSets} sets
              </span>
            </div>
            <div className="north-progress-bar">
              <div
                className="north-progress-fill"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>

          <textarea
            className="north-session-notes"
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            placeholder="Session notes… what felt good, what to improve, anything worth remembering."
          />

          <button
            type="button"
            className="cd-btn primary"
            onClick={handleSaveWorkout}
            disabled={saving || !exerciseState.length}
            style={{ marginTop: 12 }}
          >
            {saving ? "Saving…" : "Save Workout"}
          </button>
        </NorthFitnessCard>

        <div className="north-workout-full">
          <NorthFitnessCard title={selectedDay?.title || "Workout"} kicker="Exercise checklist">
            <div className="north-exercise-list">
              {exerciseState.map((exercise) => (
                <div key={exercise.exerciseId} className="north-exercise-card">
                  <div className="north-exercise-header">
                    <div>
                      <div className="north-exercise-name">{exercise.name}</div>
                      <div className="north-exercise-target">
                        Target: {exercise.targetSets} sets × {exercise.targetReps}
                        {exercise.restSeconds ? ` • Rest ${exercise.restSeconds}s` : ""}
                      </div>
                      {exercise.notes ? (
                        <div className="north-exercise-note">{exercise.notes}</div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      className="cd-btn"
                      onClick={() => markExerciseComplete(exercise.exerciseId)}
                    >
                      Check all
                    </button>
                  </div>

                  <div className="north-set-grid">
                    {exercise.sets.map((set) => (
                      <div key={set.setNumber} className="north-set-row">
                        <div className="north-set-number">Set {set.setNumber}</div>

                        <input
                          type="number"
                          inputMode="decimal"
                          value={set.weight}
                          onChange={(e) =>
                            updateSet(exercise.exerciseId, set.setNumber, {
                              weight: e.target.value,
                            })
                          }
                          placeholder="Weight"
                        />

                        <input
                          type="number"
                          inputMode="numeric"
                          value={set.reps}
                          onChange={(e) =>
                            updateSet(exercise.exerciseId, set.setNumber, {
                              reps: e.target.value,
                            })
                          }
                          placeholder="Reps"
                        />

                        <label className="north-set-check">
                          <input
                            type="checkbox"
                            checked={set.done}
                            onChange={(e) =>
                              updateSet(exercise.exerciseId, set.setNumber, {
                                done: e.target.checked,
                              })
                            }
                          />
                          Done
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </NorthFitnessCard>
        </div>

        <NorthFitnessCard title="Weekly Split" kicker="Plan">
          <div style={{ display: "grid", gap: 8 }}>
            {DAY_ORDER.map((dayKey) => (
              <button
                key={dayKey}
                type="button"
                className="north-check-item north-plan-day-button"
                onClick={() => setSelectedDayKey(dayKey)}
              >
                <strong>{DAY_LABELS[dayKey]}:</strong> {plan?.days?.[dayKey]?.title}
              </button>
            ))}
          </div>
        </NorthFitnessCard>

        <NorthFitnessCard title="Recent Sessions" kicker="History">
          <div style={{ display: "grid", gap: 8 }}>
            {!recentSessions.length ? (
              <p className="north-muted-copy">No sessions saved yet. First one starts now.</p>
            ) : (
              recentSessions.map((session) => (
                <div key={session.id} className="north-workout-item">
                  <div>
                    <div className="north-workout-name">
                      {session.dayTitle} • {session.completionPercent || 0}%
                    </div>
                    <div className="north-workout-meta">
                      {formatDate(session.completedAtMs)} • {session.completedSets || 0}/
                      {session.totalSets || 0} sets
                    </div>
                    {session.userNotes ? (
                      <div className="north-workout-meta">{session.userNotes}</div>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </NorthFitnessCard>
      </section>
    </div>
  );
}