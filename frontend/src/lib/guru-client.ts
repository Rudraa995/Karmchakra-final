import { getToken } from "@/lib/api";

export type GuruChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function streamGuruReply(
  messages: GuruChatMessage[],
  onChunk: (chunk: string) => void,
): Promise<string> {
  const token = getToken();

  let response: Response;

  try {
    response = await fetch("/api/guru/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/plain",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        messages: messages.slice(-10),
      }),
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
