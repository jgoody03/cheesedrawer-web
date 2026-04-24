import { useEffect, useState } from "react";

const STORAGE_KEY = "driftlizrd_schedule";

export default function ScheduleMini() {
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setItems(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  function addItem(e) {
    e.preventDefault();
    if (!text.trim()) return;

    setItems([{ id: Date.now(), text }, ...items]);
    setText("");
  }

  function removeItem(id) {
    setItems(items.filter((i) => i.id !== id));
  }

  return (
    <div>
      <form onSubmit={addItem} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a plan, reminder, or chaotic idea..."
          style={{ flex: 1 }}
        />
        <button type="submit" className="cd-btn primary">
          Add
        </button>
      </form>

      {items.length === 0 && (
        <p style={{ opacity: 0.6 }}>Nothing yet… let’s not spiral today 😌</p>
      )}

      <div style={{ display: "grid", gap: 8 }}>
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "rgba(255,255,255,0.7)",
              padding: "8px 10px",
              borderRadius: 10,
            }}
          >
            <span>{item.text}</span>
            <button onClick={() => removeItem(item.id)}>✕</button>
          </div>
        ))}
      </div>
    </div>
  );
}