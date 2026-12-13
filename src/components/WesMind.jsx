import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowUp, ArrowUpRight, RotateCcw, Sparkles, X } from "lucide-react";
import { requestWesMindReply } from "../features/wesmind/wesmindService";
import "../wesmind.css";

const REQUEST_TIMEOUT_MS = 45000;
const prompts = [
  "Tell me about Sam's backend experience.",
  "What projects has Sam built?",
  "What technologies does Sam use?",
  "Show me Sam's certifications.",
];

function Logo() {
  return (
    <span className="wes-logo" aria-hidden="true">
      <b>W</b>
      <Sparkles />
    </span>
  );
}

export default function WesMind({ open = true, onClose = () => {} }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState(null);
  const dialogRef = useRef(null);
  const chatRef = useRef(null);
  const requestRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const apiUrl = import.meta.env.VITE_WESMIND_API_URL;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open || !messages.length) return;
    const chat = chatRef.current;
    if (chat) chat.scrollTo({
      top: chat.scrollHeight,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }, [open, messages, typing, error, reduceMotion]);

  useEffect(() => () => {
    const request = requestRef.current;
    if (request) {
      requestRef.current = null;
      window.clearTimeout(request.timer);
      request.controller.abort();
    }
  }, []);

  const requestAnswer = async (question) => {
    if (requestRef.current) return;
    const controller = new AbortController();
    const request = { controller, timedOut: false, timer: null };
    requestRef.current = request;
    request.timer = window.setTimeout(() => {
      request.timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
    setError(null);
    setTyping(true);

    try {
      const reply = await requestWesMindReply(apiUrl, question, controller.signal);
      if (requestRef.current === request) {
        setMessages((previous) => [...previous, { sender: "bot", text: reply }]);
      }
    } catch {
      if (requestRef.current !== request) return;
      setError({
        question,
        text: !apiUrl?.trim()
          ? "WesMind is not configured for this deployment."
          : request.timedOut
            ? "WesMind took too long to respond. You can try again."
            : "WesMind couldn’t retrieve a reply. Please try again.",
      });
    } finally {
      window.clearTimeout(request.timer);
      if (requestRef.current === request) {
        requestRef.current = null;
        setTyping(false);
      }
    }
  };

  const send = (text) => {
    const question = text.trim();
    if (!question || requestRef.current) return;
    setMessages((previous) => [...previous, { sender: "user", text: question }]);
    setMessage("");
    void requestAnswer(question);
  };

  return (
    <dialog
      ref={dialogRef}
      id="wesmind-dialog"
      className="wes-panel"
      aria-labelledby="wesmind-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <header className="wes-head">
        <div className="wes-brand">
          <Logo />
          <div>
            <h2 id="wesmind-title">WesMind</h2>
            <p>Portfolio intelligence</p>
          </div>
        </div>
        <button type="button" className="wes-close" onClick={onClose} aria-label="Close WesMind">
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="wes-chat" ref={chatRef}>
        {!messages.length && (
          <div className="wes-welcome">
            <h3>Get to know Sam.</h3>
            <p>Ask about his engineering experience, projects, skills or certifications.</p>
            <div className="wes-prompts" role="group" aria-label="Suggested questions">
              {prompts.map((prompt) => (
                <button type="button" key={prompt} disabled={typing} onClick={() => send(prompt)}>
                  <span>{prompt}</span>
                  <ArrowUpRight size={17} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="wes-transcript" role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions">
          {messages.map((entry, index) => (
            <div key={index} className={`wes-message ${entry.sender}`}>
              <span className="wes-message-author">{entry.sender === "user" ? "You" : "WesMind"}</span>
              <p>{entry.text}</p>
            </div>
          ))}
        </div>

        {typing && <p className="wes-thinking" role="status">Waiting for WesMind’s response…</p>}
        {error && (
          <div className="wes-error">
            <p role="alert">{error.text}</p>
            {apiUrl?.trim() && (
              <button type="button" className="wes-retry" disabled={typing} onClick={() => void requestAnswer(error.question)}>
                <RotateCcw size={15} aria-hidden="true" /> Retry
              </button>
            )}
          </div>
        )}
      </div>

      <form className="wes-composer" onSubmit={(event) => {
        event.preventDefault();
        send(message);
      }}>
        <input
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask WesMind..."
          aria-label="Your question for WesMind"
          required
        />
        <button type="submit" disabled={typing || !message.trim()} aria-label="Send question">
          <ArrowUp size={20} aria-hidden="true" />
        </button>
      </form>
      <footer>AI-powered portfolio assistant</footer>
    </dialog>
  );
}

export function WesMindMark() {
  return <Logo />;
}
