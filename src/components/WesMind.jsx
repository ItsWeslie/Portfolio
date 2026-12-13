import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUp, ArrowUpRight, RotateCcw, Sparkles, X, Code2, FolderCode, Award, MessageSquarePlus } from "lucide-react";
import { requestWesMindReply } from "../features/wesmind/wesmindService";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { WesMindOrb } from "../features/wesmind/WesMindShowcase";
import "../wesmind.css";

const REQUEST_TIMEOUT_MS = 45000;
const prompts = [
  { label: "Explore projects", question: "What projects has Sam built?", Icon: FolderCode },
  { label: "Technical skills", question: "What technologies does Sam use?", Icon: Code2 },
  { label: "Engineering experience", question: "Tell me about Sam's backend experience.", Icon: Sparkles },
  { label: "Certifications", question: "Show me Sam's certifications.", Icon: Award },
];

export default function WesMind({ open = true, onClose = () => {} }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState(null);
  const [replyPulse, setReplyPulse] = useState(0);
  const dialogRef = useRef(null);
  const chatRef = useRef(null);
  const composerRef = useRef(null);
  const triggerRef = useRef(null);
  const requestRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const apiUrl = import.meta.env.VITE_WESMIND_API_URL;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        const trigger = document.activeElement;
        triggerRef.current = trigger;
        const orb = trigger?.querySelector?.(".wes-orb");
        dialog.dataset.origin = orb && trigger.closest(".wes-float") ? "launcher" : orb && trigger.closest(".editorial-nav") ? "navigation" : "default";
        dialog.dataset.state = "open";
        dialog.showModal();
      } else {
        dialog.dataset.state = "open";
      }
      return;
    }
    if (!dialog.open) return;
    if (reduceMotion) {
      dialog.close();
      return;
    }
    dialog.dataset.state = "closing";
    // Keep the native modal active until the exit animation has finished.
    const timer = window.setTimeout(() => {
      if (dialog.open) dialog.close();
    }, 240);
    return () => window.clearTimeout(timer);
  }, [open, reduceMotion]);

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
    if (!open || requestRef.current) return;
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
        setReplyPulse((previous) => previous + 1);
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
    if (!open || !question || requestRef.current) return;
    setMessages((previous) => [...previous, { sender: "user", text: question }]);
    setMessage("");
    composerRef.current?.focus({ preventScroll: true });
    void requestAnswer(question);
  };

  return (
    <dialog
      ref={dialogRef}
      id="wesmind-dialog"
      className="wes-panel"
      aria-labelledby="wesmind-title"
      aria-describedby="wesmind-description"
      onClose={() => {
        const trigger = triggerRef.current;
        if (trigger instanceof HTMLElement && trigger.isConnected && trigger.getClientRects().length) trigger.focus({ preventScroll: true });
        else document.querySelector(".wes-float")?.focus({ preventScroll: true });
      }}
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
          <WesMindOrb size="small" thinking={typing} error={Boolean(error)} pulse={replyPulse} />
          <div>
            <h2 id="wesmind-title">WesMind<span>.</span></h2>
            <p id="wesmind-description">Portfolio intelligence</p>
          </div>
        </div>
        <div className="wes-head-actions">
          <Button type="button" variant="ghost" size="icon-lg" className="wes-close"
            disabled={typing || !messages.length} aria-label="Clear conversation" title="Clear conversation"
            onClick={() => { setMessages([]); setMessage(""); setError(null); setReplyPulse(0); composerRef.current?.focus({ preventScroll: true }); chatRef.current?.scrollTo({ top: 0 }); }}>
            <MessageSquarePlus size={20} aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" size="icon-lg" className="wes-close" onClick={onClose} aria-label="Close WesMind">
            <X size={20} aria-hidden="true" />
          </Button>
        </div>
      </header>

      <div className="wes-chat" ref={chatRef}>
        {!messages.length && (
          <div className="wes-welcome">
            <WesMindOrb size="welcome" />
            <span className="wes-welcome-kicker">YOUR AI COMPANION</span>
            <h3>Curious about <em>my work?</em></h3>
            <p>Ask about his engineering experience, projects, skills or certifications.</p>
            <div className="wes-prompts" role="group" aria-label="Suggested questions">
              {prompts.map(({ label, question, Icon }) => (
                <Button variant="outline" type="button" key={question} disabled={typing} onClick={() => send(question)} aria-label={question}>
                  <Icon size={19} aria-hidden="true" />
                  <span>{label}</span>
                  <ArrowUpRight className="wes-prompt-arrow" size={15} aria-hidden="true" />
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="wes-transcript" role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions">
          {messages.map((entry, index) => (
            <motion.div key={index} className={`wes-message ${entry.sender}`}
              initial={reduceMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.22 }}>
              <span className="wes-message-author">{entry.sender === "user" ? "You" : "WesMind"}</span>
              <p>{entry.text}</p>
            </motion.div>
          ))}
        </div>

        {typing && <div className="wes-thinking" role="status"><span className="wes-thinking-dots" aria-hidden="true"><i /><i /><i /></span> Waiting for WesMind’s response…</div>}
        {error && (
          <div className="wes-error">
            <p role="alert">{error.text}</p>
            {apiUrl?.trim() && (
              <Button variant="ghost" type="button" className="wes-retry" disabled={typing} onClick={() => { composerRef.current?.focus({ preventScroll: true }); void requestAnswer(error.question); }}>
                <RotateCcw size={15} aria-hidden="true" /> Retry
              </Button>
            )}
          </div>
        )}
      </div>

      <form aria-label="Ask WesMind a question" className="wes-composer" onSubmit={(event) => {
        event.preventDefault();
        send(message);
      }}>
        <Input
          ref={composerRef}
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask WesMind..."
          aria-label="Your question for WesMind"
          required
        />
        <Button size="icon-lg" type="submit" disabled={typing || !message.trim()} aria-label="Send question">
          <ArrowUp size={20} aria-hidden="true" />
        </Button>
      </form>
      <footer>AI-powered portfolio assistant</footer>
    </dialog>
  );
}

export function WesMindMark() {
  return <WesMindOrb size="small" />;
}
