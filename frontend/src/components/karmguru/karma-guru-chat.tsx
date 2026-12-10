"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getSavedUser } from "@/lib/api";
import { SUGGESTED_PROMPTS } from "@/lib/chatbot/knowledge";
import { streamGuruReply } from "@/lib/guru-client";

type Message = { id: number; who: "guru" | "user"; text: string };

const GURU_IMAGE = "/assets/rishi.png";

export default function KarmaGuruChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [name, setName] = useState("friend");
  const messageBox = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  const welcomeText = () =>
    `Namaste 🙏, ${name}. I am Karma Guru, a keeper of ancient wisdom, awakened in digital form. Tell me what weighs on your heart, or ask which karma awaits you today.`;

  useEffect(() => {
    const user = getSavedUser();
    const firstName = String(user.name || user.full_name || "").split(" ")[0] || "friend";
    setName(firstName);
    setMessages([{ id: nextId.current++, who: "guru", text: `Namaste 🙏, ${firstName}. I am Karma Guru, a keeper of ancient wisdom, awakened in digital form. Tell me what weighs on your heart, or ask which karma awaits you today.` }]);
  }, []);

  useEffect(() => {
    if (messageBox.current) {
      messageBox.current.scrollTop = messageBox.current.scrollHeight;
    }
  }, [messages, typing]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;

    const userMessage: Message = { id: nextId.current++, who: "user", text };
    const history = [...messages, userMessage]
      .map((message) => ({
        role: message.who === "user" ? ("user" as const) : ("assistant" as const),
        content: message.text,
      }))
      .slice(-10);

    setMessages((current) => [...current, userMessage]);
    setInput("");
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
          setMessages((current) => [...current, { id: botId, who: "guru", text: reply }]);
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
            who: "guru",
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
          who: "guru",
          text: (error as Error).message || "Karma Guru could not answer just now.",
        },
      ]);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(input);
  };

  const reset = () => {
    setMessages([{ id: nextId.current++, who: "guru", text: welcomeText() }]);
    setInput("");
    setTyping(false);
  };

  return (
    <div className="karmguru-page">
      <main className="kg">
        <aside className="kg-guru">
          <div className={`guru-photo${imageFailed ? " no-img" : ""}`}>
            <span className="aura" aria-hidden="true" />
            {!imageFailed ? (
              <img id="guruImg" src={GURU_IMAGE} alt="Karma Guru" onError={() => setImageFailed(true)} />
            ) : null}
            <div className="photo-fallback">
              Add your photo
              <br />
              <small>assets/rishi.png</small>
            </div>
          </div>

          <h1>Karma Guru</h1>
          <p className="role">Digital Rishi, Wisdom AI</p>
          <p className="about">
            Trained on the spirit of the Gita, Upanishads and modern impact science. Here to guide you,
            suggest karmas and keep your dharma steady.
          </p>

          <div className="tags">
            <span>Guidance</span>
            <span>Motivation</span>
            <span>Goal Support</span>
          </div>
        </aside>

        <section className="kg-chat">
          <div className="chat-head">
            <span className="dot" />
            <h2>Sanvaad, Conversation</h2>
            <button type="button" className="clear" title="Start a new conversation" onClick={reset}>
              New chat
            </button>
          </div>

          <div className="messages" ref={messageBox} aria-live="polite">
            {messages.map((message) => (
              <div className={`msg ${message.who}`} key={message.id}>
                {message.who === "guru" ? (
                  <div
                    className="ava"
                    style={!imageFailed ? { backgroundImage: `url('${GURU_IMAGE}')` } : undefined}
                  />
                ) : null}
                <div className="bubble">{message.text}</div>
              </div>
            ))}

            {typing ? (
              <div className="msg guru typing">
                <div
                  className="ava"
                  style={!imageFailed ? { backgroundImage: `url('${GURU_IMAGE}')` } : undefined}
                />
                <div className="bubble">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            ) : null}
          </div>

          <div className="chat-foot">
            <div className="chips">
              {SUGGESTED_PROMPTS.map((chip) => (
                <button type="button" key={chip} onClick={() => send(chip)}>
                  {chip}
                </button>
              ))}
            </div>

            <form className="composer" onSubmit={handleSubmit} autoComplete="off">
              <input
                type="text"
                value={input}
                placeholder="Ask Karma Guru for guidance..."
                maxLength={500}
                aria-label="Your message"
                onChange={(event) => setInput(event.target.value)}
              />
              <button type="submit" className="send" aria-label="Send message" disabled={typing}>
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 2 11 13" />
                  <path d="M22 2 15 22l-4-9-9-4 20-7z" />
                </svg>
              </button>
            </form>

            <p className="suggest">
              Suggested karmas today:
              <Link href="/#karmas">🌱 Prakriti Karma</Link>
              <Link href="/seva">🤝 Seva Karma</Link>
              <Link href="/#karmas">🐾 Jeeva Karma</Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
