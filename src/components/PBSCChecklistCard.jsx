import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "driftlizrd_pbsc_checklist_v1";

const DEFAULT_ITEMS = [
  { id: "schedule", text: "Check class schedule", done: false },
  { id: "move", text: "Plan move to Florida", done: false },
  { id: "room", text: "Room + essentials setup", done: false },
  { id: "week1", text: "Build first-week game plan", done: false },
  { id: "supplies", text: "Get school supplies and basics", done: false },
];

export default function PBSCChecklistCard() {
  const [items, setItems] = useState(DEFAULT_ITEMS);
  const [newItem, setNewItem] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        setItems(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const completedCount = useMemo(
    () => items.filter((item) => item.done).length,
    [items]
  );

  function toggleItem(id) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  }

  function addItem(e) {
    e.preventDefault();
    const text = newItem.trim();
    if (!text) return;

    setItems((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        text,
        done: false,
      },
    ]);
    setNewItem("");
  }

  function removeItem(id) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div className="pbsc-checklist-card">
      <div className="pbsc-checklist-meta">
        <div className="pbsc-checklist-badge">
          {completedCount}/{items.length} done
        </div>
      </div>

      <div className="pbsc-checklist-list">
        {items.map((item) => (
          <label
            key={item.id}
            className={`pbsc-checklist-item ${item.done ? "pbsc-checklist-item--done" : ""}`}
          >
            <div className="pbsc-checklist-left">
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => toggleItem(item.id)}
              />
              <span>{item.text}</span>
            </div>

            {item.id.startsWith("custom-") && (
              <button
                type="button"
                className="pbsc-checklist-remove"
                onClick={() => removeItem(item.id)}
                aria-label="Remove item"
              >
                ✕
              </button>
            )}
          </label>
        ))}
      </div>

      <form onSubmit={addItem} className="pbsc-checklist-form">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add another prep item..."
        />
        <button type="submit" className="cd-btn primary">
          Add
        </button>
      </form>
    </div>
  );
}