// src/pages/Dashboard.jsx
import { useEffect, useState, useMemo } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
  collection,
  doc,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  getDoc,
  setDoc,
  serverTimestamp,
  Timestamp,
  limit,
} from "firebase/firestore";
import { db, auth, functions } from "../firebase";
import { httpsCallable } from "firebase/functions";

import MagicAssistant from "../components/MagicAssistant";
import WeatherWidget from "../components/WeatherWidget";
import GetDirectionsCard from "../components/GetDirectionsCard";
import HouseholdChat from "../components/HouseholdChat";
import { createHouseholdForUser, joinHouseholdByCode } from "../utils/household";

// Icons
import {
  FiSun,
  FiCalendar,
  FiCheckSquare,
  FiBookmark,
  FiShoppingCart,
  FiBell,
  FiX,
  FiPlus,
  FiSend,
  FiMusic,
} from "react-icons/fi";

const ADMIN_EMAIL = "jgoody03@gmail.com";

const FORTUNES = [
  "Today’s energy: mildly unstoppable.",
  "You’re one good playlist away from productivity.",
  "Drink water. Yes, you.",
  "If it takes < 2 minutes, do it now. If not… respect.",
  "Plot twist: you actually handle this fine.",
  "Your future self says: thank you.",
  "Tiny progress counts. Even the weird little kind.",
  "Chaos is allowed, just not in the pantry.",
  "Today’s goal: fewer tabs, more peace.",
];

const MOODS = [
  { mood: "Calm + capable", mantra: "Small steps count. You’re already moving." },
  { mood: "Cozy + focused", mantra: "One thing at a time. Soft pace, steady progress." },
  { mood: "Light + playful", mantra: "Let it be easy where it can be." },
  { mood: "Grounded + clear", mantra: "You don’t need perfect — you need consistent." },
  { mood: "Motivated (but gentle)", mantra: "Do the next right thing. Then breathe." },
  { mood: "Fresh start energy", mantra: "New page. Same strong you." },
];

function dailyPick(list) {
  const d = new Date();
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return list[hash % list.length];
}

function clamp01(n) {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function percent(n) {
  return Math.round(clamp01(n) * 100);
}

/**
 * Admin-only: send a custom push notification
 */
function SendCustomMessageCard() {
  const [title, setTitle] = useState("CheeseDrawer");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSend(e) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) {
      alert("Write a little message first.");
      return;
    }

    try {
      setSending(true);
      const sendPush = httpsCallable(functions, "sendCheeseDrawerPush");

      await sendPush({
        title: title || "CheeseDrawer",
        messageText: trimmed,
        body: trimmed,
        url: "/",
        payload: {
          title: title || "CheeseDrawer",
          body: trimmed,
          messageText: trimmed,
          data: { url: "/" },
        },
      });

      setBody("");
      alert("Message sent ✅");
    } catch (err) {
      console.error("Error sending custom message:", err);
      alert("Unable to send message right now.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="admin-message-form" onSubmit={handleSend}>
      <div className="admin-message-row">
        <label>
          Title
          <input
            type="text"
            value={title}
            placeholder="CheeseDrawer"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
      </div>
      <div className="admin-message-row">
        <label>
          Message
          <textarea
            rows={3}
            value={body}
            placeholder="Write a little note to pop up on her phone…"
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
      </div>
      <button type="submit" disabled={sending}>
        {sending ? (
          "Sending…"
        ) : (
          <>
            <FiSend className="admin-send-icon" />
            <span>Send message</span>
          </>
        )}
      </button>
    </form>
  );
}

/**
 * Affirmation strip.
 */
function AffirmationStrip({ icon, message }) {
  return (
    <div className="affirmation-strip">
      <span className="affirmation-icon">{icon}</span>
      <span className="affirmation-text">{message}</span>
    </div>
  );
}

function ProgressRing({ label, value01 }) {
  const pct = percent(value01);
  const size = 54;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = c * clamp01(value01);
  const gap = c - dash;

  return (
    <div className="cd-progress-ring">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-label={`${label} ${pct}%`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(0,0,0,0.10)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${gap}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="cd-progress-ring-meta">
        <div className="cd-progress-ring-pct">{pct}%</div>
        <div className="cd-progress-ring-label">{label}</div>
      </div>
    </div>
  );
}

/** Consistent inner padding for cards */
function CardPad({ children }) {
  return <div className="cd-card-pad">{children}</div>;
}

/**
 * Household Chat Card wrapper
 * (Prevents "card inside a card" even if HouseholdChat itself uses cd-card.)
 */
function HouseholdChatCard({
  user,
  householdId,
  loadingHousehold,
  joinHouseholdId,
  setJoinHouseholdId,
  joinCode,
  setJoinCode,
  joining,
  handleJoinHousehold,
}) {
  return (
    <div className="dashboard-card cd-card cd-card--tint-sky">
      <CardPad>
        <div className="card-header">
          <div className="card-header-main">
            <span className="card-icon card-icon-sky" aria-hidden="true">
              💬
            </span>
            <div>
              <h3>Household Chat</h3>
              <span className="card-subtitle">Quick messages between you two.</span>
            </div>
          </div>
        </div>

        {loadingHousehold && <p>Loading chat…</p>}

        {!loadingHousehold && householdId && (
          <div style={{ marginTop: 8 }}>
            <HouseholdChat
              user={user}
              householdId={householdId}
              loadingHousehold={loadingHousehold}
              embedded
            />
          </div>
        )}

        {!loadingHousehold && !householdId && (
          <>
            <p className="task-empty" style={{ marginTop: 8 }}>
              Not connected to a household yet. Join John’s household with the ID + code.
            </p>

            <form
              onSubmit={handleJoinHousehold}
              style={{ display: "grid", gap: 8, marginTop: 10 }}
            >
              <input
                type="text"
                value={joinHouseholdId}
                placeholder="Household ID"
                onChange={(e) => setJoinHouseholdId(e.target.value)}
              />
              <input
                type="text"
                value={joinCode}
                placeholder="Invite Code (CHEESE-XXXX)"
                onChange={(e) => setJoinCode(e.target.value)}
              />
              <button type="submit" className="cd-btn-primary" disabled={joining}>
                {joining ? "Joining…" : "Join household"}
              </button>
            </form>
          </>
        )}
      </CardPad>
    </div>
  );
}

export default function Dashboard() {
  const outletContext = useOutletContext() || {};
  const outletUser = outletContext.user;
  const user = outletUser || auth.currentUser || null;
  const isAdmin = user?.email === ADMIN_EMAIL;

  const navigate = useNavigate();

  // Household chat
  const [householdId, setHouseholdId] = useState("");
  const [loadingHousehold, setLoadingHousehold] = useState(true);

  const [joinHouseholdId, setJoinHouseholdId] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);

  // Tasks
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [savingTask, setSavingTask] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(true);

  // My Places
  const [places, setPlaces] = useState([]);
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [newPlaceLabel, setNewPlaceLabel] = useState("");
  const [newPlaceUrl, setNewPlaceUrl] = useState("");
  const [savingPlace, setSavingPlace] = useState(false);

  // Events / Schedule
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventDate, setNewEventDate] = useState("");
  const [newEventTime, setNewEventTime] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);

  // Groceries summary
  const [groceriesCount, setGroceriesCount] = useState(null);
  const [groceriesUpdatedAt, setGroceriesUpdatedAt] = useState(null);

  // Hero / profile
  const [profileName, setProfileName] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");

  // Easter egg
  const [heroTapCount, setHeroTapCount] = useState(0);
  const [showEasterEgg, setShowEasterEgg] = useState(false);

  // ---------- PROFILE LOADING ----------
  useEffect(() => {
    if (!user) return;

    async function loadProfileName() {
      try {
        const ref = doc(db, "users", user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          setProfileName(data.displayName || data.householdName || user.email || "");
          setProfilePhotoUrl(data.photoUrl || "");
        } else {
          setProfileName(user.email || "");
          setProfilePhotoUrl("");
        }
      } catch (err) {
        console.error(err);
        setProfileName(user.email || "");
        setProfilePhotoUrl("");
      }
    }

    loadProfileName();
  }, [user]);

  // ---------- HOUSEHOLD INIT / LOAD ----------
  useEffect(() => {
    if (!user) return;

    let alive = true;

    async function loadOrInitHousehold() {
      try {
        setLoadingHousehold(true);

        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);
        const data = snap.exists() ? snap.data() : {};

        // Already linked
        if (data?.householdId) {
          if (!alive) return;
          setHouseholdId(data.householdId);
          setLoadingHousehold(false);
          return;
        }

        // Admin auto-create household
        if (user?.email === ADMIN_EMAIL) {
          const created = await createHouseholdForUser({
            user,
            name: data?.displayName ? `${data.displayName}'s Household` : "Household",
          });

          await setDoc(
            userRef,
            { householdId: created.householdId, inviteCode: created.inviteCode },
            { merge: true }
          );

          if (!alive) return;
          setHouseholdId(created.householdId);
          setLoadingHousehold(false);
          return;
        }

        // Not admin -> show join form
        if (!alive) return;
        setHouseholdId("");
        setLoadingHousehold(false);
      } catch (err) {
        console.error("Household init error:", err);
        if (!alive) return;
        setLoadingHousehold(false);
      }
    }

    loadOrInitHousehold();
    return () => {
      alive = false;
    };
  }, [user]);

  async function handleJoinHousehold(e) {
    e.preventDefault();
    if (!user) return;

    const hid = joinHouseholdId.trim();
    const code = joinCode.trim().toUpperCase();
    if (!hid || !code) return;

    try {
      setJoining(true);

      await joinHouseholdByCode({ user, householdId: hid, inviteCode: code });

      // Persist on user doc
      await setDoc(doc(db, "users", user.uid), { householdId: hid }, { merge: true });

      setHouseholdId(hid);
      setJoinHouseholdId("");
      setJoinCode("");
      alert("Connected to household ✅");
    } catch (err) {
      console.error(err);
      alert(err?.message || "Unable to join household.");
    } finally {
      setJoining(false);
    }
  }

  // ---------- TASKS ----------
  useEffect(() => {
    if (!user) return;
    const tasksRef = collection(db, "users", user.uid, "tasks");
    const q = query(tasksRef, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTasks(items);
        setLoadingTasks(false);
      },
      (err) => {
        console.error(err);
        setLoadingTasks(false);
      }
    );

    return () => unsub();
  }, [user]);

  // ---------- PLACES ----------
  useEffect(() => {
    if (!user) return;
    const placesRef = collection(db, "users", user.uid, "places");
    const q = query(placesRef, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPlaces(items);
        setLoadingPlaces(false);
      },
      (err) => {
        console.error(err);
        setLoadingPlaces(false);
      }
    );

    return () => unsub();
  }, [user]);

  // ---------- EVENTS ----------
  useEffect(() => {
    if (!user) return;

    const eventsRef = collection(db, "users", user.uid, "events");
    const q = query(eventsRef, orderBy("eventAt", "asc"), limit(20));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setEvents(items);
        setLoadingEvents(false);
      },
      (err) => {
        console.error(err);
        setLoadingEvents(false);
      }
    );

    return () => unsub();
  }, [user]);

  // ---------- GROCERIES SUMMARY ----------
  useEffect(() => {
    if (!user) {
      setGroceriesCount(null);
      setGroceriesUpdatedAt(null);
      return;
    }

    const ref = doc(db, "users", user.uid, "lists", "groceries");

    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setGroceriesCount(0);
          setGroceriesUpdatedAt(null);
          return;
        }
        const data = snap.data() || {};
        const items = data.items || [];
        setGroceriesCount(items.length);
        setGroceriesUpdatedAt(data.updatedAt?.toDate ? data.updatedAt.toDate() : null);
      },
      (err) => {
        console.error("Error loading groceries summary:", err);
        setGroceriesCount(null);
        setGroceriesUpdatedAt(null);
      }
    );

    return () => unsub();
  }, [user]);

  // ---------- HANDLERS ----------
  async function handleAddTask(e) {
    e.preventDefault();
    if (!user || !newTask.trim()) return;

    setSavingTask(true);
    try {
      const tasksRef = collection(db, "users", user.uid, "tasks");
      await addDoc(tasksRef, {
        text: newTask.trim(),
        done: false,
        createdAt: serverTimestamp(),
      });
      setNewTask("");
    } catch (err) {
      console.error(err);
    } finally {
      setSavingTask(false);
    }
  }

  async function toggleTaskDone(taskId, done) {
    if (!user) return;
    try {
      const ref = doc(db, "users", user.uid, "tasks", taskId);
      await updateDoc(ref, { done: !done });
    } catch (err) {
      console.error(err);
    }
  }

  async function deleteTask(taskId) {
    if (!user) return;
    try {
      const ref = doc(db, "users", user.uid, "tasks", taskId);
      await deleteDoc(ref);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddPlace(e) {
    e.preventDefault();
    if (!user || !newPlaceLabel.trim() || !newPlaceUrl.trim()) return;

    setSavingPlace(true);
    try {
      const placesRef = collection(db, "users", user.uid, "places");
      await addDoc(placesRef, {
        label: newPlaceLabel.trim(),
        url: newPlaceUrl.trim(),
        createdAt: serverTimestamp(),
      });
      setNewPlaceLabel("");
      setNewPlaceUrl("");
    } catch (err) {
      console.error(err);
    } finally {
      setSavingPlace(false);
    }
  }

  async function deletePlace(id) {
    if (!user) return;
    try {
      const ref = doc(db, "users", user.uid, "places", id);
      await deleteDoc(ref);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddEvent(e) {
    e.preventDefault();
    if (!user || !newEventTitle.trim() || !newEventDate) return;

    setSavingEvent(true);
    try {
      const eventsRef = collection(db, "users", user.uid, "events");
      const dateString = newEventDate + (newEventTime ? `T${newEventTime}` : "T00:00");
      const eventDateObj = new Date(dateString);

      await addDoc(eventsRef, {
        title: newEventTitle.trim(),
        eventAt: Timestamp.fromDate(eventDateObj),
        hasTime: !!newEventTime,
        createdAt: serverTimestamp(),
      });

      setNewEventTitle("");
      setNewEventDate("");
      setNewEventTime("");
    } catch (err) {
      console.error("Error adding event:", err);
    } finally {
      setSavingEvent(false);
    }
  }

  async function deleteEvent(id) {
    if (!user) return;
    try {
      const ref = doc(db, "users", user.uid, "events", id);
      await deleteDoc(ref);
    } catch (err) {
      console.error("Error deleting event:", err);
    }
  }

  function formatEventDate(event) {
    const ts = event.eventAt;
    const d = ts?.toDate ? ts.toDate() : new Date(ts);

    const datePart = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    if (!event.hasTime) return datePart;

    const timePart = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    return `${datePart} • ${timePart}`;
  }

  function handleHeroNameTap() {
    setHeroTapCount((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        setShowEasterEgg(true);
        setTimeout(() => setShowEasterEgg(false), 4000);
        return 0;
      }
      return next;
    });
  }

  const openTasksCount = useMemo(() => tasks.filter((t) => !t.done).length, [tasks]);
  const doneTasksCount = useMemo(() => tasks.filter((t) => !!t.done).length, [tasks]);
  const totalTasksCount = useMemo(() => tasks.length, [tasks]);

  const tonightLine = useMemo(() => {
    const pieces = [];

    if (events.length > 0)
      pieces.push(`${events.length} thing${events.length > 1 ? "s" : ""} on your radar soon`);
    if (openTasksCount > 0)
      pieces.push(`${openTasksCount} tiny task${openTasksCount > 1 ? "s" : ""} still waiting`);

    if (groceriesCount !== null) {
      if (groceriesCount === 0) pieces.push("Groceries are wide open to plan");
      else pieces.push(`${groceriesCount} item${groceriesCount > 1 ? "s" : ""} in Groceries`);
    }

    if (!pieces.length) return "Soft, flexible evening — you can keep it light and cozy.";
    return pieces.join(" · ");
  }, [events, openTasksCount, groceriesCount]);

  const todaysMood = useMemo(() => dailyPick(MOODS), []);
  const todaysFortune = useMemo(() => dailyPick(FORTUNES), []);

  const tasksProgress01 = useMemo(
    () => (totalTasksCount <= 0 ? 0 : doneTasksCount / totalTasksCount),
    [doneTasksCount, totalTasksCount]
  );

  const plansProgress01 = useMemo(() => {
    const n = events.length;
    if (n <= 0) return 0;
    if (n === 1) return 0.35;
    if (n === 2) return 0.55;
    if (n === 3) return 0.7;
    if (n === 4) return 0.82;
    return 0.92;
  }, [events.length]);

  const groceriesProgress01 = useMemo(() => {
    const n = groceriesCount ?? 0;
    if (n <= 0) return 0;
    if (n <= 2) return 0.35;
    if (n <= 4) return 0.55;
    if (n <= 8) return 0.75;
    return 0.88;
  }, [groceriesCount]);

  const today = new Date();
  const dayName = today.toLocaleDateString(undefined, { weekday: "long" });
  const dateDisplay = today.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="dashboard-inner">
      <div className="dashboard-page">
        {/* Music player card (keeps your /christmas-song route, but no holiday styling/copy) */}
        <section
          className="cd-card cd-card--tint-sky"
          style={{
            marginBottom: 12,
            border: "1px solid rgba(0,0,0,0.08)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0.22,
              background:
                "radial-gradient(circle at 18% 22%, rgba(68,187,164,.55), transparent 52%), radial-gradient(circle at 82% 14%, rgba(179,138,245,.55), transparent 52%), radial-gradient(circle at 55% 92%, rgba(242,175,0,.35), transparent 60%)",
              pointerEvents: "none",
            }}
          />
          <CardPad>
            <div style={{ position: "relative" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: "rgba(255,255,255,.75)",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                      border: "1px solid rgba(0,0,0,0.06)",
                    }}
                    aria-hidden="true"
                  >
                    <FiMusic />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: ".14em", opacity: 0.75 }}>
                      MUSIC
                    </div>
                    <h3 style={{ margin: "2px 0 0", fontSize: 18 }}>This Is Our Song</h3>
                    <div style={{ fontSize: 13, opacity: 0.85 }}>Tap to play anytime.</div>
                  </div>
                </div>

                <button type="button" className="cd-btn-primary" onClick={() => navigate("/christmas-song")}>
                  Play
                </button>
              </div>
            </div>
          </CardPad>
        </section>

        {/* Hero */}
        <section className="dashboard-hero cd-card">
          <CardPad>
            <div className="hero-left hero-animated">
              {profilePhotoUrl && (
                <div className="hero-avatar-wrap">
                  <img
                    src={profilePhotoUrl}
                    alt={profileName || user?.email || "Profile"}
                    className="hero-avatar"
                  />
                </div>
              )}
              <div className="hero-greeting">
                <div className="hero-tagline">Here&apos;s your life today</div>
                <h2 className="hero-title">
                  Welcome back,&nbsp;
                  <span className="hero-name hero-name-animated" onClick={handleHeroNameTap}>
                    {profileName || user?.email || "friend"}
                  </span>
                </h2>
                <p className="hero-date">
                  {dayName}, {dateDisplay}
                </p>
              </div>
            </div>

            {showEasterEgg && <div className="hero-easter-egg">🧀 Little secret unlocked. You&apos;re doing great.</div>}
          </CardPad>
        </section>

        {/* Today’s Corner */}
        <section className="cd-card cd-card--tint-gold" style={{ marginBottom: 12, marginTop: 12 }}>
          <CardPad>
            <div className="card-header" style={{ marginBottom: 8 }}>
              <div className="card-header-main">
                <span className="card-icon card-icon-gold" aria-hidden="true">
                  🗓️
                </span>
                <div>
                  <h3>Today’s Corner</h3>
                  <span className="card-subtitle">Mood, message, and a quick progress peek.</span>
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              <AffirmationStrip icon={"💛"} message={`Today’s mood: ${todaysMood.mood} — ${todaysMood.mantra}`} />
              <AffirmationStrip icon={"🥠"} message={todaysFortune} />
              <AffirmationStrip icon={"✨"} message={tonightLine} />

              <div
                className="cd-progress-block"
                style={{
                  marginTop: 6,
                  paddingTop: 10,
                  borderTop: "1px solid rgba(0,0,0,0.08)",
                }}
              >
                <div style={{ fontWeight: 900, marginBottom: 8 }}>Progress</div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: 10,
                    alignItems: "start",
                  }}
                >
                  <div style={{ color: "rgba(0,0,0,0.75)" }}>
                    <ProgressRing label="Tasks" value01={tasksProgress01} />
                  </div>
                  <div style={{ color: "rgba(0,0,0,0.75)" }}>
                    <ProgressRing label="Plans" value01={plansProgress01} />
                  </div>
                  <div style={{ color: "rgba(0,0,0,0.75)" }}>
                    <ProgressRing label="Groceries" value01={groceriesProgress01} />
                  </div>
                </div>

                <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                  <div className="cd-progress-row">
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 800 }}>
                      <span>Tasks</span>
                      <span>
                        {doneTasksCount}/{totalTasksCount}
                      </span>
                    </div>
                    <div style={{ height: 10, background: "rgba(0,0,0,0.10)", borderRadius: 999, overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${percent(tasksProgress01)}%`,
                          background: "rgba(0,0,0,0.35)",
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>

                  <div className="cd-progress-row">
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 800 }}>
                      <span>Plans</span>
                      <span>{events.length}</span>
                    </div>
                    <div style={{ height: 10, background: "rgba(0,0,0,0.10)", borderRadius: 999, overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${percent(plansProgress01)}%`,
                          background: "rgba(0,0,0,0.35)",
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>

                  <div className="cd-progress-row">
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 800 }}>
                      <span>Groceries</span>
                      <span>{groceriesCount ?? 0}</span>
                    </div>
                    <div style={{ height: 10, background: "rgba(0,0,0,0.10)", borderRadius: 999, overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${percent(groceriesProgress01)}%`,
                          background: "rgba(0,0,0,0.35)",
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
                  <button type="button" className="cd-btn-primary" onClick={() => navigate("/groceries")}>
                    Open Groceries
                  </button>
                  <button type="button" className="cd-btn-secondary" onClick={() => navigate("/lists")}>
                    Lists
                  </button>
                </div>
              </div>
            </div>
          </CardPad>
        </section>

        {/* Main Grid */}
        <section className="dashboard-main-grid" style={{ marginTop: 12 }}>
          {/* Weather */}
          <div className="dashboard-card weather-card dashboard-card-animated cd-card cd-card--tint-sky">
            <CardPad>
              <div className="card-header">
                <div className="card-header-main">
                  <span className="card-icon card-icon-sky" aria-hidden="true">
                    <FiSun />
                  </span>
                  <div>
                    <h3>Today&apos;s Forecast</h3>
                    <span className="card-subtitle">Just enough weather so you can plan your day.</span>
                  </div>
                </div>
              </div>

              <div className="weather-card-body">
                <WeatherWidget />
              </div>
            </CardPad>
          </div>

          <GetDirectionsCard />

          <HouseholdChatCard
            user={user}
            householdId={householdId}
            loadingHousehold={loadingHousehold}
            joinHouseholdId={joinHouseholdId}
            setJoinHouseholdId={setJoinHouseholdId}
            joinCode={joinCode}
            setJoinCode={setJoinCode}
            joining={joining}
            handleJoinHousehold={handleJoinHousehold}
          />

          {/* Little Schedule / Events */}
          <div className="dashboard-card events-card dashboard-card-animated cd-card cd-card--tint-purple">
            <CardPad>
              <div className="card-header">
                <div className="card-header-main">
                  <span className="card-icon card-icon-purple" aria-hidden="true">
                    <FiCalendar />
                  </span>
                  <div>
                    <h3>Little Schedule</h3>
                    <span className="card-subtitle">Pin a few dates so CheeseDrawer can keep them close.</span>
                  </div>
                </div>
              </div>

              <form className="events-input-form" onSubmit={handleAddEvent}>
                <div className="events-title-row">
                  <input
                    type="text"
                    className="events-title-input"
                    placeholder="What&apos;s happening? (Dinner, Dentist, Workout…)"
                    value={newEventTitle}
                    onChange={(e) => setNewEventTitle(e.target.value)}
                  />
                </div>
                <div className="events-meta-row">
                  <label className="events-field">
                    <span className="events-label">Date</span>
                    <input type="date" value={newEventDate} onChange={(e) => setNewEventDate(e.target.value)} />
                  </label>
                  <label className="events-field">
                    <span className="events-label">Time</span>
                    <input type="time" value={newEventTime} onChange={(e) => setNewEventTime(e.target.value)} />
                  </label>
                  <button type="submit" className="events-add-btn" disabled={savingEvent}>
                    {savingEvent ? (
                      "Saving…"
                    ) : (
                      <>
                        <FiPlus className="events-add-icon" />
                        <span>Add</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="events-list">
                {loadingEvents && <p>Loading your schedule…</p>}
                {!loadingEvents && events.length === 0 && (
                  <p className="task-empty">No dates pinned yet. Add one or two and they&apos;ll sit here waiting for you.</p>
                )}

                {!loadingEvents &&
                  events.map((event) => (
                    <div key={event.id} className="event-item">
                      <div className="event-accent" />
                      <div className="event-main">
                        <div className="event-title">{event.title}</div>
                        <div className="event-when">{formatEventDate(event)}</div>
                      </div>
                      <button type="button" className="event-delete-btn" onClick={() => deleteEvent(event.id)} title="Remove">
                        <FiX />
                      </button>
                    </div>
                  ))}
              </div>
            </CardPad>
          </div>

          {/* Tasks */}
          <div className="dashboard-card tasks-card dashboard-card-animated cd-card cd-card--tint-gold">
            <CardPad>
              <div className="card-header">
                <div className="card-header-main">
                  <span className="card-icon card-icon-gold" aria-hidden="true">
                    <FiCheckSquare />
                  </span>
                  <div>
                    <h3>Things to Do</h3>
                    <span className="card-subtitle">A soft place to land your to-dos.</span>
                  </div>
                </div>
              </div>

              <form className="task-input-row" onSubmit={handleAddTask}>
                <input
                  type="text"
                  placeholder="Add a little task for today…"
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                />
                <button type="submit" disabled={savingTask}>
                  {savingTask ? "…" : <FiPlus />}
                </button>
              </form>

              <div className="task-list">
                {loadingTasks && <p>Loading your list…</p>}
                {!loadingTasks && tasks.length === 0 && (
                  <p className="task-empty">Nothing on your list yet. Add a few gentle nudges for yourself.</p>
                )}

                {tasks.map((task) => (
                  <div key={task.id} className="task-item">
                    <label className="task-label">
                      <input type="checkbox" checked={!!task.done} onChange={() => toggleTaskDone(task.id, task.done)} />
                      <span className={"task-text" + (task.done ? " task-text-done" : "")}>{task.text}</span>
                    </label>
                    <button type="button" className="task-delete-btn" onClick={() => deleteTask(task.id)} title="Remove">
                      <FiX />
                    </button>
                  </div>
                ))}
              </div>
            </CardPad>
          </div>

          {/* My Places */}
          <div className="dashboard-card favorites-card dashboard-card-animated-delayed cd-card cd-card--tint-coral">
            <CardPad>
              <div className="card-header">
                <div className="card-header-main">
                  <span className="card-icon card-icon-coral" aria-hidden="true">
                    <FiBookmark />
                  </span>
                  <div>
                    <h3>My Places</h3>
                    <span className="card-subtitle">Little portals to the sites you love.</span>
                  </div>
                </div>
              </div>

              <form className="places-input-row" onSubmit={handleAddPlace}>
                <input
                  type="text"
                  placeholder="Name (Pinterest, Devotionals, etc.)"
                  value={newPlaceLabel}
                  onChange={(e) => setNewPlaceLabel(e.target.value)}
                />
                <input
                  type="url"
                  placeholder="Link (https://...)"
                  value={newPlaceUrl}
                  onChange={(e) => setNewPlaceUrl(e.target.value)}
                />
                <button type="submit" disabled={savingPlace}>
                  {savingPlace ? (
                    "Saving…"
                  ) : (
                    <>
                      <FiPlus />
                      <span>Add</span>
                    </>
                  )}
                </button>
              </form>

              <div className="favorites-row">
                {loadingPlaces && <p>Loading your places…</p>}
                {!loadingPlaces && places.length === 0 && (
                  <p className="task-empty">Add a few go-to places you visit all the time.</p>
                )}

                {places.map((place) => (
                  <div key={place.id} className="favorite-pill-wrapper">
                    <a href={place.url} target="_blank" rel="noreferrer" className="favorite-pill">
                      {place.label}
                    </a>
                    <button type="button" className="favorite-delete-btn" onClick={() => deletePlace(place.id)} title="Remove">
                      <FiX />
                    </button>
                  </div>
                ))}
              </div>

              <div className="favorites-note">We can always make this smarter later with icons and categories.</div>
            </CardPad>
          </div>

          {/* Groceries snapshot */}
          {groceriesCount !== null && (
            <div className="dashboard-card groceries-card dashboard-card-animated cd-card">
              <CardPad>
                <div className="card-header">
                  <div className="card-header-main">
                    <span className="card-icon card-icon-gold" aria-hidden="true">
                      <FiShoppingCart />
                    </span>
                    <div>
                      <h3>Groceries snapshot</h3>
                      <span className="card-subtitle">A quick peek at your list.</span>
                    </div>
                  </div>
                </div>

                <div className="groceries-summary-body">
                  <div className="groceries-count">
                    {groceriesCount}
                    <span className="groceries-count-label">
                      &nbsp;item{groceriesCount === 1 ? "" : "s"} in Groceries
                    </span>
                  </div>

                  {groceriesUpdatedAt && (
                    <div className="groceries-meta">
                      Updated{" "}
                      {groceriesUpdatedAt.toLocaleDateString(undefined, { month: "short", day: "numeric" })} at{" "}
                      {groceriesUpdatedAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                    </div>
                  )}

                  {!groceriesUpdatedAt && groceriesCount === 0 && (
                    <div className="groceries-meta">No groceries yet. Tap below to start a list.</div>
                  )}

                  <div className="groceries-actions" style={{ marginTop: 12 }}>
                    <button type="button" className="cd-btn-primary" onClick={() => navigate("/groceries")}>
                      Open Groceries
                    </button>
                  </div>
                </div>
              </CardPad>
            </div>
          )}

          {isAdmin && (
            <section className="dashboard-card admin-card cd-card">
              <CardPad>
                <div className="card-header">
                  <div className="card-header-main">
                    <span className="card-icon card-icon-admin" aria-hidden="true">
                      <FiBell />
                    </span>
                    <div>
                      <h3>Send a little note</h3>
                      <p className="admin-card-subtitle">
                        Quiet control panel to send Nicole a tiny push notification from CheeseDrawer.
                      </p>
                    </div>
                  </div>
                </div>
                <SendCustomMessageCard />
              </CardPad>
            </section>
          )}
        </section>

        {/* Floating assistant */}
        <MagicAssistant
          user={user}
          context={{
            openTasksCount,
            eventsCount: events.length,
            groceriesCount,
          }}
        />
      </div>
    </div>
  );
}