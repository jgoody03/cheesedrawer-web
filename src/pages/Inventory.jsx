// src/pages/Inventory.jsx
import { useMemo, useState } from "react";
import { FiArchive, FiPlus, FiGrid, FiThermometer, FiHome } from "react-icons/fi";

const ZONES = [
  { key: "fridge", label: "Fridge", hint: "Everyday items + leftovers", icon: <FiThermometer /> },
  { key: "freezer", label: "Freezer", hint: "Frozen meals + backups", icon: <FiArchive /> },
  { key: "pantry", label: "Pantry", hint: "Dry goods + staples", icon: <FiHome /> },
  { key: "cheese", label: "Cheese Drawer", hint: "The good stuff 🧀", icon: <FiGrid /> },
];

export default function Inventory() {
  // Local-only for now (we’ll wire to Firestore once you like the structure)
  const [activeZone, setActiveZone] = useState("fridge");
  const [itemsByZone, setItemsByZone] = useState(() => ({
    fridge: [],
    freezer: [],
    pantry: [],
    cheese: [],
  }));

  const [draftName, setDraftName] = useState("");
  const [draftQty, setDraftQty] = useState("");
  const [draftNote, setDraftNote] = useState("");

  const activeItems = itemsByZone[activeZone] || [];

  const zoneLabel = useMemo(() => {
    return ZONES.find((z) => z.key === activeZone)?.label || "Inventory";
  }, [activeZone]);

  function addItem(e) {
    e.preventDefault();
    const name = draftName.trim();
    if (!name) return;

    const qty = draftQty.trim();
    const note = draftNote.trim();

    const newItem = {
      id: crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()),
      name,
      qty: qty || "",
      note: note || "",
      createdAt: new Date().toISOString(),
    };

    setItemsByZone((prev) => ({
      ...prev,
      [activeZone]: [newItem, ...(prev[activeZone] || [])],
    }));

    setDraftName("");
    setDraftQty("");
    setDraftNote("");
  }

  function removeItem(id) {
    setItemsByZone((prev) => ({
      ...prev,
      [activeZone]: (prev[activeZone] || []).filter((it) => it.id !== id),
    }));
  }

  return (
    <div className="inventory-page" style={{ maxWidth: 960, margin: "0 auto" }}>
      {/* Page header card */}
      <section className="dashboard-card cd-card cd-card--tint-sky">
        <div className="card-header-main">
          <span className="card-icon card-icon-sky" aria-hidden="true">
            <FiArchive />
          </span>
          <div className="card-header">
            <h3>Inventory</h3>
            <div className="card-subtitle">
              A simple home for what you’ve got — fridge, freezer, pantry, and the legendary Cheese Drawer.
            </div>
          </div>
        </div>

        {/* Zone selector */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 10,
            marginTop: 12,
          }}
        >
          {ZONES.map((z) => {
            const active = z.key === activeZone;
            return (
              <button
                key={z.key}
                type="button"
                onClick={() => setActiveZone(z.key)}
                style={{
                  textAlign: "left",
                  borderRadius: 14,
                  padding: "10px 12px",
                  border: active ? "1px solid rgba(79, 39, 125, 0.35)" : "1px solid rgba(0,0,0,0.08)",
                  background: active ? "rgba(240, 232, 255, 0.85)" : "rgba(255,255,255,0.7)",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, color: "#1b102c" }}>
                  <span style={{ display: "inline-flex", alignItems: "center" }}>{z.icon}</span>
                  <span>{z.label}</span>
                </div>
                <div style={{ marginTop: 3, fontSize: "0.82rem", opacity: 0.85 }}>{z.hint}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Add item */}
      <section className="dashboard-card cd-card cd-card--tint-gold" style={{ marginTop: 12 }}>
        <div className="card-header-main">
          <span className="card-icon card-icon-gold" aria-hidden="true">
            <FiPlus />
          </span>
          <div className="card-header">
            <h3>Add to {zoneLabel}</h3>
            <div className="card-subtitle">Quick add now. We’ll make it smarter (expirations, low alerts, recipe links) next.</div>
          </div>
        </div>

        <form onSubmit={addItem} style={{ marginTop: 12, display: "grid", gap: 10 }}>
          <input
            type="text"
            placeholder="Item (e.g., shredded cheese, chicken, eggs)…"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
          />

          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "1fr 2fr" }}>
            <input
              type="text"
              placeholder="Qty (optional)"
              value={draftQty}
              onChange={(e) => setDraftQty(e.target.value)}
            />
            <input
              type="text"
              placeholder="Note (optional) • expires soon • opened • brand…"
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
            />
          </div>

          <button type="submit" disabled={!draftName.trim()} style={{ justifySelf: "start" }}>
            <FiPlus style={{ marginRight: 6 }} />
            <span>Add item</span>
          </button>
        </form>
      </section>

      {/* Items */}
      <section className="dashboard-card cd-card" style={{ marginTop: 12 }}>
        <div className="card-header-main">
          <span className="card-icon card-icon-purple" aria-hidden="true">
            <FiGrid />
          </span>
          <div className="card-header">
            <h3>{zoneLabel}</h3>
            <div className="card-subtitle">What’s currently in this zone.</div>
          </div>
        </div>

        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          {activeItems.length === 0 ? (
            <div className="cd-muted">
              Nothing here yet. Add a couple items — even just “cheese” counts as a strong start.
            </div>
          ) : (
            activeItems.map((it) => (
              <div
                key={it.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: 10,
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: 14,
                  background: "rgba(255,255,255,0.75)",
                  border: "1px solid rgba(0,0,0,0.06)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, color: "#1b102c" }}>
                    {it.name}
                    {it.qty ? <span style={{ fontWeight: 600, opacity: 0.85 }}> • {it.qty}</span> : null}
                  </div>
                  {it.note ? (
                    <div style={{ fontSize: "0.85rem", opacity: 0.8, marginTop: 2 }}>{it.note}</div>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(it.id)}
                  className="task-delete-btn"
                  title="Remove"
                  style={{ opacity: 0.75 }}
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>

        <div className="cd-muted" style={{ marginTop: 10, fontSize: "0.82rem" }}>
          Next: optional “expires on”, “low stock”, and a “move to Groceries” button.
        </div>
      </section>
    </div>
  );
}
