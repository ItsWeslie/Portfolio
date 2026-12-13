import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

export default function WelcomeTextReveal() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        root.querySelectorAll(".welcome-line"),
        { autoAlpha: 0, y: 10 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.32,
          stagger: 0.08,
          ease: "power2.out",
        },
      );
    }, root);

    return () => context.revert();
  }, []);

  return (
    <div className="welcome-reveal" ref={rootRef}>
      <div className="welcome-track">
        <span className="welcome-line welcome-line-primary">Welcome to my</span>
        <span className="welcome-line welcome-line-accent">Portfolio.</span>
      </div>
    </div>
  );
}
