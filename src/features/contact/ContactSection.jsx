import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { sendContactMessage } from "./emailService";
import { Github, Linkedin, Mail, ArrowUpRight, LoaderCircle } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Button } from "../../components/ui/button";
import { safeExternalUrl } from "../../services/portfolio/publicApi";
import PortfolioDataStatus from "../public/PortfolioDataStatus";

const initialForm = { name: "", email: "", message: "" };

export default function ContactSection({ profile, status, retry }) {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");
  const submitting = useRef(false);
  const successHeading = useRef(null);
  const nameInput = useRef(null);
  const restoreFocus = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (sent) successHeading.current?.focus({ preventScroll: true });
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      nameInput.current?.focus({ preventScroll: true });
    }
  }, [sent]);

  const submit = async (event) => {
    event.preventDefault();
    if (submitting.current) return;
    const payload = { name: form.name.trim(), email: form.email.trim(), message: form.message.trim() };
    if (!payload.name || !payload.email || !payload.message) {
      setFormError("Please complete all three fields.");
      return;
    }
    setFormError("");
    submitting.current = true;
    setLoading(true);
    try {
      await sendContactMessage(payload);
      toast.success("Message sent successfully");
      setForm(initialForm);
      setSent(true);
    } catch {
      setFormError("Unable to send. Please try again.");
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
    <section id="contact" className="sw-section contact-section" aria-labelledby="contact-title">
      <motion.div className="contact-copy" {...reveal}>
        <p className="eyebrow">07 / CORRESPONDENCE</p>
        <span className="contact-kicker">A LETTER AWAY</span>
        <h2 id="contact-title">Drop me<br /><em>a little note.</em></h2>
        <p>Whether it's an opportunity, an idea or just a hello, I'd love to hear from you.</p>
        <PortfolioDataStatus status={status} retry={retry} />
        <div className="contact-links">
          {profile ? profile.socialLinks.map((link, index) => {
            const href = safeExternalUrl(link.url);
            const Icon = link.platform.toLowerCase() === "github" ? Github : link.platform.toLowerCase() === "linkedin" ? Linkedin : ArrowUpRight;
            return href && <a key={index} href={href} target="_blank" rel="noreferrer"><Icon aria-hidden="true" /><span>{link.platform}</span><ArrowUpRight className="contact-link-arrow" aria-hidden="true" /></a>;
          }) : <>
          <a href="mailto:itssamwesliehere@gmail.com"><Mail aria-hidden="true" /><span>itssamwesliehere@gmail.com</span><ArrowUpRight className="contact-link-arrow" aria-hidden="true" /></a>
          <a href="https://www.linkedin.com/in/samweslie14/" target="_blank" rel="noreferrer"><Linkedin aria-hidden="true" /><span>LinkedIn</span><ArrowUpRight className="contact-link-arrow" aria-hidden="true" /></a>
          <a href="https://github.com/ItsWeslie" target="_blank" rel="noreferrer"><Github aria-hidden="true" /><span>GitHub</span><ArrowUpRight className="contact-link-arrow" aria-hidden="true" /></a>
          </>}
        </div>
        <p className="contact-signoff">FROM YOUR WORLD TO MINE.</p>
      </motion.div>

      <motion.div className="contact-letter-stage" {...reveal}>
        {sent ? (
          <motion.div className="contact-letter-success" initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.45 }}>
            <motion.div className="contact-envelope" aria-hidden="true"
              initial={reduceMotion ? false : { scale: .8, y: 10 }}
              animate={{ scale: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : .55, ease: "easeOut" }}>
              <span className="contact-envelope-fold" />
              <motion.span className="contact-wax-seal" initial={reduceMotion ? false : { scale: 1.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }} transition={{ duration: reduceMotion ? 0 : .3, delay: reduceMotion ? 0 : .35 }}>W</motion.span>
            </motion.div>
            <h3 ref={successHeading} tabIndex={-1}>Letter sent.</h3>
            <p>Thank you for reaching out. Your message was sent successfully.</p>
            <Button type="button" variant="outline" onClick={() => { restoreFocus.current = true; setSent(false); }}>Write another letter <ArrowUpRight aria-hidden="true" /></Button>
          </motion.div>
        ) : (
          <form className="contact-form contact-letter" onSubmit={submit} aria-labelledby="contact-form-title" aria-describedby={formError ? "contact-form-error" : undefined} aria-busy={loading}>
            <div className="contact-letter-top">
              <span>TO: {profile?.fullName || "SAM WESLIE"}</span>
              <span className="contact-stamp" aria-hidden="true">W.</span>
            </div>
            <h3 id="contact-form-title">Dear {profile ? profile.fullName.split(" ")[0] : "Sam"},</h3>
            <label className="contact-field" htmlFor="contact-name">
              From
              <Input ref={nameInput} id="contact-name" name="name" autoComplete="name" required disabled={loading} placeholder="Your name"
                value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
            <label className="contact-field" htmlFor="contact-email">
              Email address
              <Input id="contact-email" name="email" type="email" autoComplete="email" required disabled={loading} placeholder="you@example.com"
                value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </label>
            <label className="contact-field" htmlFor="contact-message">
              Your letter
              <Textarea id="contact-message" name="message" required rows={5} disabled={loading} placeholder="I wanted to reach out..."
                value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
            </label>
            <span className="contact-wax-seal" aria-hidden="true">W</span>
            {formError && <p id="contact-form-error" className="contact-form-error" role="alert">{formError}</p>}
            <Button className="contact-send" type="submit" disabled={loading}>
              {loading ? "Sending your letter..." : "Seal & send letter"}
              {loading ? <LoaderCircle className="contact-send-spinner" aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}
            </Button>
          </form>
        )}
        <span className="sr-only" role="status">{loading ? "Sending your letter. Please wait." : sent ? "Your letter was sent successfully." : ""}</span>
      </motion.div>
    </section>
  );
}
