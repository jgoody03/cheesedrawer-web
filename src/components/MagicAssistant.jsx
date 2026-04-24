import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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

function getBranding(pathname) {
  if (pathname.startsWith("/bloomboard")) {
    return {
      title: "DriftLizrd Helper",
      subtitle: "What’s up Soph? School, Jack, plans, chaos, whatever.",
    };
  }

  if (pathname.startsWith("/northline")) {
    return {
      title: "Northline Helper",
      subtitle: "Lock in. Questions, plans, golf, school, next move.",
    };
  }

  return {
    title: "CheeseDrawer Helper",
    subtitle: "Ask about tonight, your list, or what to do with what you have.",
  };
}

function seededGreeting(mode, pathname) {
  if (pathname.startsWith("/bloomboard")) {
    return "What’s up Soph? I’m here if you need help sorting through school, Jack, plans, or random life stuff.";
  }

  if (pathname.startsWith("/northline")) {
    return "Yo Tripp. What’s the move? I can help with golf, school, plans, and whatever else is on deck.";
  }

  if (mode === "roast") {
    return "Alright bestie. Talk to me. I will notice your 47 tabs.";
  }
  if (mode === "sassy") {
    return "Hey. I’m here. Give me the tea — lists, plans, groceries, chaos… whatever.";
  }
  return "Hey 🙂 What’s up? I can help with your lists, plans, groceries, or just a calmer game plan for today.";
}

function placeholderByMode(mode, pathname) {
  if (pathname.startsWith("/bloomboard")) {
    return "Ask about school, Jack, plans, PBSC, or anything else…";
  }
  if (pathname.startsWith("/northline")) {
    return "Ask about golf, culinary school, music, plans, whatever…";
  }
  if (mode === "roast") return "Ask me anything…";
  if (mode === "sassy") return "Ask about tonight, groceries, or how to make life less annoying…";
  return "Ask about tonight’s plans, groceries, or just how to slow down…";
}

function loadSavedChat() {
  const raw = safeReadLS(ASSISTANT_CHAT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.slice(-40);
  } catch {
    return null;
  }
}

export default function MagicAssistant({ user, context }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [assistantMode, setAssistantMode] = useState(() => getAssistantMode());

  const [messages, setMessages] = useState(() => {
    const saved = loadSavedChat();
    if (saved?.length) return saved;

    return [
      {
        id: createId(),
        role: "assistant",
        text: seededGreeting(getAssistantMode(), window.location?.pathname || "/"),
      },
    ];
  });

  const bottomRef = useRef(null);
  const modeChip = useMemo(() => modeLabel(assistantMode), [assistantMode]);
  const branding = useMemo(() => getBranding(location.pathname), [location.pathname]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [open, messages, sending]);

  useEffect(() => {
    safeWriteLS(ASSISTANT_CHAT_KEY, JSON.stringify(messages.slice(-40)));
  }, [messages]);

  useEffect(() => {
    function onStorage(e) {
      if (e.key === ASSISTANT_MODE_KEY) setAssistantMode(getAssistantMode());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function toggleOpen() {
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

    if (!user) {
      pushMessage("user", userText);
      pushMessage("assistant", "Log in first and I can help more.");
      setInput("");
      return;
    }

    pushMessage("user", userText);
    setInput("");
    setSending(true);

    try {
      const askAssistant = httpsCallable(functions, "cheeseDrawerAssistant");

      const result = await askAssistant({
        userUid: user.uid,
        message: userText,
        mode: assistantMode,
        context: {
          pathname: location.pathname,
          appHint: location.pathname.startsWith("/bloomboard")
            ? "bloomboard"
            : location.pathname.startsWith("/northline")
            ? "northline"
            : "cheesedrawer",
          openTasksCount: context?.openTasksCount ?? null,
          eventsCount: context?.eventsCount ?? null,
          groceriesCount: context?.groceriesCount ?? null,
        },
      });

      const replyText =
        result?.data?.reply ||
        "I’m here, but I didn’t get a clear reply back. Try again in a moment.";

      pushMessage("assistant", replyText);
    } catch (err) {
      console.error("Error talking to assistant:", err);
      pushMessage("assistant", "I hit a small glitch trying to answer that. Try again in a sec.");
    } finally {
      setSending(false);
    }
  }

  function clearChat() {
    const fresh = [
      {
        id: createId(),
        role: "assistant",
        text: seededGreeting(getAssistantMode(), location.pathname),
      },
    ];
    setMessages(fresh);
    safeWriteLS(ASSISTANT_CHAT_KEY, JSON.stringify(fresh));
  }

  return (
    <>
      <button
        type="button"
        className="assistant-fab"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleOpen();
        }}
        aria-label="Open helper"
      >
        <img src={assistantAvatar} alt="Open helper" className="assistant-fab-avatar" />
        <span className="assistant-fab-dot" />
      </button>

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
                    <span>{branding.title}</span>
                    <span
                      style={{
                        fontSize: "0.72rem",
                        padding: "0.12rem 0.45rem",
                        borderRadius: 999,
                        background: "rgba(79, 39, 125, 0.10)",
                        color: "#4f277d",
                        border: "1px solid rgba(79, 39, 125, 0.15)",
                      }}
                    >
                      {modeChip}
                    </span>
                  </div>
                  <div className="assistant-panel-subtitle">{branding.subtitle}</div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  type="button"
                  className="assistant-close-btn"
                  onClick={() => {
                    setOpen(false);
const targetApp = location.pathname.startsWith("/bloomboard")
  ? "bloomboard"
  : location.pathname.startsWith("/northline")
  ? "northline"
  : "cheesedrawer";

navigate(`/ai?app=${targetApp}`);                  }}
                  title="Open full chat"
                >
                  Full Chat
                </button>

                <button
                  type="button"
                  className="assistant-close-btn"
                  onClick={clearChat}
                  title="Clear chat"
                >
                  Reset
                </button>

                <button
                  type="button"
                  className="assistant-close-btn"
                  onClick={() => setOpen(false)}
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
                  <div key={m.id} className={`assistant-message-row assistant-message-${m.role}`}>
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
                placeholder={placeholderByMode(assistantMode, location.pathname)}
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