import type { NextRequest } from "next/server";
import {
  buildUserContext,
  getChatUser,
  type GuruUserContext,
} from "@/lib/chatbot/buildUserContext";
import { buildFallbackReply } from "@/lib/chatbot/fallback";
import { PLATFORM_KNOWLEDGE } from "@/lib/chatbot/knowledge";
import { buildSystemPrompt } from "@/lib/chatbot/systemPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "assistant"; content: string };

const MAX_MESSAGES = 10;
const MAX_CHARS = 500;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60_000;
const CONTEXT_TTL_MS = 20_000;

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
function sseToText(body: ReadableStream<Uint8Array>): Response {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          controller.close();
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
            controller.close();
            return;
          }

          try {
            const json = JSON.parse(payload);
            const token = json?.choices?.[0]?.delta?.content;
            if (typeof token === "string" && token.length > 0) {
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

  const messages: ChatMessage[] = [];

  for (const item of body.messages.slice(-MAX_MESSAGES)) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;

    if (role !== "user" && role !== "assistant") continue;
    if (typeof content !== "string") continue;

    const trimmed = content.trim();
    if (!trimmed) continue;
    if (trimmed.length > MAX_CHARS) {
      return textResponse(
        `Please keep each message under ${MAX_CHARS} characters.`,
        400,
      );
    }

    messages.push({ role, content: trimmed });
  }

  if (!messages.some((message) => message.role === "user")) {
    return textResponse("Please send a message.", 400);
  }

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
  const systemPrompt = buildSystemPrompt({
    platformKnowledge: PLATFORM_KNOWLEDGE,
    userContext: context?.text ?? "none",
    authStatus,
    currentDate,
  });

  const lastUserMessage =
    [...messages].reverse().find((message) => message.role === "user")?.content ?? "";

  const apiKey =
    process.env.GURU_LLM_API_KEY || process.env.OPENAI_API_KEY || "";
  const baseUrl = (
    process.env.GURU_LLM_BASE_URL || "https://api.openai.com/v1"
  ).replace(/\/$/, "");
  // Pick a sane default per provider when GURU_LLM_MODEL is not set
  // (e.g. the OpenAI default model does not exist on Groq).
  const defaultModel = baseUrl.includes("groq.com")
    ? "llama-3.3-70b-versatile"
    : "gpt-4o-mini";
  const model = process.env.GURU_LLM_MODEL || defaultModel;

  if (!apiKey) {
    return streamText(buildFallbackReply(lastUserMessage, context));
  }

  try {
    const upstreamController = new AbortController();
    const upstreamTimer = setTimeout(() => upstreamController.abort(), 30_000);
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: upstreamController.signal,
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.65,
        max_tokens: 400,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
      }),
    });
    clearTimeout(upstreamTimer);

    if (!upstream.ok || !upstream.body) {
      console.error("Karma Guru LLM failed", upstream.status);
      return streamText(buildFallbackReply(lastUserMessage, context));
    }

    if ((upstream.headers.get("content-type") || "").includes("application/json")) {
      const data = await upstream.json().catch(() => null);
      const text = data?.choices?.[0]?.message?.content;
      if (typeof text === "string" && text.trim()) {
        return streamText(text);
      }
      return streamText(buildFallbackReply(lastUserMessage, context));
    }

    return sseToText(upstream.body);
  } catch (error) {
    console.error("Karma Guru LLM error", error);
    return streamText(buildFallbackReply(lastUserMessage, context));
  }
}
