// src/pages/Lists.jsx
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../firebase";

import { FiList, FiPlus, FiTrash2, FiMinusCircle } from "react-icons/fi";

export default function Lists() {
  const outletContext = useOutletContext() || {};
  const outletUser = outletContext.user;
  const user = outletUser || auth.currentUser || null;

  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newListName, setNewListName] = useState("");
  const [newItemsByList, setNewItemsByList] = useState({});

  useEffect(() => {
    if (!user) {
      setLists([]);
      setLoading(false);
      return;
    }

    const listsRef = collection(db, "users", user.uid, "lists");

    const unsub = onSnapshot(
      listsRef,
      (snapshot) => {
        const data = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() || {};
          return {
            id: docSnap.id,
            name: d.name || docSnap.id,
            items: d.items || [],
            updatedAt: d.updatedAt?.toDate?.() || null,
          };
        });
        setLists(data);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Error loading lists.");
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  async function handleCreateList(e) {
    e.preventDefault();
    setError("");

    if (!user || !newListName.trim()) return;

    const raw = newListName.trim();
    const id = raw.toLowerCase().replace(/\s+/g, "-");
    const listRef = doc(db, "users", user.uid, "lists", id);

    try {
      await setDoc(
        listRef,
        {
          name: raw,
          updatedAt: serverTimestamp(),
          items: [],
        },
        { merge: true }
      );
      setNewListName("");
    } catch (err) {
      console.error(err);
      setError("Error creating list.");
    }
  }

  function handleNewItemChange(listId, value) {
    setNewItemsByList((prev) => ({ ...prev, [listId]: value }));
  }

  async function handleAddItem(listId) {
    setError("");
    if (!user) return;

    const text = (newItemsByList[listId] || "").trim();
    if (!text) return;

    const listRef = doc(db, "users", user.uid, "lists", listId);

    try {
      await updateDoc(listRef, {
        items: arrayUnion(text),
        updatedAt: serverTimestamp(),
      });
      setNewItemsByList((prev) => ({ ...prev, [listId]: "" }));
    } catch (err) {
      console.error(err);
      setError("Error adding item.");
    }
  }

  async function handleRemoveItem(listId, itemText) {
    setError("");
    if (!user) return;

    const listRef = doc(db, "users", user.uid, "lists", listId);

    try {
      await updateDoc(listRef, {
        items: arrayRemove(itemText),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
      setError("Error removing item.");
    }
  }

  async function handleDeleteList(listId) {
    setError("");
    if (!user) return;

    const confirmed = window.confirm("Delete this list? This cannot be undone.");
    if (!confirmed) return;

    const listRef = doc(db, "users", user.uid, "lists", listId);

    try {
      await deleteDoc(listRef);
    } catch (err) {
      console.error(err);
      setError("Error deleting list.");
    }
  }

  return (
    <div className="lists-page">
      {/* Consistent page header */}
      <header className="cd-page-header">
        <div className="cd-page-title-row">
          <div className="cd-page-title-block">
            <span className="card-icon card-icon-purple" aria-hidden="true">
              <FiList />
            </span>
            <div>
              <h2 className="cd-page-title">Lists</h2>
              <p className="cd-page-subtitle">
                Quick lists that stay neat. Recipe ingredients still funnel into{" "}
                <strong>Groceries</strong>.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="cd-page-notice">
            <div className="auth-error">{error}</div>
          </div>
        )}

        {!user && (
          <div className="cd-page-notice">
            <div className="auth-error">Please sign in to use lists.</div>
          </div>
        )}
      </header>

      {/* Create list */}
      <form className="lists-new-form" onSubmit={handleCreateList} style={{ marginTop: 12 }}>
        <input
          type="text"
          placeholder="Create a new list (e.g. Costco, Target)…"
          value={newListName}
          onChange={(e) => setNewListName(e.target.value)}
          disabled={!user}
        />
        <button type="submit" disabled={!user || !newListName.trim()}>
          <FiPlus style={{ marginRight: 6 }} />
          <span>Add list</span>
        </button>
      </form>

      {loading && <p style={{ marginTop: "1rem" }}>Loading lists…</p>}

      {!loading && lists.length === 0 && user && (
        <p className="lists-empty">
          No lists yet. Create one above or add ingredients from a recipe to
          auto-create your Groceries list.
        </p>
      )}

      <div className="lists-grid">
        {lists.map((list) => (
          <div key={list.id} className="list-card">
            <div className="list-card-header">
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: 0 }}>{list.name}</h3>

                {list.updatedAt && (
                  <div className="list-updated">
                    Updated{" "}
                    {list.updatedAt.toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    {list.updatedAt.toLocaleTimeString(undefined, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="list-delete-btn"
                onClick={() => handleDeleteList(list.id)}
                title="Delete list"
              >
                <FiTrash2 />
              </button>
            </div>

            <div className="list-items">
              {(!list.items || list.items.length === 0) && (
                <div className="list-empty">No items yet.</div>
              )}

              {list.items?.map((item) => (
                <div key={item} className="list-item-row">
                  <span className="list-item-text" title={item}>
                    {item}
                  </span>

                  <button
                    type="button"
                    className="list-item-remove-btn"
                    onClick={() => handleRemoveItem(list.id, item)}
                    title="Remove item"
                  >
                    <FiMinusCircle />
                    <span>Remove</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="list-add-row">
              <input
                type="text"
                placeholder="Add item (e.g. 2x avocados)…"
                value={newItemsByList[list.id] || ""}
                onChange={(e) => handleNewItemChange(list.id, e.target.value)}
                disabled={!user}
              />

              <button
                type="button"
                onClick={() => handleAddItem(list.id)}
                disabled={!user || !(newItemsByList[list.id] || "").trim()}
              >
                <FiPlus style={{ marginRight: 4 }} />
                <span>Add</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
