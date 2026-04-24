import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "driftlizrd_teacher_journey_v1";

const DEFAULT_ITEMS = [
  { id: "degree", text: "Stay on track with college classes", done: false },
  { id: "field", text: "Explore education / teaching pathways", done: false },
  { id: "experience", text: "Look for classroom or volunteer experience", done: false },
  { id: "skills", text: "Build confidence in communication and leadership", done: false },
  { id: "vision", text: "Keep shaping the kind of teacher you want to be", done: false },
];

export default function TeacherJourneyCard() {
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
    <div className="teacher-journey-card">
      <div className="teacher-journey-meta">
        <div className="teacher-journey-badge">
          {completedCount}/{items.length} milestones moving
        </div>
      </div>

      <div className="teacher-journey-list">
        {items.map((item) => (
          <label
            key={item.id}
            className={`teacher-journey-item ${item.done ? "teacher-journey-item--done" : ""}`}
          >
            <div className="teacher-journey-left">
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
                className="teacher-journey-remove"
                onClick={() => removeItem(item.id)}
                aria-label="Remove milestone"
              >
                ✕
              </button>
            )}
          </label>
        ))}
      </div>

      <form onSubmit={addItem} className="teacher-journey-form">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add a teacher goal or milestone..."
        />
        <button type="submit" className="cd-btn primary">
          Add
        </button>
      </form>
    </div>
  );
}