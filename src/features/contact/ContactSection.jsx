import { useRef, useState } from "react";
import { toast } from "sonner";
import { sendContactMessage } from "./emailService";
import { Github, Linkedin, Mail, Send } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

const initialForm = { name: "", email: "", message: "" };

export default function ContactSection() {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  const reduceMotion = useReducedMotion();

  const submit = async (event) => {
    event.preventDefault();
    if (submitting.current) return;
    const payload = { name: form.name.trim(), email: form.email.trim(), message: form.message.trim() };
    if (!payload.name || !payload.email || !payload.message) {
      toast.error("Please complete all three fields.");
      return;
    }
    submitting.current = true;
    setLoading(true);
    try {
      await sendContactMessage(payload);
      toast.success("Message sent successfully");
      setForm(initialForm);
    } catch {
      toast.error("Unable to send. Please try again.");
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const reveal = {
    initial: reduceMotion ? false : { opacity: 0, y: 12 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: reduceMotion ? 0 : 0.4 },
  };

  return (
    <section id="contact" className="sw-section contact-section">
      <motion.div className="contact-copy" {...reveal}>
        <p className="eyebrow">06. CONTACT</p>
        <h2>Let’s connect.</h2>
        <p>Get in touch to discuss software engineering opportunities, projects or collaborations.</p>
            <div className="contact-links">
              <a href="mailto:itssamwesliehere@gmail.com">
                <Mail aria-hidden="true" />
                itssamwesliehere@gmail.com
              </a>
              <a
                href="https://www.linkedin.com/in/samweslie14/"
                target="_blank"
                rel="noreferrer"
              >
                <Linkedin aria-hidden="true" />
                LinkedIn
              </a>
              <a
                href="https://github.com/ItsWeslie"
                target="_blank"
                rel="noreferrer"
              >
                <Github aria-hidden="true" />
                GitHub
              </a>
            </div>

      </motion.div>

      <motion.form className="contact-form" onSubmit={submit} aria-labelledby="contact-form-title" aria-busy={loading} {...reveal}>
        <h3 id="contact-form-title">Send a message</h3>
        <div className="form-row">
          <label className="contact-field" htmlFor="contact-name">
            Name
            <input id="contact-name" name="name" autoComplete="name" required disabled={loading}
              value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </label>
          <label className="contact-field" htmlFor="contact-email">
            Email
            <input id="contact-email" name="email" type="email" autoComplete="email" required disabled={loading}
              value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </label>
        </div>
        <label className="contact-field" htmlFor="contact-message">
          Message
          <textarea id="contact-message" name="message" required rows={5} disabled={loading}
            value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
        </label>
        <button className="sw-btn primary" type="submit" disabled={loading}>
          {loading ? "Sending..." : "Send message"}
          <Send size={16} aria-hidden="true" />
        </button>
      </motion.form>
    </section>
  );
}
