// src/pages/Groceries.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  collection,
  addDoc,
  doc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
  limit,
} from "firebase/firestore";
import { auth, db } from "../firebase";

import {
  FiShoppingCart,
  FiMic,
  FiMicOff,
  FiPlus,
  FiCheckCircle,
  FiTrash2,
  FiEye,
  FiEyeOff,
  FiX,
} from "react-icons/fi";

/** ---------- Helpers ---------- */

const CATEGORIES = [
  "Produce",
  "Meat & Seafood",
  "Dairy",
  "Pantry",
  "Frozen",
  "Household",
  "Misc",
];

function normalizeText(s) {
  return (s || "").trim().replace(/\s+/g, " ");
}

function splitIntoItems(raw) {
  let t = normalizeText(raw).toLowerCase();

  t = t.replace(/^add\s+/, "");
  t = t.replace(/^please\s+add\s+/, "");

  t = t.replace(/\s+and\s+/g, ",");
  t = t.replace(/;/g, ",");
  t = t.replace(/\|/g, ",");

  const parts = t
    .split(",")
    .map((p) => normalizeText(p))
    .filter(Boolean);

  if (parts.length === 0 && t) return [t];
  return parts;
}

function guessCategory(name) {
  const n = (name || "").toLowerCase();

  if (
    /(banana|apple|avocado|lettuce|spinach|onion|tomato|potato|berry|grape|carrot|celery|pepper|cucumber|broccoli|lime|lemon|orange)/.test(
      n
    )
  )
    return "Produce";

  if (/(chicken|beef|steak|pork|bacon|sausage|turkey|salmon|shrimp|fish)/.test(n))
    return "Meat & Seafood";

  if (/(milk|cheese|yogurt|butter|cream|creamer|eggs|sour cream)/.test(n))
    return "Dairy";

  if (/(ice cream|frozen|pizza|waffles|fries|nuggets)/.test(n)) return "Frozen";

  if (
    /(paper towel|paper towels|toilet paper|trash bag|trash bags|detergent|soap|shampoo|toothpaste|cleaner|wipes|napkins)/.test(
      n
    )
  )
    return "Household";

  if (
    /(bread|rice|pasta|sauce|coffee|tea|cereal|flour|sugar|oil|beans|chips|crackers|spices|ketchup|mustard|mayo)/.test(
      n
    )
  )
    return "Pantry";

  return "Misc";
}

function toTitleCase(s) {
  const t = normalizeText(s);
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** ---------- Voice (Web Speech API) ---------- */
function getSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  if (!SR) return null;

  const rec = new SR();
  rec.continuous = false;
  rec.interimResults = false;
  rec.lang = "en-US";
  return rec;
}

export default function Groceries() {
  const navigate = useNavigate();

  const outletContext = useOutletContext() || {};
  const outletUser = outletContext.user;
  const user = outletUser || auth.currentUser || null;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [items, setItems] = useState([]);
  const [input, setInput] = useState("");
  const [hideChecked, setHideChecked] = useState(false);

  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const [lastTrip, setLastTrip] = useState(null);

  // Subscribe to groceries items
  useEffect(() => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }

    const itemsRef = collection(db, "users", user.uid, "groceries", "main", "items");
    const qref = query(itemsRef, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(
      qref,
      (snap) => {
        const data = snap.docs.map((d) => {
          const v = d.data() || {};
          return {
            id: d.id,
            name: v.name || "",
            qty: v.qty || "",
            category: v.category || guessCategory(v.name || ""),
            checked: !!v.checked,
            createdAt: v.createdAt?.toDate?.() || null,
            updatedAt: v.updatedAt?.toDate?.() || null,
          };
        });
        setItems(data);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Error loading groceries.");
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  // Subscribe to last trip summary (only 1 doc)
  useEffect(() => {
    if (!user) {
      setLastTrip(null);
      return;
    }

    const historyRef = collection(db, "users", user.uid, "groceries", "main", "history");
    const qh = query(
      historyRef,
      orderBy("completedAt", "desc"),
      orderBy("createdAt", "desc"),
      limit(1)
    );

    const unsub = onSnapshot(
      qh,
      (snap) => {
        const first = snap.docs[0];
        if (!first) {
          setLastTrip(null);
          return;
        }
        const v = first.data() || {};
        setLastTrip({
          id: first.id,
          completedAt: v.completedAt?.toDate?.() || v.createdAt?.toDate?.() || null,
          counts: v.counts || null,
          bought: Array.isArray(v.bought) ? v.bought : null,
          missed: Array.isArray(v.missed) ? v.missed : null,
        });
      },
      (err) => {
        console.error("Error loading last trip:", err);
      }
    );

    return () => unsub();
  }, [user]);

  // Setup speech recognition once
  useEffect(() => {
    const rec = getSpeechRecognition();
    recognitionRef.current = rec;

    if (!rec) return;

    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = (e) => {
      console.error("Speech error:", e);
      setListening(false);
      setError("Voice input failed. Try again or use typing.");
    };
    rec.onresult = (event) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        handleAddFromText(transcript, { source: "voice" });
      }
    };
  }, []);

  const counts = useMemo(() => {
    const total = items.length;
    const checked = items.filter((i) => i.checked).length;
    const remaining = total - checked;
    return { total, checked, remaining };
  }, [items]);

  const grouped = useMemo(() => {
    const visible = hideChecked ? items.filter((i) => !i.checked) : items;
    const map = new Map();
    for (const c of CATEGORIES) map.set(c, []);
    for (const it of visible) {
      const c = CATEGORIES.includes(it.category) ? it.category : "Misc";
      map.get(c).push(it);
    }

    for (const c of CATEGORIES) {
      const arr = map.get(c) || [];
      arr.sort((a, b) => Number(a.checked) - Number(b.checked));
      map.set(c, arr);
    }

    return CATEGORIES.map((c) => ({ category: c, items: map.get(c) || [] })).filter(
      (g) => g.items.length > 0
    );
  }, [items, hideChecked]);

  async function handleAddFromText(raw, meta = {}) {
    setError("");
    if (!user) return;

    const parts = splitIntoItems(raw);
    const cleaned = parts.map(normalizeText).filter(Boolean).slice(0, 25);
    if (cleaned.length === 0) return;

    try {
      const itemsRef = collection(db, "users", user.uid, "groceries", "main", "items");

      await Promise.all(
        cleaned.map((name) =>
          addDoc(itemsRef, {
            name: toTitleCase(name),
            category: guessCategory(name),
            checked: false,
            source: meta.source || "manual",
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        )
      );

      setInput("");
    } catch (err) {
      console.error(err);
      setError("Error adding grocery item(s).");
    }
  }

  async function toggleChecked(itemId, nextChecked) {
    setError("");
    if (!user) return;

    try {
      const ref = doc(db, "users", user.uid, "groceries", "main", "items", itemId);
      const batch = writeBatch(db);
      batch.update(ref, { checked: nextChecked, updatedAt: serverTimestamp() });
      await batch.commit();
    } catch (err) {
      console.error(err);
      setError("Error updating item.");
    }
  }

  async function removeItem(itemId) {
    setError("");
    if (!user) return;
    try {
      const ref = doc(db, "users", user.uid, "groceries", "main", "items", itemId);
      await deleteDoc(ref);
    } catch (err) {
      console.error(err);
      setError("Error removing item.");
    }
  }

  async function clearAllItems() {
    setError("");
    if (!user) return;

    const confirmed = window.confirm("Clear ALL grocery items? (This does not archive.)");
    if (!confirmed) return;

    try {
      const batch = writeBatch(db);
      for (const it of items) {
        const ref = doc(db, "users", user.uid, "groceries", "main", "items", it.id);
        batch.delete(ref);
      }
      await batch.commit();
    } catch (err) {
      console.error(err);
      setError("Error clearing groceries.");
    }
  }

async function completeTrip() {
  setError("");
  if (!user) return;
  if (items.length === 0) return;

  const confirmed = window.confirm(
    "Complete this grocery trip? This will save a summary and remove checked items. Unchecked items will stay for next time."
  );
  if (!confirmed) return;

  try {
    const historyRef = collection(db, "users", user.uid, "groceries", "main", "history");

    const bought = items.filter((i) => i.checked).map((i) => ({
      name: i.name,
      category: i.category,
    }));

    const missed = items.filter((i) => !i.checked).map((i) => ({
      name: i.name,
      category: i.category,
    }));

    await addDoc(historyRef, {
      createdAt: serverTimestamp(),
      completedAt: serverTimestamp(),
      counts: { total: items.length, bought: bought.length, missed: missed.length },
      bought,
      missed,
      items: items.map((i) => ({ name: i.name, category: i.category, checked: i.checked })),
    });

    const batch = writeBatch(db);

    // ✅ Delete only bought (checked) items
    for (const it of items) {
      const ref = doc(db, "users", user.uid, "groceries", "main", "items", it.id);
      if (it.checked) {
        batch.delete(ref);
      } else {
        // ✅ Keep missed items but reset them to unchecked (they already are)
        batch.update(ref, { checked: false, updatedAt: serverTimestamp() });
      }
    }

    await batch.commit();
  } catch (err) {
    console.error(err);
    setError("Error completing trip.");
  }
}

  // ✅ NEW: delete only the latest trip summary card
  async function clearLastTrip() {
    setError("");
    if (!user || !lastTrip?.id) return;

    const confirmed = window.confirm("Remove this trip summary?");
    if (!confirmed) return;

    try {
      const tripRef = doc(db, "users", user.uid, "groceries", "main", "history", lastTrip.id);
      await deleteDoc(tripRef);
      // UI will update automatically via onSnapshot (next newest trip becomes lastTrip)
    } catch (err) {
      console.error(err);
      setError("Could not remove that trip summary.");
    }
  }

  function startListening() {
    setError("");

    const rec = recognitionRef.current;
    if (!rec) {
      setError("Voice input isn’t supported here. Try Chrome on mobile, or type.");
      return;
    }

    try {
      rec.start();
    } catch (e) {
      console.error(e);
      setError("Couldn’t start voice input. Try again.");
    }
  }

  function stopListening() {
    const rec = recognitionRef.current;
    if (!rec) return;
    try {
      rec.stop();
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="groceries-page">
      <header className="cd-page-header">
        <div className="cd-page-title-row">
          <div className="cd-page-title-block">
            <span className="card-icon card-icon-green" aria-hidden="true">
              <FiShoppingCart />
            </span>
            <div>
              <h2 className="cd-page-title">Groceries</h2>
              <p className="cd-page-subtitle">
                Add fast, check off in-store, then hit <strong>Complete Trip</strong>.
              </p>
            </div>
          </div>

          <div className="groceries-header-actions">
            <button
              type="button"
              className="cd-btn-secondary"
              onClick={() => setHideChecked((v) => !v)}
              title={hideChecked ? "Show checked items" : "Hide checked items"}
              disabled={!user}
            >
              {hideChecked ? <FiEye /> : <FiEyeOff />}
              <span style={{ marginLeft: 8 }}>
                {hideChecked ? "Show checked" : "Hide checked"}
              </span>
            </button>

            <button
              type="button"
              className="cd-btn-danger"
              onClick={clearAllItems}
              title="Clear all grocery items"
              disabled={!user || items.length === 0}
            >
              <FiTrash2 />
              <span style={{ marginLeft: 8 }}>Clear</span>
            </button>

            <button
              type="button"
              className="cd-btn-primary"
              onClick={completeTrip}
              disabled={!user || items.length === 0}
              title="Save summary and clear the list"
            >
              <FiCheckCircle />
              <span style={{ marginLeft: 8 }}>Complete Trip</span>
            </button>
          </div>
        </div>

        <div className="groceries-stats">
          <span>
            <strong>{counts.remaining}</strong> remaining
          </span>
          <span>•</span>
          <span>{counts.total} total</span>
          <span>•</span>
          <span>{counts.checked} checked</span>
        </div>

        {error && (
          <div className="cd-page-notice">
            <div className="auth-error">{error}</div>
          </div>
        )}

        {!user && (
          <div className="cd-page-notice">
            <div className="auth-error">Please sign in to use groceries.</div>
          </div>
        )}
      </header>

      {/* Last trip summary */}
      {lastTrip?.completedAt && (
        <section className="cd-card grocery-trip-summary" style={{ marginTop: 12 }}>
          <div className="grocery-trip-summary-header">
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <h3 style={{ margin: 0 }}>Last shopping trip</h3>
              <div className="grocery-trip-summary-date">
                {lastTrip.completedAt.toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </div>
            </div>

            {/* ✅ Clear last trip summary */}
            <button
              type="button"
              className="grocery-trip-clear"
              onClick={clearLastTrip}
              title="Remove this trip summary"
              aria-label="Remove this trip summary"
            >
              <FiTrash2 />
            </button>
          </div>

          <div className="grocery-trip-summary-stats">
            <span>
              <strong>{lastTrip.counts?.bought ?? (lastTrip.bought?.length ?? 0)}</strong> bought
            </span>
            <span>•</span>
            <span>
              <strong>{lastTrip.counts?.missed ?? (lastTrip.missed?.length ?? 0)}</strong> left
              behind
            </span>
          </div>

          {!!lastTrip.bought?.length && (
            <div className="grocery-trip-summary-list">
              <div className="grocery-trip-summary-label">Bought</div>
              <div className="grocery-trip-summary-chips">
                {lastTrip.bought.slice(0, 10).map((it, idx) => (
                  <span key={`${it.name}-${idx}`} className="grocery-chip">
                    {it.name}
                  </span>
                ))}
                {lastTrip.bought.length > 10 && (
                  <span className="grocery-chip grocery-chip-muted">
                    +{lastTrip.bought.length - 10} more
                  </span>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Quick Add */}
      <div className="groceries-quickadd card" style={{ marginTop: 12 }}>
        <div className="groceries-quickadd-row">
          <input
            type="text"
            placeholder='Add groceries (e.g. "milk, eggs, bread")…'
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!user}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddFromText(input, { source: "manual" });
              }
            }}
          />

          <button
            type="button"
            className="cd-btn-primary"
            onClick={() => handleAddFromText(input, { source: "manual" })}
            disabled={!user || !normalizeText(input)}
            title="Add item(s)"
          >
            <FiPlus style={{ marginRight: 6 }} />
            Add
          </button>

          <button
            type="button"
            className={listening ? "cd-btn-secondary is-listening" : "cd-btn-secondary"}
            onClick={listening ? stopListening : startListening}
            disabled={!user}
            title={listening ? "Stop voice input" : "Voice add"}
          >
            {listening ? <FiMicOff /> : <FiMic />}
            <span style={{ marginLeft: 8 }}>{listening ? "Listening…" : "Voice"}</span>
          </button>
        </div>

        <div className="groceries-quickadd-hint">
          Tip: you can say “milk, eggs, bread” or “add bananas and chicken”.
        </div>
      </div>

      <div className="groceries-start-shopping-row">
        <button
          type="button"
          className={items.length > 0 ? "cd-btn-success" : "cd-btn-secondary"}
          onClick={() => navigate("/groceries/shop")}
          disabled={!user || items.length === 0}
          title={items.length > 0 ? "Start in-store mode" : "Add a few items first"}
        >
          Start Shopping
        </button>

        <div className="groceries-start-shopping-hint">
          {items.length > 0
            ? "Big, clean in-store mode — easy to check off as you go."
            : "Add a couple items above, then start shopping."}
        </div>
      </div>

      {loading && <p style={{ marginTop: 16 }}>Loading groceries…</p>}

      {!loading && user && items.length === 0 && (
        <div className="lists-empty" style={{ marginTop: 16 }}>
          Your grocery list is empty. Add a few items above (or use voice).
        </div>
      )}

      {/* Categorized list */}
      <div className="groceries-grid">
        {grouped.map((group) => (
          <div key={group.category} className="grocery-category card">
            <div className="grocery-category-header">
              <h3 style={{ margin: 0 }}>{group.category}</h3>
              <span className="grocery-category-count">{group.items.length}</span>
            </div>

            <div className="grocery-items">
              {group.items.map((it) => (
                <div
                  key={it.id}
                  className={it.checked ? "grocery-item-row is-checked" : "grocery-item-row"}
                >
                  <label className="grocery-item-left">
                    <input
                      type="checkbox"
                      checked={it.checked}
                      onChange={(e) => toggleChecked(it.id, e.target.checked)}
                      disabled={!user}
                    />
                    <span className="grocery-item-text" title={it.name}>
                      {it.name}
                    </span>
                  </label>

                  <button
                    type="button"
                    className="grocery-remove-x"
                    onClick={() => removeItem(it.id)}
                    title="Remove item"
                    aria-label="Remove item"
                    disabled={!user}
                  >
                    <FiX />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
