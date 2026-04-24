import { useEffect, useMemo, useRef, useState } from "react";
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useSearchParams,
} from "react-router-dom";
import { FiArrowLeft, FiRefreshCw, FiSend } from "react-icons/fi";
import { httpsCallable } from "firebase/functions";
import { auth, functions } from "../firebase";
import { APP_CONFIG } from "../config/appConfig";
import { getAppConfigForEmail } from "../utils/appIdentity";

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getActiveApp(location, user, searchParams) {
  const appFromQuery = searchParams.get("app");

  if (appFromQuery === "bloomboard") return APP_CONFIG.bloomboard;
  if (appFromQuery === "northline") return APP_CONFIG.northline;
  if (appFromQuery === "cheesedrawer") return APP_CONFIG.cheesedrawer;

  if (location.pathname.startsWith("/northline")) return APP_CONFIG.northline;
  if (location.pathname.startsWith("/bloomboard")) return APP_CONFIG.bloomboard;

  return getAppConfigForEmail(user?.email) || APP_CONFIG.cheesedrawer;
}

function getChatStorageKey(appKey) {
  return `ask_anything_chat_${appKey}_v1`;
}

function getGreeting(appKey) {
  if (appKey === "bloomboard") {
    return "What’s up Soph? Ask me anything. School, Jack, random life stuff, ideas, plans, chaos… all fair game.";
  }
  if (appKey === "northline") {
    return "Yo Tripp. What’s the move? Ask about golf, culinary school, music, plans, or whatever’s on your mind.";
  }
  return "Hey 🙂 Ask me anything. Plans, ideas, groceries, home stuff, or whatever you need.";
}

function getSubtitle(appKey) {
  if (appKey === "bloomboard") {
    return "A place for questions, school prep, ideas, pets, and everyday chaos control.";
  }
  if (appKey === "northline") {
    return "Questions, strategy, next moves, music, golf, school, and whatever else.";
  }
  return "Questions, planning, ideas, and everyday help.";
}

function getPlaceholder(appKey) {
  if (appKey === "bloomboard") {
    return "Ask anything… school, Jack, PBSC, life, weird ideas, all of it";
  }
  if (appKey === "northline") {
    return "Ask anything… golf, culinary school, music, plans, whatever";
  }
  return "Ask anything…";
}

function getQuickPrompts(appKey) {
  if (appKey === "bloomboard") {
    return [
      "Help me plan my week",
      "Give me ideas for Jack",
      "What should I get ready for college?",
      "Help me feel less overwhelmed",
    ];
  }
  if (appKey === "northline") {
    return [
      "How should I track my golf progress?",
      "Give me culinary school prep ideas",
      "Help me lock in my day",
      "What should I focus on this week?",
    ];
  }
  return [
    "Help me plan tonight",
    "What should I cook?",
    "Organize my week",
    "What am I forgetting?",
  ];
}

function getTitle(appKey) {
  if (appKey === "bloomboard") return "Ask DriftLizrd";
  if (appKey === "northline") return "Ask Northline";
  return "Ask Anything";
}

function safeReadChat(key, fallbackMessage) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [{ id: createId(), role: "assistant", text: fallbackMessage }];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) {
      return [{ id: createId(), role: "assistant", text: fallbackMessage }];
    }
    return parsed;
  } catch {
    return [{ id: createId(), role: "assistant", text: fallbackMessage }];
  }
}

export default function AskAnything() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const outletContext = useOutletContext() || {};
  const user = outletContext.user || auth.currentUser || null;

  const activeApp = useMemo(
    () => getActiveApp(location, user, searchParams),
    [location, user, searchParams]
  );

  const storageKey = useMemo(() => getChatStorageKey(activeApp.key), [activeApp.key]);
  const greeting = useMemo(() => getGreeting(activeApp.key), [activeApp.key]);
  const quickPrompts = useMemo(() => getQuickPrompts(activeApp.key), [activeApp.key]);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState(() => safeReadChat(storageKey, greeting));

  const bottomRef = useRef(null);

  useEffect(() => {
    setMessages(safeReadChat(storageKey, greeting));
  }, [storageKey, greeting]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore
    }
  }, [messages, storageKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  function pushMessage(role, text) {
    setMessages((prev) => [...prev, { id: createId(), role, text }].slice(-40));
  }

  function resetChat() {
    setMessages([{ id: createId(), role: "assistant", text: greeting }]);
  }

  async function sendMessage(text) {
    const userText = text.trim();
    if (!userText) return;

    pushMessage("user", userText);
    setInput("");
    setSending(true);

    try {
      const askAssistant = httpsCallable(functions, "cheeseDrawerAssistant");

      const result = await askAssistant({
        userUid: user?.uid || null,
        message: userText,
        mode: "general",
        context: {
          appKey: activeApp.key,
          appName: activeApp.appName,
          path: location.pathname,
        },
      });

      const replyText =
        result?.data?.reply ||
        "I’m here, but I didn’t get a clean reply back that time. Try again.";

      pushMessage("assistant", replyText);
    } catch (err) {
      console.error("AskAnything error:", err);
      pushMessage(
        "assistant",
        "I hit a small glitch trying to answer that. Try again in a sec."
      );
    } finally {
      setSending(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await sendMessage(input);
  }

  return (
    <div className={`dashboard-page family-dashboard ${activeApp.themeClass}`} style={{ padding: 24 }}>
      <section className="cd-card family-hero-card" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <div>
              <div className="family-app-kicker">{activeApp.appName}</div>
              <h1 className="family-app-title" style={{ marginTop: 0 }}>
                {getTitle(activeApp.key)}
              </h1>
              <p className="family-app-subtitle">{getSubtitle(activeApp.key)}</p>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className="cd-btn"
                onClick={() => navigate(activeApp.homePath)}
              >
                <FiArrowLeft />
                <span>Back</span>
              </button>
              <button type="button" className="cd-btn" onClick={resetChat}>
                <FiRefreshCw />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard-card cd-card" style={{ marginTop: 12 }}>
        <div className="cd-card-pad">
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              marginBottom: 14,
            }}
          >
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="cd-btn"
                onClick={() => sendMessage(prompt)}
                disabled={sending}
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="assistant-messages" style={{ minHeight: 320, maxHeight: "56vh" }}>
            {messages.map((m) => (
              <div key={m.id} className={`assistant-message-row assistant-message-${m.role}`}>
                <div className="assistant-message-bubble">{m.text}</div>
              </div>
            ))}

            {sending && (
              <div className="assistant-message-row assistant-message-assistant">
                <div className="assistant-message-bubble">Thinking…</div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form className="assistant-input-row" onSubmit={handleSubmit} style={{ marginTop: 12 }}>
            <input
              type="text"
              placeholder={getPlaceholder(activeApp.key)}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" disabled={sending || !input.trim()}>
              {sending ? "…" : <FiSend />}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}