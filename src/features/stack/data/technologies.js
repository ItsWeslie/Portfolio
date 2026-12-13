import { FaJava, FaReact, FaHtml5, FaCss3Alt, FaGitAlt, FaGithub } from "react-icons/fa";
import { SiJavascript, SiSpringboot, SiMysql, SiTailwindcss } from "react-icons/si";

export const stack = [
  { name: "JavaScript", Icon: SiJavascript, className: "tech-js" },
  { name: "React", Icon: FaReact, className: "tech-react" },
  { name: "Java", Icon: FaJava, className: "tech-java" },
  { name: "Spring Boot", Icon: SiSpringboot, className: "tech-spring" },
  { name: "MySQL", Icon: SiMysql, className: "tech-mysql" },
  { name: "Tailwind CSS", Icon: SiTailwindcss, className: "tech-tailwind" },
  { name: "HTML", Icon: FaHtml5, className: "tech-html" },
  { name: "CSS", Icon: FaCss3Alt, className: "tech-css" },
  { name: "Git", Icon: FaGitAlt, className: "tech-git" },
  { name: "GitHub", Icon: FaGithub, className: "tech-github" },
];

// Display order emphasizes engineering domains without duplicating technology data.
export const stackGroups = [
  {
    "title": "Backend",
    "names": [
      "Java",
      "Spring Boot"
    ]
  },
  {
    "title": "Frontend",
    "names": [
      "React",
      "JavaScript",
      "Tailwind CSS",
      "HTML",
      "CSS"
    ]
  },
  {
    "title": "Database",
    "names": [
      "MySQL"
    ]
  },
  {
    "title": "Development tools",
    "names": [
      "Git",
      "GitHub"
    ]
  }
];
