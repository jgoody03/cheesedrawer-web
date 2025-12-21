/****************************************************************************************
 * CheeseDrawer Cloud Functions
 * - Web Push Notifications
 * - OpenAI-powered Assistant
 ****************************************************************************************/

import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import webpush, { PushSubscription } from "web-push";
import OpenAI from "openai";
import { defineSecret } from "firebase-functions/params";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { logger } from "firebase-functions/v2";

/****************************************************************************************
 * Firebase Admin Initialization
 ****************************************************************************************/
if (!admin.apps.length) {
  admin.initializeApp();
}

/****************************************************************************************
 * VAPID Keys for Web Push
 ****************************************************************************************/
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY as string | undefined;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY as string | undefined;

if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.warn("⚠️ VAPID keys are not set in environment variables.");
} else {
  webpush.setVapidDetails("mailto:you@example.com", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

/****************************************************************************************
 * OpenAI Secret (Firebase Functions v2/v7+)
 ****************************************************************************************/
const OPENAI_API_KEY = defineSecret("OPENAI_API_KEY");

/****************************************************************************************
 * Shared Interfaces
 ****************************************************************************************/
interface PushPayload {
  title?: string;
  body?: string;
  data?: {
    url?: string;
    [key: string]: any;
  };
}

/****************************************************************************************
 * Constants
 ****************************************************************************************/

// Nicole's real UID (used as default push target)
const NICOLE_UID = "28zZeQ6GZvZ5pTBoYXmrPhzINT13";

/****************************************************************************************
 * Function: sendCheeseDrawerPush
 * Description: Sends a push notification to Nicole (or specified UID)
 ****************************************************************************************/
export const sendCheeseDrawerPush = functions.https.onCall(async (data: any) => {
  const payloadData = data || {};
  console.log("sendCheeseDrawerPush invoked with data:", payloadData);

  // Default is Nicole unless overridden
  const uid = payloadData.uid || NICOLE_UID;
  console.log("Resolved uid:", uid);

  if (!uid) {
    throw new functions.https.HttpsError(
      "failed-precondition",
      "No uid available to send a notification."
    );
  }

  // Load subscription from Firestore
  const subSnap = await admin.firestore().doc(`users/${uid}/meta/pushSubscription`).get();

  if (!subSnap.exists) {
    throw new functions.https.HttpsError(
      "not-found",
      `No push subscription found for user ${uid}.`
    );
  }

  const { subscription } = subSnap.data() as { subscription: PushSubscription };

  // Normalized payload
  const incoming =
    payloadData && typeof payloadData.payload === "object"
      ? payloadData.payload
      : payloadData;

  const title =
    typeof incoming.title === "string" && incoming.title.trim()
      ? incoming.title.trim()
      : "CheeseDrawer";

  const body =
    typeof incoming.messageText === "string" && incoming.messageText.trim()
      ? incoming.messageText.trim()
      : typeof incoming.body === "string" && incoming.body.trim()
      ? incoming.body.trim()
      : "A little nudge from your drawer. 🧀";

  const url =
    typeof incoming.url === "string" && incoming.url.trim()
      ? incoming.url.trim()
      : incoming.data?.url?.trim()
      ? incoming.data.url.trim()
      : "/";

  const pushPayload: PushPayload = {
    title,
    body,
    data: { url },
  };

  console.log("Final payload in sendCheeseDrawerPush:", pushPayload);

  try {
    await webpush.sendNotification(subscription, JSON.stringify(pushPayload));
    return { success: true };
  } catch (err) {
    console.error("Error sending web push:", err);
    throw new functions.https.HttpsError("internal", "Failed to send push notification.");
  }
});

/****************************************************************************************
 * Function: cheeseDrawerAssistant
 * Description: Cozy OpenAI-powered conversational helper
 ****************************************************************************************/

type AssistantMode = "cozy" | "sassy" | "roast";

function clampMode(mode: any): AssistantMode {
  return mode === "sassy" || mode === "roast" ? mode : "cozy";
}

function looksStressed(text: string): boolean {
  const t = (text || "").toLowerCase();
  return [
    "stressed",
    "overwhelmed",
    "anxious",
    "panic",
    "panicking",
    "depressed",
    "sad",
    "burnt out",
    "burned out",
    "i can't",
    "cant do this",
    "too much",
    "freaking out",
    "spiraling",
    "help me",
  ].some((k) => t.includes(k));
}

export const cheeseDrawerAssistant = onCall(
  {
    region: "us-central1",
    secrets: [OPENAI_API_KEY],
    cors: true,
  },
  async (request) => {
    const requestId =
      (globalThis as any).crypto?.randomUUID?.() ||
      `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    try {
      const apiKey = OPENAI_API_KEY.value();
      logger.info("OpenAI key loaded", { requestId, keyPrefix: apiKey?.slice(0, 3) });

      if (!apiKey) {
        logger.error("OPENAI_API_KEY secret not available at runtime", { requestId });
        throw new HttpsError("failed-precondition", "OpenAI API key is not configured.", {
          requestId,
        });
      }

      const data = request.data || {};
      const { userUid, message, context: liteContext, mode } = data;

      if (!message || typeof message !== "string") {
        throw new HttpsError("invalid-argument", "A message string is required.", {
          requestId,
        });
      }

      // ✅ clamp + safety override
      let toneMode: AssistantMode = clampMode(mode);
      if (toneMode === "roast" && looksStressed(message)) {
        toneMode = "cozy";
      }

      const openTasksCount =
        typeof liteContext?.openTasksCount === "number"
          ? liteContext.openTasksCount
          : "unknown";

      const eventsCount =
        typeof liteContext?.eventsCount === "number" ? liteContext.eventsCount : "unknown";

      const groceriesCount =
        typeof liteContext?.groceriesCount === "number"
          ? liteContext.groceriesCount
          : "unknown";

      const basePrompt = `
You are CheeseDrawer's Magic Assistant.

You can answer anything: app help (tasks/groceries/plans) OR random curiosity (like time zones, quick facts, etc).
If you're unsure, say so casually and ask a follow-up.
Never mention being an AI unless directly asked.

Critical rule:
- For app data (tasks/events/groceries), never invent specific items. You can only reference the counts provided.
`.trim();

      const cozy = `
Tone:
- Casual, friendly, and natural — like talking to a friend.
- Short responses (1–4 sentences).
- Use contractions ("you're", "we'll", "that's").
- Light humor is okay, not corny.
- No corporate language. No lectures.
`.trim();

      const sassy = `
Tone:
- Friendly and playful, slightly sassy.
- Short responses (1–3 sentences).
- Gentle teasing is okay, never mean.
- Keep it helpful first, funny second.
`.trim();

      const roast = `
Tone:
- Roast-me mode: playful roasting, NEVER cruel.
- Keep it brief, then helpful.
- No insults about appearance, identity, or anything personal.
- If the user seems stressed, immediately switch back to comforting.
`.trim();

      const systemPrompt = `
${basePrompt}

${toneMode === "roast" ? roast : toneMode === "sassy" ? sassy : cozy}

You may softly reference:
- Open tasks count
- Events count
- Groceries count

Never invent specific items or details unless provided.
`.trim();

      const userContextString = `
Light context:
- Open tasks: ${openTasksCount}
- Events: ${eventsCount}
- Groceries items: ${groceriesCount}
      `.trim();

      const userPrompt = `
${userContextString}

User says:
"${message}"
      `.trim();

      logger.info("cheeseDrawerAssistant called", {
        requestId,
        toneMode,
        uid: request.auth?.uid ?? null,
        email: request.auth?.token?.email ?? null,
        userUid: userUid ?? null,
      });

      const openai = new OpenAI({ apiKey });

      const response = await openai.responses.create({
        model: "gpt-4.1-mini",
        input: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      });

      const rawOutputText = (response as any).output_text;
      const reply =
        typeof rawOutputText === "string" && rawOutputText.trim()
          ? rawOutputText.trim()
          : "Hey — I’m here. What do you wanna figure out?";

      return { reply, requestId, toneMode };
    } catch (err: any) {
      const status = err?.status ?? err?.response?.status ?? null;
      const body = err?.response?.data ?? err?.body ?? err?.error ?? null;

      logger.error("cheeseDrawerAssistant failed", {
        requestId,
        status,
        name: err?.name,
        message: err?.message,
        body,
        stack: err?.stack,
        openaiRequestId: err?.requestID ?? null,
        openaiCode: err?.code ?? body?.code ?? null,
      });

      const code =
        status === 400
          ? "invalid-argument"
          : status === 401
          ? "unauthenticated"
          : status === 403
          ? "permission-denied"
          : status === 404
          ? "not-found"
          : status === 429
          ? "resource-exhausted"
          : status && status >= 500
          ? "unavailable"
          : "internal";

      throw new HttpsError(code, "cheeseDrawerAssistant failed", {
        requestId,
        status,
        openaiCode: err?.code ?? body?.code ?? null,
        message: err?.message ?? "Unknown error",
      });
    }
  }
);
