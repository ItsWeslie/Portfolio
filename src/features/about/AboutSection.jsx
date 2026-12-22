import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import AboutAvatar from "../../components/AboutAvatar";
import PortfolioDataStatus from "../public/PortfolioDataStatus";
import { optionalText } from "../../services/portfolio/publicApi";

const staticChapters = [
  {
    label: "THE PERSON",
    heading: "Curious by nature.",
    accent: "Developer by passion.",
    description: "Hi, I'm Sam Weslie, a software engineer who enjoys building applications and exploring new technologies. I love understanding how things work, solving problems and turning ideas into useful software.",
  },
  {
    label: "THE ENGINEER",
    heading: "From ideas",
    accent: "to reality.",
    description: "I enjoy building applications that solve real-world problems. My interests include backend engineering and full-stack development. I believe good software should be simple, reliable and easy to use.",
  },
  {
    label: "THE EXPLORER",
    heading: "Beyond software.",
    accent: "Towards intelligence.",
    description: "I'm passionate about exploring artificial intelligence and discovering how it can improve everyday applications. WesMind, the AI assistant integrated into this portfolio, is a result of my curiosity and interest in combining software engineering with AI.",
  },
];

const chapterNumber = index => String(index + 1).padStart(2, "0");

export default function AboutSection({ profile, portraitUrl, status, retry }) {
  const chapters = profile ? [{ label: "THE PERSON", heading: profile.fullName, accent: optionalText(profile.designation), description: optionalText(profile.bio) }] : staticChapters;
  const reduceMotion = useReducedMotion();
  const storyRef = useRef(null);
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    const story = storyRef.current;
    if (!story) return;
    const panels = Array.from(story.querySelectorAll(".about-chapter"));
    let frame = 0;
    let visible = true;
    const update = () => {
      frame = 0;
      const readingLine = window.innerHeight * 0.46;
      let next = 0;
      panels.forEach((panel, index) => {
        if (panel.getBoundingClientRect().top <= readingLine) next = index;
      });
      setActiveChapter(next);
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const visibility = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      // Sync the chapter even after a jump directly past the story.
      schedule();
    });
    visibility?.observe(story);
    const onScroll = () => { if (visible) schedule(); };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(story);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      observer?.disconnect();
      visibility?.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <section id="about" className="sw-section sw-block editorial-about" aria-labelledby="about-heading">
      <header className="about-editorial-header">
        <p className="eyebrow">01 / ABOUT ME</p>
        <span>THE PERSON BEHIND THE CODE</span>
      </header>

      <PortfolioDataStatus status={status} retry={retry} />
      <div className="about-editorial-layout">
        <div className="about-story" ref={storyRef}>
          {chapters.map((chapter, index) => {
            const Heading = index === 0 ? "h2" : "h3";
            return (
              <article className="about-chapter" key={chapter.label}>
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.16 }}
                  transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="about-chapter-label">{chapterNumber(index)} — {chapter.label}</p>
                  <Heading id={index === 0 ? "about-heading" : undefined} className="about-chapter-heading">
                    {chapter.heading} <em>{chapter.accent}</em>
                  </Heading>
                  <p className="about-chapter-description portfolio-preserve-text">{chapter.description}</p>
                </motion.div>
              </article>
            );
          })}
        </div>
        <aside className="about-avatar-column" aria-label="Developer identity">
          <div className="about-avatar-sticky">
            <AboutAvatar profile={profile} portraitUrl={portraitUrl} />
            <div className="about-chapter-progress" aria-hidden="true">
              <div className="about-progress-track">
                {chapters.map((chapter, index) => (
                  <i key={chapter.label} className={index <= activeChapter ? "is-filled" : ""} />
                ))}
              </div>
              <div className="about-progress-caption">
                <span>{chapterNumber(activeChapter)} / {String(chapters.length).padStart(2, "0")}</span>
                <span>{chapters[activeChapter].label}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <motion.footer
        className="about-editorial-closing"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduceMotion ? 0 : 0.55 }}
      >
        {profile ? optionalText(profile.location) && <p>{profile.location}</p> : <p>Always curious. Always learning. <em>Always building.</em></p>}
      </motion.footer>
    </section>
  );
}
