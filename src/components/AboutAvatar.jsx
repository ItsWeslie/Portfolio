import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import avatar from "../assets/profile_3.png";
import PortfolioImage from "../features/public/PortfolioImage";
import { optionalText } from "../services/portfolio/publicApi";
import "../about-avatar.css";

export default function AboutAvatar({ profile, portraitUrl }) {
  const reduceMotion = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 160, damping: 22 });
  const sy = useSpring(my, { stiffness: 160, damping: 22 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-4, 4]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [4, -4]);
  const avatarX = useTransform(sx, [-0.5, 0.5], [-8, 8]);
  const avatarY = useTransform(sy, [-0.5, 0.5], [-5, 5]);

  const reset = () => {
    mx.set(0);
    my.set(0);
  };

  const move = (event) => {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const clamp = (value) => Math.max(-0.5, Math.min(0.5, value));
    mx.set(clamp((event.clientX - bounds.left) / bounds.width - 0.5));
    my.set(clamp((event.clientY - bounds.top) / bounds.height - 0.5));
  };

  return (
    <motion.figure
      className="about-avatar"
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduceMotion ? 0 : 0.45 }}
    >
      <div
        className="about-avatar-stage"
        onPointerMove={move}
        onPointerLeave={reset}
        onPointerCancel={reset}
      >
        <motion.div
          className="avatar-scene"
          style={reduceMotion ? undefined : { rotateX, rotateY, transformPerspective: 1000 }}
        >
          <div className="avatar-orbit" aria-hidden="true" />
          {profile ? <PortfolioImage key={portraitUrl} src={portraitUrl} alt={"Portrait of " + profile.fullName} className="avatar-3d" loading="lazy" decoding="async" draggable={false} /> : <motion.img
            className="avatar-3d"
            src={avatar}
            alt="Developer avatar of Sam Weslie Prabhakaran"
            draggable={false}
            loading="lazy"
            decoding="async"
            style={reduceMotion ? undefined : { x: avatarX, y: avatarY }}
          />}
        </motion.div>
      </div>
      <figcaption className="avatar-identity">
        <strong>{profile?.fullName || "Sam Weslie Prabhakaran"}</strong>
        <span>{profile ? optionalText(profile.designation) : "Assistant System Engineer @ TCS"}</span>
      </figcaption>
    </motion.figure>
  );
}
