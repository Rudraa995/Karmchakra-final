"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { useDashboardUser } from "./DashboardUserContext";
import { prepareChatImage } from "@/lib/chatbot/image";
import { SUGGESTED_PROMPTS } from "@/lib/chatbot/knowledge";
import { streamGuruReply } from "@/lib/guru-client";
import ChatMarkdown from "@/components/chat-markdown";

type Message = { id: number; who: "bot" | "user"; text: string; imageUrl?: string };

type ChatWidgetProps = {
  mode?: "mini" | "full";
};

export default function ChatWidget({ mode = "mini" }: ChatWidgetProps) {
  const { user } = useDashboardUser();
  const firstName = user.name.split(" ")[0] || "friend";
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);

  const welcome = `Namaste 🙏, ${firstName}. I am Karma Guru. Ask me for guidance, or let me suggest a karma for today.`;

  useEffect(() => {
    setMessages([{ id: nextId.current++, who: "bot", text: welcome }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, typing]);

  const handlePhotoPick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImageError("");
    try {
      setPendingImage(await prepareChatImage(file));
    } catch (error) {
      setImageError((error as Error).message);
    }
  };

  const send = async (raw: string, withPhoto = false) => {
    const text = raw.trim();
    const imageUrl = withPhoto ? pendingImage : null;
    if ((!text && !imageUrl) || typing) return;

    const userMessage: Message = {
      id: nextId.current++,
      who: "user",
      text,
      ...(imageUrl ? { imageUrl } : {}),
    };
    const history = [...messages, userMessage]
      .map((message) => ({
        role: message.who === "user" ? ("user" as const) : ("assistant" as const),
        content: message.text,
        ...(message.who === "user" && message.imageUrl
          ? { imageUrl: message.imageUrl }
          : {}),
      }))
      .slice(-10);

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setPendingImage(null);
    setImageError("");
    setTyping(true);

    const botId = nextId.current++;
    let reply = "";
    let started = false;

    try {
      await streamGuruReply(history, (chunk) => {
        reply += chunk;

        if (!started) {
          started = true;
          setTyping(false);
          setMessages((current) => [...current, { id: botId, who: "bot", text: reply }]);
          return;
        }

        setMessages((current) =>
          current.map((message) =>
            message.id === botId ? { ...message, text: reply } : message,
          ),
        );
      });

      if (!started) {
        setTyping(false);
        setMessages((current) => [
          ...current,
          {
            id: botId,
            who: "bot",
            text: reply || "Aa vishe mari pase atyare information nathi.",
          },
        ]);
      }
    } catch (error) {
      setTyping(false);
      setMessages((current) => [
        ...current,
        {
          id: botId,
          who: "bot",
          text: (error as Error).message || "Karma Guru could not answer just now.",
        },
      ]);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(input, true);
  };

  const full = mode === "full";

  return (
    <section className={`dash-card${full ? " dash-chat" : " dash-chat-mini"}`}>
      <header className="dash-chat-head">
        <span className="dash-chat-online" aria-hidden="true" />
        <h2>{full ? "Karma Guru" : "Ask Karma Guru"}</h2>
        {!full ? (
          <Link href="/dashboard/karma-guru" className="dash-link dash-right">
            Open full chat
          </Link>
        ) : (
          <span className="dash-faint dash-right" style={{ fontSize: 10.5, letterSpacing: 1 }}>
            GUIDANCE · WISDOM · MOTIVATION
          </span>
        )}
      </header>

      <div className="dash-chat-body" ref={bodyRef} aria-live="polite">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`dash-msg ${message.who === "user" ? "dash-msg--user" : "dash-msg--bot"}`}
          >
            {message.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="dash-msg-photo"
                src={message.imageUrl}
                alt="Photo you shared with Karma Guru"
              />
            ) : null}
            {message.who === "bot" ? (
              <ChatMarkdown text={message.text} />
            ) : (
              <span className="plain-text">{message.text}</span>
            )}
          </div>
        ))}

        {typing ? (
          <div className="dash-msg dash-msg--bot dash-typing" aria-label="Karma Guru is typing">
            <i />
            <i />
            <i />
          </div>
        ) : null}
      </div>

      <div className="dash-chat-foot">
        {full ? (
          <div className="dash-chips">
            {SUGGESTED_PROMPTS.map((chip) => (
              <button
                type="button"
                key={chip}
                className="dash-chip"
                onClick={() => send(chip)}
                disabled={typing}
              >
                {chip}
              </button>
            ))}
          </div>
        ) : null}

        {pendingImage ? (
          <div className="dash-pending-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pendingImage} alt="Attached karma photo" />
            <span>Photo attached — Guru will review it</span>
            <button
              type="button"
              className="dash-pending-photo-remove"
              aria-label="Remove photo"
              onClick={() => setPendingImage(null)}
            >
              <X size={13} />
            </button>
          </div>
        ) : null}
        {imageError ? <p className="dash-attach-error">{imageError}</p> : null}

        <form className="dash-composer" onSubmit={handleSubmit}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handlePhotoPick}
          />
          <button
            type="button"
            className="dash-attach"
            title="Attach a karma photo for review"
            aria-label="Attach a photo"
            disabled={typing}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus size={16} />
          </button>
          <input
            type="text"
            value={input}
            maxLength={500}
            placeholder="Ask Karma Guru, or attach a karma photo…"
            aria-label="Your message"
            onChange={(event) => setInput(event.target.value)}
          />
          <button type="submit" className="dash-send" aria-label="Send message" disabled={typing}>
            <Send size={17} />
          </button>
        </form>
      </div>
    </section>
  );
}
