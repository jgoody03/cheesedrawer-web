// src/components/MagicAssistant.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../firebase";
import { FiX, FiSend } from "react-icons/fi";
import assistantAvatar from "../assets/assistant-avatar.jpg";

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const ASSISTANT_MODE_KEY = "cd_assistant_mode";
const ASSISTANT_CHAT_KEY = "cd_magic_assistant_chat_v1";

function safeReadLS(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeWriteLS(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore
  }
}

function getAssistantMode() {
  return safeReadLS(ASSISTANT_MODE_KEY) || "cozy";
}

function modeLabel(mode) {
  if (mode === "roast") return "Roast-me";
  if (mode === "sassy") return "Sassy-lite";
  return "Cozy";
}

function seededGreeting(mode) {
  if (mode === "roast") {
    return "Alright bestie. Talk to me. (And yes… I *will* notice your 47 tabs.)";
  }
  if (mode === "sassy") {
    return "Hey. I’m here. Give me the tea — lists, plans, groceries, chaos… whatever.";
  }
  return "Hey 🙂 What’s up? I can help with your lists, plans, groceries, or just a calmer game plan for today.";
}

function placeholderByMode(mode) {
  if (mode === "roast") return "Ask me anything… (and don’t lie about the snacks).";
  if (mode === "sassy") return "Ask about tonight, groceries, or how to make life less annoying…";
  return "Ask about tonight’s plans, groceries, or just how to slow down…";
}

// Fun triggers (local-only) — can vary by mode
function buildEasterEggs(mode) {
  const base = [
    {
      match: (t) => t.includes("open the drawer"),
      reply: "*drawer creaks open dramatically* …okay, what are we doing in here? 🧀",
    },
    {
      match: (t) => t.includes("cheese me"),
      reply: "You asked for it… 🧀 You’re lookin’ grate today.",
    },
    {
      match: (t) => t.includes("what's up") || t.includes("whats up"),
      reply: "Not much. Just vibing in the drawer. You good?",
    },
    {
      match: (t) => t.includes("nicole override"),
      reply: "🚫 Permission denied. Nicole is the final boss.",
    },
  ];

  const sassy = [
    {
      match: (t) => t.includes("help"),
      reply: "Okay okay. Deep breath. Tell me what’s *actually* stressing you out first.",
    },
  ];

  const roast = [
    {
      match: (t) => t.includes("roast me"),
      reply: "Okay but lovingly: you definitely have 47 open tabs right now.",
    },
    {
      match: (t) => t.includes("i'm fine") || t.includes("im fine"),
      reply: "That’s exactly what someone with a cluttered counter would say. What’s really up?",
    },
  ];

  if (mode === "roast") return [...base, ...roast];
  if (mode === "sassy") return [...base, ...sassy];
  return base;
}

function getEasterEggReply(text, mode) {
  const t = (text || "").toLowerCase().trim();
  const eggs = buildEasterEggs(mode);
  const hit = eggs.find((e) => e.match(t));
  return hit ? hit.reply : null;
}

function loadSavedChat() {
  const raw = safeReadLS(ASSISTANT_CHAT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    // Keep it sane
    return parsed.slice(-40);
  } catch {
    return null;
  }
}

export default function MagicAssistant({ user, context }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Track mode live (updates when Settings changes localStorage)
  const [assistantMode, setAssistantMode] = useState(() => getAssistantMode());

  // Messages (persisted)
  const [messages, setMessages] = useState(() => {
    const saved = loadSavedChat();
    if (saved?.length) return saved;

    return [
      {
        id: createId(),
        role: "assistant",
        text: seededGreeting(getAssistantMode()),
      },
    ];
  });

  const modeChip = useMemo(() => modeLabel(assistantMode), [assistantMode]);

  // Autoscroll to bottom when messages change / panel opens
  const bottomRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [open, messages, sending]);

  // Persist chat
  useEffect(() => {
    safeWriteLS(ASSISTANT_CHAT_KEY, JSON.stringify(messages.slice(-40)));
  }, [messages]);

  // Listen for Settings changes (storage event works across tabs; we also refresh on open)
  useEffect(() => {
    function onStorage(e) {
      if (e.key === ASSISTANT_MODE_KEY) setAssistantMode(getAssistantMode());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function toggleOpen() {
    // refresh mode on open so it always matches the latest Settings selection
    setAssistantMode(getAssistantMode());
    setOpen((prev) => !prev);
  }

  function pushMessage(role, text) {
    setMessages((prev) => [...prev, { id: createId(), role, text }]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const userText = input.trim();
    if (!userText) return;

    // If not logged in, keep it friendly
    if (!user) {
      pushMessage("user", userText);
      pushMessage(
        "assistant",
        assistantMode === "roast"
          ? "I *could* help… if you’d log in first 😌 (I need your account to pull your lists and stuff.)"
          : "I can help more once you’re logged in — I need your account to access lists, plans, groceries, etc."
      );
      setInput("");
      return;
    }

    const modeNow = getAssistantMode();
    setAssistantMode(modeNow);

    // Easter eggs (local-only)
    const egg = getEasterEggReply(userText, modeNow);
    if (egg) {
      pushMessage("user", userText);
      pushMessage("assistant", egg);
      setInput("");
      return;
    }

    // Optimistic local update
    pushMessage("user", userText);
    setInput("");
    setSending(true);

    try {
      const askAssistant = httpsCallable(functions, "cheeseDrawerAssistant");

      const payload = {
        userUid: user.uid,
        message: userText,
        mode: modeNow,
        context: {
          openTasksCount: context?.openTasksCount ?? null,
          eventsCount: context?.eventsCount ?? null,
          groceriesCount: context?.groceriesCount ?? null,
          // (future) inventory summary fields can go here later
        },
      };

      const result = await askAssistant(payload);

      const replyText =
        result?.data?.reply ||
        (modeNow === "roast"
          ? "My brain returned a 404. Try again — and don’t act like you didn’t enjoy that."
          : "I’m here and listening, but I didn’t get a clear reply back. Try again in a moment.");

      pushMessage("assistant", replyText);
    } catch (err) {
      console.error("Error talking to cheeseDrawerAssistant:", err);
      pushMessage(
        "assistant",
        modeNow === "roast"
          ? "Ope. My brain tripped. Try again in a sec — I’ll pretend this never happened."
          : "I ran into a little glitch trying to think that through. Try again in a moment or nudge me in a simpler way."
      );
    } finally {
      setSending(false);
    }
  }

  function clearChat() {
    const modeNow = getAssistantMode();
    setAssistantMode(modeNow);
    const fresh = [{ id: createId(), role: "assistant", text: seededGreeting(modeNow) }];
    setMessages(fresh);
    safeWriteLS(ASSISTANT_CHAT_KEY, JSON.stringify(fresh));
  }

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        className="assistant-fab"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleOpen();
        }}
        aria-label="Open CheeseDrawer helper"
      >
        <img src={assistantAvatar} alt="Open CheeseDrawer helper" className="assistant-fab-avatar" />
        <span className="assistant-fab-dot" />
      </button>

      {/* Overlay panel */}
      {open && (
        <div
          className="assistant-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="assistant-panel" onMouseDown={(e) => e.stopPropagation()}>
            <div className="assistant-panel-header">
              <div className="assistant-panel-title-block">
                <div className="assistant-panel-cheese">🧀</div>
                <div>
                  <div className="assistant-panel-title" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span>CheeseDrawer Helper</span>
                    <span
                      style={{
                        fontSize: "0.72rem",
                        padding: "0.12rem 0.45rem",
                        borderRadius: 999,
                        background: "rgba(79, 39, 125, 0.10)",
                        color: "#4f277d",
                        border: "1px solid rgba(79, 39, 125, 0.15)",
                      }}
                      title="Assistant vibe from Settings"
                    >
                      {modeChip}
                    </span>
                  </div>
                  <div className="assistant-panel-subtitle">
                    Ask about tonight, your list, or what to do with what you have.
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  type="button"
                  className="assistant-close-btn"
                  onClick={clearChat}
                  aria-label="Clear chat"
                  title="Clear chat"
                  style={{ fontSize: "0.9rem", opacity: 0.85 }}
                >
                  Reset
                </button>

                <button
                  type="button"
                  className="assistant-close-btn"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  title="Close"
                >
                  <FiX />
                </button>
              </div>
            </div>

            <div className="assistant-messages">
              {messages.map((m) => {
                const isAssistant = m.role === "assistant";
                return (
                  <div key={m.id} className={"assistant-message-row assistant-message-" + m.role}>
                    {isAssistant && (
                      <img src={assistantAvatar} alt="Assistant avatar" className="assistant-avatar" />
                    )}
                    <div className="assistant-message-bubble">{m.text}</div>
                  </div>
                );
              })}

              {sending && (
                <div className="assistant-message-row assistant-message-assistant">
                  <img src={assistantAvatar} alt="Assistant avatar" className="assistant-avatar" />
                  <div className="assistant-message-bubble assistant-typing">Thinking…</div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            <form className="assistant-input-row" onSubmit={handleSubmit}>
              <input
                type="text"
                placeholder={placeholderByMode(assistantMode)}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" disabled={sending || !input.trim()}>
                {sending ? "…" : <FiSend />}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
