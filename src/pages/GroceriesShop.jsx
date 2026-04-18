// src/pages/GroceriesShop.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  collection,
  addDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "../firebase";

import { FiArrowLeft, FiCheckCircle } from "react-icons/fi";

export default function GroceriesShop() {
  const navigate = useNavigate();

  const outletContext = useOutletContext() || {};
  const outletUser = outletContext.user;
  const user = outletUser || auth.currentUser || null;

  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [completing, setCompleting] = useState(false);

  // ✅ refs for smooth scroll to the next unchecked item
  const itemRefs = useRef({});

  useEffect(() => {
    if (!user) return;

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
            category: v.category || "Misc",
            checked: !!v.checked,
            createdAt: v.createdAt?.toDate?.() || null,
            updatedAt: v.updatedAt?.toDate?.() || null,
          };
        });
        setItems(data);
      },
      (err) => {
        console.error(err);
        setError("Couldn’t load shopping list.");
      }
    );

    return () => unsub();
  }, [user]);

  const remaining = useMemo(() => items.filter((i) => !i.checked), [items]);
  const checkedCount = useMemo(() => items.filter((i) => i.checked).length, [items]);

  async function toggleChecked(itemId, nextChecked) {
    setError("");
    if (!user) return;

    try {
      const ref = doc(db, "users", user.uid, "groceries", "main", "items", itemId);
      const batch = writeBatch(db);
      batch.update(ref, { checked: nextChecked, updatedAt: serverTimestamp() });
      await batch.commit();

      // ✅ Smooth scroll to next unchecked item when checking something off
      if (nextChecked) {
        requestAnimationFrame(() => {
          const currentIndex = items.findIndex((i) => i.id === itemId);
          if (currentIndex < 0) return;

          const nextItem = items.slice(currentIndex + 1).find((i) => !i.checked);
          if (!nextItem) return;

          const el = itemRefs.current[nextItem.id];
          if (el && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        });
      }
    } catch (err) {
      console.error(err);
      setError("Couldn’t update item.");
    }
  }

async function completeTrip() {
  setError("");
  if (!user) return;

  if (items.length === 0) {
    navigate("/groceries");
    return;
  }

  const confirmed = window.confirm(
    "Complete shopping? This will save a summary and remove checked items. Unchecked items will stay for next time."
  );
  if (!confirmed) return;

  setCompleting(true);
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
      items: items.map((i) => ({
        name: i.name,
        category: i.category,
        checked: i.checked,
      })),
    });

    const batch = writeBatch(db);

    // ✅ Delete only checked items; keep missed items
    for (const it of items) {
      const ref = doc(db, "users", user.uid, "groceries", "main", "items", it.id);
      if (it.checked) {
        batch.delete(ref);
      } else {
        batch.update(ref, { checked: false, updatedAt: serverTimestamp() });
      }
    }

    await batch.commit();

    navigate("/groceries");
  } catch (err) {
    console.error(err);
    setError("Couldn’t complete the trip.");
  } finally {
    setCompleting(false);
  }
}

  if (!user) {
    return (
      <div className="grocery-shop">
        <div className="grocery-shop-card">
          <h2>Shopping Mode</h2>
          <p>Please sign in to use groceries.</p>
          <button className="shop-back" onClick={() => navigate("/login")}>
            Back to login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grocery-shop">
      <header className="grocery-shop-header">
        <button className="shop-back" onClick={() => navigate("/groceries")}>
          <FiArrowLeft />
          <span>Back</span>
        </button>

        <div className="shop-title">
          <div className="shop-title-main">In-store Shopping</div>
          <div className="shop-title-sub">
            {remaining.length} remaining • {checkedCount} checked
          </div>
        </div>

        <div style={{ width: 88 }} />
      </header>

      {error && <div className="shop-error">{error}</div>}

      <div className="grocery-shop-list">
        {items.length === 0 ? (
          <div className="shop-empty">
            Nothing to shop for yet. Add items in Groceries first.
          </div>
        ) : (
          items.map((it) => (
            <label
              key={it.id}
              ref={(el) => {
                itemRefs.current[it.id] = el;
              }}
              className={it.checked ? "shop-row is-checked" : "shop-row"}
            >
              <input
                type="checkbox"
                checked={it.checked}
                onChange={(e) => toggleChecked(it.id, e.target.checked)}
              />
              <span className="shop-item-text">{it.name}</span>
            </label>
          ))
        )}
      </div>

      <footer className="grocery-shop-footer">
        <button
          className="shop-complete"
          onClick={completeTrip}
          disabled={completing || items.length === 0}
        >
          <FiCheckCircle />
          <span>{completing ? "Completing…" : "Complete Shopping"}</span>
        </button>
      </footer>
    </div>
  );
}
