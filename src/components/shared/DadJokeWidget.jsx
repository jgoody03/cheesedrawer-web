import { useMemo, useState } from "react";

const JOKES = [
  "I only know 25 letters of the alphabet. I don’t know y.",
  "Why don’t eggs tell jokes? They’d crack each other up.",
  "I used to hate facial hair, but then it grew on me.",
  "What do you call cheese that isn’t yours? Nacho cheese.",
  "Why did the golfer bring two pairs of pants? In case he got a hole in one.",
  "I’m reading a book on anti-gravity. It’s impossible to put down.",
  "Why did the student eat his homework? Because the teacher said it was a piece of cake.",
  "Why don’t skeletons fight each other? They don’t have the guts.",
  "What kind of car does a golfer drive? A hole-in-one-da.",
  "Why was the math book sad? It had too many problems.",
];

function dailyPick(list) {
  const d = new Date();
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return list[hash % list.length];
}

export default function DadJokeWidget({
  variant = "bloomboard",
  compact = false,
  title = "Dad Joke of the Day",
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(null);

  const dailyJoke = useMemo(() => dailyPick(JOKES), []);
  const joke = index === null ? dailyJoke : JOKES[index % JOKES.length];

  const gesture = variant === "northline" ? "😏👉" : "😂✨";
  const nextLabel = variant === "northline" ? "Hit me again" : "Another one";

  function nextJoke() {
    setIndex((prev) => (prev === null ? 0 : prev + 1));
  }

  return (
    <div
      className={[
        "dad-joke-widget",
        `dad-joke-widget--${variant}`,
        compact ? "dad-joke-widget--compact" : "",
        open ? "is-open" : "",
      ].join(" ")}
    >
      <button
        type="button"
        className="dad-joke-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="dad-joke-trigger-icon" aria-hidden="true">
          {variant === "northline" ? "😎" : "✨"}
        </span>
        <span>{title}</span>
      </button>

      {open && (
        <div className="dad-joke-card">
          <div className="dad-joke-card-top">
            <div className="dad-joke-badge">Certified Dad Material</div>
            <div className="dad-joke-gesture" aria-hidden="true">
              {gesture}
            </div>
          </div>

          <div className="dad-joke-text">{joke}</div>

          <div className="dad-joke-reaction-row">
            <span className="dad-joke-reaction">Groan-worthy excellence.</span>
          </div>

          <div className="dad-joke-actions">
            <button type="button" className="cd-btn-secondary" onClick={nextJoke}>
              {nextLabel}
            </button>
            <button
              type="button"
              className="cd-btn-secondary"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}