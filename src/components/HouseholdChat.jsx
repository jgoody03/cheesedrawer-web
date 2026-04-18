// src/components/HouseholdChat.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { FiSend, FiTrash2, FiUsers } from "react-icons/fi";

function chatClearKey(householdId, uid) {
  return `cd_householdchat_clearedAt_${householdId || "none"}_${uid || "anon"}`;
}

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
  } catch {}
}

// Stable-ish color per sender uid
function colorFromUid(uid = "") {
  let h = 0;
  for (let i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  return {
    border: `hsl(${hue} 70% 40%)`,
    bg: `hsl(${hue} 85% 94%)`,
  };
}

export default function HouseholdChat({
  user,
  householdId,
  loadingHousehold,
  // If true: don't render the internal title/subtitle/join UI (Dashboard already has it)
  embedded = false,
}) {
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);

  const canChat = !!user && !!householdId && !loadingHousehold;

  const myUid = user?.uid || "";
  const myName = useMemo(
    () => user?.displayName || user?.email?.split("@")[0] || "Me",
    [user]
  );

  // Per-user local “clear for me”
  const [clearedAtMs, setClearedAtMs] = useState(() => {
    const raw = safeReadLS(chatClearKey(householdId, myUid));
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) ? n : 0;
  });

  useEffect(() => {
    const raw = safeReadLS(chatClearKey(householdId, myUid));
    const n = raw ? Number(raw) : 0;
    setClearedAtMs(Number.isFinite(n) ? n : 0);
  }, [householdId, myUid]);

  // Live messages
  useEffect(() => {
    if (!canChat) {
      setMessages([]);
      setLoadingMsgs(false);
      return;
    }

    setLoadingMsgs(true);
    const msgsRef = collection(db, "households", householdId, "messages");
    const q = query(msgsRef, orderBy("createdAt", "asc"), limit(300));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setMessages(items);
        setLoadingMsgs(false);
      },
      (err) => {
        console.error("HouseholdChat listener error:", err);
        setLoadingMsgs(false);
      }
    );

    return () => unsub();
  }, [canChat, householdId]);

  const visibleMessages = useMemo(() => {
    if (!clearedAtMs) return messages;
    return messages.filter((m) => {
      const d =
        m.createdAt?.toDate
          ? m.createdAt.toDate()
          : m.createdAt instanceof Date
            ? m.createdAt
            : null;

      if (!d) return true; // don't accidentally hide
      return d.getTime() > clearedAtMs;
    });
  }, [messages, clearedAtMs]);

  useEffect(() => {
    if (!canChat) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [canChat, visibleMessages.length]);

  async function sendMessage(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !canChat) return;

    setSending(true);
    try {
      await addDoc(collection(db, "households", householdId, "messages"), {
        text: trimmed,
        senderUid: myUid,
        senderName: myName,
        createdAt: serverTimestamp(),
      });
      setText("");
    } catch (err) {
      console.error("Send message error:", err);
      alert("Couldn’t send that message. (Permissions or network.)");
    } finally {
      setSending(false);
    }
  }

  function clearForMe() {
    if (!canChat) return;
    const ok = window.confirm(
      "Clear this chat on your side only? (It won’t delete messages for anyone else.)"
    );
    if (!ok) return;

    const now = Date.now();
    safeWriteLS(chatClearKey(householdId, myUid), String(now));
    setClearedAtMs(now);
  }

  // When embedded, Dashboard handles the “Join household” UI,
  // so here we just show a small helper line if they can't chat.
  const embeddedCantChatHint =
    !canChat && embedded ? (
      <div className="hc-muted" style={{ padding: "6px 2px" }}>
        Connect to a household to start chatting.
      </div>
    ) : null;

  return (
    <div className="hc-wrap">
      {/* Internal header only when NOT embedded */}
      {!embedded && (
        <div className="hc-header">
          <div className="hc-title">
            <span className="hc-icon" aria-hidden="true">
              <FiUsers />
            </span>
            <div>
              <div className="hc-title-text">Household Chat</div>
              <div className="hc-subtitle">
                {canChat
                  ? "Shared messages for your household."
                  : "Join a household to start chatting."}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="hc-clear-btn"
            onClick={clearForMe}
            disabled={!canChat || visibleMessages.length === 0}
            title="Clear chat for me"
          >
            <FiTrash2 />
            <span>Clear for me</span>
          </button>
        </div>
      )}

      {/* When embedded, keep the clear button but without repeating the title */}
      {embedded && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            className="hc-clear-btn"
            onClick={clearForMe}
            disabled={!canChat || visibleMessages.length === 0}
            title="Clear chat for me"
          >
            <FiTrash2 />
            <span>Clear for me</span>
          </button>
        </div>
      )}

      {embeddedCantChatHint}

      <div className="hc-messages" role="log" aria-label="Household messages">
        {loadingMsgs && <div className="hc-muted">Loading chat…</div>}

        {!loadingMsgs && visibleMessages.length === 0 && (
          <div className="hc-muted">
            {canChat ? "No messages here yet. Say hi 🙂" : "Not connected yet."}
          </div>
        )}

        {visibleMessages.map((m) => {
          const sender = m.senderUid || m.uid || "";
          const mine = sender === myUid;
          const c = colorFromUid(sender);

          return (
            <div
              key={m.id}
              className={"hc-msg " + (mine ? "hc-msg--mine" : "hc-msg--theirs")}
              style={{
                ["--bubble-bg"]: c.bg,
                ["--bubble-border"]: c.border,
              }}
            >
              {!mine && <div className="hc-msg-name">{m.senderName || "Household"}</div>}
              <div className="hc-bubble">{m.text}</div>
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      <form className="hc-input-row" onSubmit={sendMessage}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={canChat ? "Type a message…" : "Join a household to chat…"}
          disabled={!canChat || sending}
        />
        <button type="submit" disabled={!canChat || sending || !text.trim()}>
          {sending ? "…" : <FiSend />}
          <span className="hc-send-label">Send</span>
        </button>
      </form>
    </div>
  );
}
