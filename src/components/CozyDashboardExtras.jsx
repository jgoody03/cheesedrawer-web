// src/components/CozyDashboardExtras.jsx
import { useMemo, useState } from "react";

/**
 * Pass in `user` if you have it. Everything else is self-contained
 * so you can get visual razzle-dazzle right away and wire in real data later.
 */
export default function CozyDashboardExtras({ user }) {
  return (
    <>
      <DailyGreetingCard user={user} />
      <DinnerSuggestionCard />
      <MoodBoardCard />
      <CoffeeQueueCard />
      <CheeseOfDayCard />
      <ActivityRingsCard />
      <SmartSuggestionsCard />
      <GratitudeCard user={user} />
    </>
  );
}

/* 🔆 1. Daily Cozy Greeting */

function DailyGreetingCard({ user }) {
  const now = new Date();
  const hour = now.getHours();

  const timeLabel =
    hour < 5
      ? "Late night"
      : hour < 12
      ? "Morning"
      : hour < 17
      ? "Afternoon"
      : "Evening";

  const name = user?.displayName || user?.email?.split("@")[0] || "there";

  const message = useMemo(() => {
    const lines = [
      "You don’t have to do everything today. Just the next kind thing.",
      "Little cozy steps still count as progress.",
      "Today is a good day for something warm, simple, and satisfying.",
      "Remember to pause for a breath and a sip of something you love.",
    ];
    return lines[now.getDate() % lines.length];
  }, [now]);

  return (
    <section className="dashboard-card cozy-card">
      <div className="card-header-main">
        <div className="card-icon card-icon-purple">✨</div>
        <div className="card-header">
          <h3>{timeLabel} check-in</h3>
          <div className="card-subtitle">A little nudge just for you</div>
        </div>
      </div>
      <p className="cozy-greeting-lead">Hi {name},</p>
      <p className="cozy-greeting-body">{message}</p>
    </section>
  );
}

/* 🍽️ 2. “What should we eat tonight?” */

function DinnerSuggestionCard() {
  const now = new Date();
  const hour = now.getHours();

  const vibe =
    hour < 11
      ? "Breakfast brainstorm"
      : hour < 16
      ? "Lunch idea"
      : "Tonight’s cozy pick";

  const suggestions = [
    "Creamy tomato pasta with garlic bread.",
    "Sheet-pan chicken and veggies with roasted potatoes.",
    "Taco bowls with whatever’s in the fridge.",
    "Breakfast-for-dinner: eggs, toast, and something sweet.",
    "Soup + grilled cheese (obviously).",
  ];

  const suggestion = suggestions[now.getDay() % suggestions.length];

  return (
    <section className="dashboard-card dinner-card">
      <div className="card-header-main">
        <div className="card-icon card-icon-gold">🍽️</div>
        <div className="card-header">
          <h3>What should we eat?</h3>
          <div className="card-subtitle">{vibe}</div>
        </div>
      </div>
      <p className="cozy-greeting-body">{suggestion}</p>
      <p className="cozy-footnote">
        Later we can wire this to your saved recipes & pantry.
      </p>
    </section>
  );
}

/* 🎨 3. Mood Board Tile */

function MoodBoardCard() {
  const moods = [
    {
      title: "Soft & steady",
      text: "Today is for slow pacing, warm light, and low expectations.",
      tag: "Cozy mode",
    },
    {
      title: "Little burst of brave",
      text: "Pick one small thing you’ve been avoiding and gently do it.",
      tag: "Tiny courage",
    },
    {
      title: "Recharge day",
      text: "Refills don’t have to be earned. Rest is allowed, always.",
      tag: "Refill",
    },
  ];

  const idx = new Date().getDay() % moods.length;
  const mood = moods[idx];

  return (
    <section className="dashboard-card mood-card">
      <div className="card-header-main">
        <div className="card-icon card-icon-sky">🌈</div>
        <div className="card-header">
          <h3>Mood board</h3>
          <div className="card-subtitle">{mood.tag}</div>
        </div>
      </div>
      <h4 className="mood-title">{mood.title}</h4>
      <p className="mood-text">{mood.text}</p>
    </section>
  );
}

/* ☕ 4. Today’s Cozy Drink */

function CoffeeQueueCard() {
  const [choice, setChoice] = useState("");
  const [saved, setSaved] = useState("");

  const options = [
    "Hot coffee",
    "Iced coffee",
    "Tea",
    "Sparkling water",
    "Just vibes",
  ];

  function handlePick(opt) {
    setChoice(opt);
    setSaved("Noted. Future-you will appreciate this little ritual.");
    setTimeout(() => setSaved(""), 2500);
  }

  return (
    <section className="dashboard-card coffee-card">
      <div className="card-header-main">
        <div className="card-icon card-icon-coral">☕</div>
        <div className="card-header">
          <h3>Today’s cozy drink</h3>
          <div className="card-subtitle">
            A tiny ritual to anchor the day.
          </div>
        </div>
      </div>

      <div className="coffee-options">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            className={
              "coffee-chip" + (choice === opt ? " coffee-chip-active" : "")
            }
            onClick={() => handlePick(opt)}
          >
            {opt}
          </button>
        ))}
      </div>

      {choice && (
        <p className="coffee-choice">
          Today&apos;s pick: <strong>{choice}</strong>
        </p>
      )}
      {saved && <p className="coffee-saved">{saved}</p>}
    </section>
  );
}

/* 🧀 5. Cheese of the Day */

function CheeseOfDayCard() {
  const cheeses = [
    {
      name: "Brie",
      fact: "Soft, buttery, and perfect slightly warm with crackers or apples.",
    },
    {
      name: "Gouda",
      fact: "Mild and nutty. Smoked Gouda melts like a dream on sandwiches.",
    },
    {
      name: "Gruyère",
      fact: "The secret hero of French onion soup and fancy grilled cheese.",
    },
    {
      name: "Parmigiano-Reggiano",
      fact: "Tiny shavings can turn simple pasta into something magical.",
    },
    {
      name: "Cheddar",
      fact: "Sharp, reliable, and basically the little black dress of cheese.",
    },
  ];

  const cheese = cheeses[new Date().getDate() % cheeses.length];

  return (
    <section className="dashboard-card cheese-card">
      <div className="card-header-main">
        <div className="card-icon card-icon-coral">🧀</div>
        <div className="card-header">
          <h3>Cheese of the day</h3>
          <div className="card-subtitle">{cheese.name}</div>
        </div>
      </div>
      <p className="cheese-text">{cheese.fact}</p>
    </section>
  );
}

/* 🎯 6. Activity Rings (simple progress bars for now) */

function ActivityRingsCard() {
  const stats = [
    { label: "Lists touched", value: 3, max: 5 },
    { label: "Recipes peeked at", value: 2, max: 4 },
    { label: "Little wins today", value: 1, max: 3 },
  ];

  return (
    <section className="dashboard-card rings-card">
      <div className="card-header-main">
        <div className="card-icon card-icon-purple">⭕</div>
        <div className="card-header">
          <h3>Cozy progress rings</h3>
          <div className="card-subtitle">
            Gentle, non-stressy sense of momentum
          </div>
        </div>
      </div>

      <div className="rings-list">
        {stats.map((s) => {
          const pct = Math.min(100, Math.round((s.value / s.max) * 100));
          return (
            <div key={s.label} className="ring-row">
              <div className="ring-label-row">
                <span>{s.label}</span>
                <span className="ring-value">
                  {s.value}/{s.max}
                </span>
              </div>
              <div className="ring-track">
                <div className="ring-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* 💡 7. Smart Suggestions */

function SmartSuggestionsCard() {
  const suggestions = [
    "Skim your Groceries list and mark off anything you already have.",
    "Pin one recipe you’re excited to try this week.",
    "Add one tiny, fun thing to look forward to in the next few days.",
    "Turn one repeated grocery into a standing list item.",
  ];

  const suggestion = suggestions[new Date().getDay() % suggestions.length];

  return (
    <section className="dashboard-card suggestions-card">
      <div className="card-header-main">
        <div className="card-icon card-icon-gold">💡</div>
        <div className="card-header">
          <h3>Smart suggestion</h3>
          <div className="card-subtitle">One tiny nudge</div>
        </div>
      </div>
      <p className="cozy-greeting-body">{suggestion}</p>
    </section>
  );
}

/* 📝 8. Gratitude Prompt */

function GratitudeCard({ user }) {
  const [text, setText] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  async function handleSave(e) {
    e.preventDefault();
    if (!text.trim()) return;

    // Later: save to Firestore under users/{uid}/gratitudeEntries
    // For now we just fake a save and clear.
    setSavedMessage("Saved. Future-you will be glad you wrote that.");
    setText("");
    setTimeout(() => setSavedMessage(""), 3000);
  }

  const name = user?.displayName || "you";

  return (
    <section className="dashboard-card gratitude-card">
      <div className="card-header-main">
        <div className="card-icon card-icon-sky">🕊️</div>
        <div className="card-header">
          <h3>Gratitude corner</h3>
          <div className="card-subtitle">A tiny pause for {name}</div>
        </div>
      </div>

      <p className="gratitude-text">
        What’s one small thing that made today softer or a little better?
      </p>

      <form onSubmit={handleSave} className="gratitude-form">
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="A cozy moment, a person, a win, a feeling…"
        />
        <button type="submit" disabled={!text.trim()}>
          Save this little moment
        </button>
      </form>

      {savedMessage && <p className="gratitude-saved">{savedMessage}</p>}
    </section>
  );
}
