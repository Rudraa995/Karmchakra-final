import type { NextRequest } from "next/server";
import {
  buildUserContext,
  getChatUser,
  type GuruUserContext,
} from "@/lib/chatbot/buildUserContext";
import { buildFallbackReply } from "@/lib/chatbot/fallback";
import { PLATFORM_KNOWLEDGE } from "@/lib/chatbot/knowledge";
import {
  extractTextChunk,
  fetchChatCompletion,
  getLlmConfig,
  type LlmContentPart,
  type LlmMessage,
} from "@/lib/chatbot/openrouter";
import { buildSystemPrompt } from "@/lib/chatbot/systemPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MESSAGES = 10;
const MAX_CHARS = 500;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60_000;
const CONTEXT_TTL_MS = 20_000;

/** Max decoded size of one attached photo (client already resizes it). */
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const IMAGE_DATA_URL =
  /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const contextCache = new Map<number, { at: number; context: GuruUserContext }>();

function allowRequest(key: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }

  if (bucket.count >= RATE_LIMIT) return false;
  bucket.count += 1;
  return true;
}

function textResponse(text: string, status = 200): Response {
  return new Response(text, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function streamText(text: string): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** Convert OpenAI-compatible SSE chunks into a plain text stream. */
function sseToText(
  body: ReadableStream<Uint8Array>,
  fallbackText?: string,
): Response {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let emitted = false;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const close = () => {
        if (closed) return;
        closed = true;
        // Some free reasoning models can spend their whole output budget
        // on hidden reasoning and stream no visible text at all. Never
        // leave the user with an empty bubble in that case.
        if (!emitted && fallbackText) {
          controller.enqueue(new TextEncoder().encode(fallbackText));
        }
        controller.close();
      };

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          close();
          return;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;

          const payload = trimmed.slice(5).trim();
          if (!payload) continue;
          if (payload === "[DONE]") {
            close();
            return;
          }

          try {
            const json = JSON.parse(payload);
            // Visible answer text only — reasoning/thinking fields from
            // some free models are deliberately not shown to the user.
            const token =
              extractTextChunk(json?.choices?.[0]?.delta?.content) ||
              extractTextChunk(json?.choices?.[0]?.message?.content);
            if (token.length > 0) {
              emitted = true;
              controller.enqueue(new TextEncoder().encode(token));
            }
          } catch {
            // Ignore malformed provider chunks.
          }
        }
      }
    },
    cancel() {
      void reader.cancel();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

type ParsedTurn = {
  role: "user" | "assistant";
  text: string;
  imageUrl: string | null;
};

/**
 * Normalise one incoming message. Accepts the legacy plain-string form
 * and the vision parts form:
 *   [{type:"text",text}, {type:"image_url",image_url:{url}}]
 * Returns an error string when the payload must be rejected.
 */
function parseTurn(item: unknown): ParsedTurn | string | null {
  if (!item || typeof item !== "object") return null;
  const role = (item as { role?: unknown }).role;
  const content = (item as { content?: unknown }).content;
  if (role !== "user" && role !== "assistant") return null;

  if (typeof content === "string") {
    const text = content.trim();
    if (!text) return null;
    // Only enforce the length limit on user input; assistant replies may be longer.
    if (role === "user" && text.length > MAX_CHARS) {
      return `Please keep each message under ${MAX_CHARS} characters.`;
    }
    return { role, text: text.slice(0, 4000), imageUrl: null };
  }

  if (Array.isArray(content)) {
    let text = "";
    let imageUrl: string | null = null;

    for (const part of content) {
      if (!part || typeof part !== "object") continue;
      const type = (part as { type?: unknown }).type;

      if (type === "text") {
        const partText = (part as { text?: unknown }).text;
        if (typeof partText === "string") text += partText;
      } else if (type === "image_url") {
        if (role !== "user") continue;
        const url = (part as { image_url?: { url?: unknown } }).image_url?.url;
        if (typeof url !== "string") continue;
        const match = IMAGE_DATA_URL.exec(url.trim());
        if (!match) {
          return "Photo JPG, PNG ya WebP format ma hovu joiye. Please try again.";
        }
        const decodedBytes = Math.floor((match[2].replace(/\s/g, "").length * 3) / 4);
        if (decodedBytes > MAX_IMAGE_BYTES) {
          return "Photo thodu moto chhe. Please a smaller photo attach karo.";
        }
        imageUrl = url.trim();
      }
    }

    text = text.trim();
    if (role === "user" && text.length > MAX_CHARS) {
      return `Please keep each message under ${MAX_CHARS} characters.`;
    }
    if (!text && !imageUrl) return null;
    return { role, text, imageUrl };
  }

  return null;
}

export async function POST(request: NextRequest) {
  let body: { messages?: unknown };

  try {
    body = await request.json();
  } catch {
    return textResponse("Invalid request.", 400);
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return textResponse("Please send a message.", 400);
  }

  const turns: ParsedTurn[] = [];
  for (const item of body.messages.slice(-MAX_MESSAGES)) {
    const parsed = parseTurn(item);
    if (typeof parsed === "string") {
      return textResponse(parsed, 400);
    }
    if (parsed) turns.push(parsed);
  }

  if (!turns.some((turn) => turn.role === "user")) {
    return textResponse("Please send a message.", 400);
  }

  // Only the latest user photo is forwarded to the model; earlier photos
  // are replaced by a short note so they still make sense in context
  // without spending free-tier quota on the same image repeatedly.
  const lastUserIndex = turns.map((t) => t.role).lastIndexOf("user");
  const hasImage = Boolean(turns[lastUserIndex]?.imageUrl);

  const messages: LlmMessage[] = turns.map((turn, index) => {
    if (turn.role === "user" && turn.imageUrl && index === lastUserIndex) {
      const parts: LlmContentPart[] = [];
      parts.push({
        type: "text",
        text:
          turn.text ||
          "Please review this photo for my KarmChakra submission: what does it show, which karma does it match, and how can I improve it if needed?",
      });
      parts.push({ type: "image_url", image_url: { url: turn.imageUrl } });
      return { role: "user", content: parts };
    }
    const note = turn.imageUrl ? " [shared a photo]" : "";
    return { role: turn.role, content: `${turn.text}${note}`.trim() };
  });

  // The userId comes only from the existing FastAPI session token.
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";

  const user = token ? await getChatUser(token) : null;

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  const rateKey = user ? `user:${user.id}` : `guest:${ip}`;

  if (!allowRequest(rateKey)) {
    return textResponse(
      "Thoda wait karo — thoda vadhu messages moklaya che. Aek minute pachhi try karo.",
      429,
    );
  }

  let context: GuruUserContext | null = null;
  if (user && token) {
    const cached = contextCache.get(user.id);
    if (cached && Date.now() - cached.at < CONTEXT_TTL_MS) {
      context = cached.context;
    } else {
      context = await buildUserContext(token, user);
      contextCache.set(user.id, { at: Date.now(), context });
    }
  }

  const authStatus = context ? "LOGGED_IN" : "GUEST";
  const currentDate = new Date().toISOString().slice(0, 10);

  const lastUserMessage =
    [...turns].reverse().find((turn) => turn.role === "user")?.text ?? "";

  // Detect the language of the user's latest message so the model is told
  // explicitly which language to reply in (free models often ignore the
  // softer instruction inside the system prompt).
  const hasDevanagari = /[\\u0900-\\u097F]/.test(lastUserMessage);
  const hinglishWords = /\\b(mera|meri|mere|kaise|kya|hai|hain|hoon|nahi|nhi|karo|karna|batao|bata|aap|tum|tu|aur|yaar|bhai|dost|chahiye|kitna|kitni|level|karma|mudra)\\b/i;
  const detectedLanguage = hasDevanagari
    ? "Hindi (Devanagari script)"
    : hinglishWords.test(lastUserMessage)
      ? "Hindi (Devanagari script)"
      : "English";

  const systemPrompt = buildSystemPrompt({
    platformKnowledge: PLATFORM_KNOWLEDGE,
    userContext: context?.text ?? "none",
    authStatus,
    currentDate,
    hasImage,
  }) + `\n\n=== MANDATORY LANGUAGE FOR THIS REPLY ===\nThe user's latest message is in ${detectedLanguage}. You MUST reply entirely in ${detectedLanguage}. Do NOT switch languages. If the user wrote in English, reply in English only. If the user wrote in Hindi or Hinglish, reply in Hindi (Devanagari) only.`;

  const config = getLlmConfig();
  if (!config) {
    return streamText(buildFallbackReply(lastUserMessage, context, hasImage));
  }

  try {
    const upstream = await fetchChatCompletion(config, [
      { role: "system", content: systemPrompt },
      ...messages,
    ]);

    if ((upstream.headers.get("content-type") || "").includes("application/json")) {
      const data = await upstream.json().catch(() => null);
      const text = extractTextChunk(data?.choices?.[0]?.message?.content);
      if (text.trim()) {
        return streamText(text);
      }
      return streamText(buildFallbackReply(lastUserMessage, context, hasImage));
    }

    return sseToText(
      upstream.body!,
      buildFallbackReply(lastUserMessage, context, hasImage),
    );
  } catch (error) {
    console.error("Karma Guru LLM error", error);
    return streamText(buildFallbackReply(lastUserMessage, context, hasImage));
  }
}
