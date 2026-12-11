/**
 * Server-side LLM access for Karma Guru.
 *
 * Primary provider: OpenRouter free models that accept image input.
 * The key is read ONLY here (Next.js route handler) — it is never sent
 * to the browser. If the first free model is busy, rate-limited or has
 * been retired, the next one in the chain is tried automatically.
 */

export type LlmContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type LlmMessage = {
  role: "system" | "user" | "assistant";
  content: string | LlmContentPart[];
};

/**
 * Free OpenRouter models that accept images (verified against the
 * OpenRouter catalogue, Dec 2026):
 * - openrouter/free          — router, picks a free image-capable model per request
 * - nvidia/...super-vl:free  — vision-language model, 1M context
 * - google/gemma-4-31b-it:free / 26b — multimodal, 262K context
 * Free-tier limits apply (~20 req/min, 50/day per account without credits),
 * which is why this is a chain, not a single hard-coded model.
 */
export const FREE_VISION_MODELS = [
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
  // Router last: it may pick a reasoning-heavy free model that spends its
  // output budget on hidden reasoning, so direct vision models go first.
  "openrouter/free",
] as const;

type LlmConfig = {
  apiKey: string;
  baseUrl: string;
  models: string[];
  isOpenRouter: boolean;
};

export function getLlmConfig(): LlmConfig | null {
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    const forced = process.env.OPENROUTER_MODEL?.trim();
    return {
      apiKey: openRouterKey,
      baseUrl: "https://openrouter.ai/api/v1",
      models: forced ? [forced] : [...FREE_VISION_MODELS],
      isOpenRouter: true,
    };
  }

  // Legacy generic OpenAI-compatible provider (Groq / OpenAI / Ollama …).
  const legacyKey = process.env.GURU_LLM_API_KEY?.trim();
  if (legacyKey) {
    const baseUrl = (
      process.env.GURU_LLM_BASE_URL || "https://api.openai.com/v1"
    ).replace(/\/$/, "");
    const defaultModel = baseUrl.includes("groq.com")
      ? "llama-3.3-70b-versatile"
      : baseUrl.includes("openrouter.ai")
        ? "openrouter/free"
        : "gpt-4o-mini";
    return {
      apiKey: legacyKey,
      baseUrl,
      models: [process.env.GURU_LLM_MODEL?.trim() || defaultModel],
      isOpenRouter: baseUrl.includes("openrouter.ai"),
    };
  }

  return null;
}

const RETRYABLE_STATUS = new Set([408, 409, 425, 429, 500, 502, 503, 504]);

export async function fetchChatCompletion(
  config: LlmConfig,
  messages: LlmMessage[],
  timeoutMs = 45_000,
): Promise<Response> {
  let lastError: unknown = null;

  for (const model of config.models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const upstream = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
          ...(config.isOpenRouter
            ? {
                "HTTP-Referer":
                  process.env.OPENROUTER_HTTP_REFERER || "http://localhost:3100",
                "X-Title": "KarmaChakra — Karma Guru",
              }
            : {}),
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: true,
          temperature: 0.6,
          // Generous budget: some free reasoning models spend part of it
          // on hidden reasoning before producing the visible reply.
          max_tokens: 1200,
          messages,
          // Keep reasoning detail out of the reply path on OpenRouter;
          // unsupported models simply ignore this. Visible answer text
          // is all the UI ever shows.
          ...(config.isOpenRouter ? { reasoning: { exclude: true } } : {}),
        }),
      });
      clearTimeout(timer);

      if (upstream.ok && upstream.body) {
        return upstream;
      }

      // Consume the body so the connection is released, then try the
      // next free model when this one is unavailable / rate-limited.
      const detail = await upstream.text().catch(() => "");
      console.error(
        `Karma Guru LLM model ${model} failed`,
        upstream.status,
        detail.slice(0, 300),
      );
      lastError = new Error(`LLM ${model} responded ${upstream.status}`);
      if (!RETRYABLE_STATUS.has(upstream.status) && upstream.status !== 404) {
        break;
      }
    } catch (error) {
      clearTimeout(timer);
      console.error(`Karma Guru LLM model ${model} error`, error);
      lastError = error;
    }
  }

  throw lastError ?? new Error("LLM request failed");
}

/** Extract readable text from an OpenAI-compatible delta/content value. */
export function extractTextChunk(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (part && typeof part === "object" && "text" in part) {
          const text = (part as { text?: unknown }).text;
          return typeof text === "string" ? text : "";
        }
        return "";
      })
      .join("");
  }
  return "";
}
