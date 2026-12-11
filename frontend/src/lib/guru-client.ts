import { getToken } from "@/lib/api";
import type { LlmContentPart } from "@/lib/chatbot/openrouter";

export type GuruChatMessage = {
  role: "user" | "assistant";
  content: string;
  /** JPEG data URL — only honoured on the latest user message. */
  imageUrl?: string;
};

type WireMessage = {
  role: "user" | "assistant";
  content: string | LlmContentPart[];
};

function toWireMessage(message: GuruChatMessage, withImage: boolean): WireMessage {
  if (withImage && message.imageUrl) {
    const parts: LlmContentPart[] = [];
    const text = message.content.trim();
    if (text) parts.push({ type: "text", text });
    parts.push({
      type: "image_url",
      image_url: { url: message.imageUrl },
    });
    return { role: message.role, content: parts };
  }
  return { role: message.role, content: message.content };
}

export async function streamGuruReply(
  messages: GuruChatMessage[],
  onChunk: (chunk: string) => void,
): Promise<string> {
  const token = getToken();

  // Only the most recent user photo is sent to the model. Earlier photos
  // stay in the visible conversation but are not re-sent (cost/quota).
  const lastUserIndex = messages.map((m) => m.role).lastIndexOf("user");
  const wire = messages
    .slice(-10)
    .map((message, index) => {
      // index is relative to the sliced array
      const absolute = messages.length - 10 + index;
      return toWireMessage(message, absolute === lastUserIndex);
    });

  let response: Response;
  try {
    response = await fetch("/api/guru/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/plain",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ messages: wire }),
    });
  } catch {
    throw new Error("Karma Guru saathe connection na thai shakyo. Please try again.");
  }

  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(
      message ||
        (response.status === 429
          ? "Thoda wait karo ane pachhi try karo."
          : "Karma Guru could not answer just now."),
    );
  }

  if (!response.body) {
    const text = await response.text();
    onChunk(text);
    return text;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    if (!chunk) continue;
    full += chunk;
    onChunk(chunk);
  }

  const tail = decoder.decode();
  if (tail) {
    full += tail;
    onChunk(tail);
  }

  return full;
}
