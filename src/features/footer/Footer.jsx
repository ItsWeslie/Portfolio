import { Github, Linkedin, Mail } from "lucide-react";
import profile from "/src/assets/logo.png";

export default function Footer() {
  return (
      <footer className="sw-footer">
        <div className="sw-brand">
          <span>
            <img
              src={profile}
              alt=""
              className="sw-brand-logo"
            />
          </span>
          <b>Sam Weslie Prabhakaran</b>
        </div>
        <p>Software engineer · Personal portfolio</p>
        <div className="sw-footer-links">
          <a
            href="https://github.com/ItsWeslie"
            aria-label="GitHub"
            target="_blank"
            rel="noreferrer"
          >
            <Github aria-hidden="true" />
          </a>
          <a
            href="https://www.linkedin.com/in/samweslie14/"
            aria-label="LinkedIn"
            target="_blank"
            rel="noreferrer"
          >
            <Linkedin aria-hidden="true" />
          </a>
          <a href="mailto:itssamwesliehere@gmail.com" aria-label="Email Sam">
            <Mail aria-hidden="true" />
          </a>
        </div>
      </footer>
  );
}
