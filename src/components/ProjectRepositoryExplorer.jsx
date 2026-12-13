import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Github, ExternalLink, Search, ChevronRight, ImageOff } from "lucide-react";
import "../project-repository.css";

import emsScreenshot from "../assets/ems.webp";
import busScreenshot from "../assets/bus.jpg";
import studentScreenshot from "../assets/education2.jpg";
import airlineScreenshot from "../assets/airline.jpg";

const fallbackProjects = [
  {
    id: 1,
    slug: "employee-management-system",
    title: "Employee Management System",
    description: "Manage workforce with role-based access and analytics.",
    github: "https://github.com/ItsWeslie/EMS",
    stack: ["React", "Java", "MySQL"],
    category: "Full Stack",
    featured: true,
    status: "Completed",
    image: emsScreenshot,
  },
  {
    id: 2,
    slug: "bus-pass-management",
    title: "Online Bus Pass Management System",
    description: "Digital bus pass management for college students.",
    github: "https://github.com/ItsWeslie/Online-Bus-Pass-Management-System",
    stack: ["Web", "Database", "Java"],
    category: "Full Stack",
    status: "Completed",
    image: busScreenshot,
  },
  {
    id: 3,
    slug: "student-result-system",
    title: "Student Result Management System",
    description:
      "Automated result publishing system for students and administrators.",
    github: "https://github.com/ItsWeslie/StudentsResultManagementSystem",
    stack: ["Java", "MySQL", "Web"],
    category: "Full Stack",
    status: "Completed",
    image: studentScreenshot,
  },
  {
    id: 4,
    slug: "airline-reservation-system",
    title: "Airline Ticket Reservation System",
    description: "Flight booking simulation with an administrative dashboard.",
    github: "https://github.com/ItsWeslie/AirLineTicketReservationSystem",
    stack: ["Java", "MySQL", "UI"],
    category: "Full Stack",
    status: "Completed",
    image: airlineScreenshot,
  },
];

const filters = ["All", "Full Stack", "Java", "React", "MySQL"];


function filterProjects(projects, query, filter) {
  const q = query.trim().toLowerCase();
  return projects.filter((project) => {
    const matchesQuery = !q || [
      project.title, project.slug, project.description, ...project.stack,
    ].join(" ").toLowerCase().includes(q);
    return matchesQuery && (
      filter === "All" || project.category === filter || project.stack.includes(filter)
    );
  });
}

function resolveSelection(projects, selectedId) {
  return projects.find((project) => project.id === selectedId) || projects[0] || null;
}

export default function ProjectRepositoryExplorer({ projects = fallbackProjects }) {
  const [selectedId, setSelectedId] = useState(projects[0]?.id ?? null);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const reduceMotion = useReducedMotion();

  const visibleProjects = useMemo(
    () => filterProjects(projects, query, filter),
    [projects, query, filter],
  );
  const selected = resolveSelection(visibleProjects, selectedId);

  const updateFilters = (nextQuery, nextFilter) => {
    const nextProjects = filterProjects(projects, nextQuery, nextFilter);
    setSelectedId(resolveSelection(nextProjects, selected?.id)?.id ?? null);
    setQuery(nextQuery);
    setFilter(nextFilter);
  };

  const hasFilters = Boolean(query.trim()) || filter !== "All";

  return (
    <div className="project-explorer">
      <div className="project-intro">
        <p className="eyebrow">02. PROJECTS</p>
        <h2>Selected engineering work.</h2>
        <p className="section-copy">
          Explore the applications I’ve built, their technologies and source code.
        </p>
      </div>

      <div className="project-controls">
        <label className="repo-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => updateFilters(event.target.value, filter)}
            placeholder="Search projects..."
            aria-label="Search projects"
          />
        </label>
        <div className="repo-filters" role="group" aria-label="Filter projects by technology">
          {filters.map((item) => (
            <button
              type="button"
              key={item}
              className={filter === item ? "active" : ""}
              aria-pressed={filter === item}
              onClick={() => updateFilters(query, item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="repo-results">
        <span role="status">
          {visibleProjects.length} of {projects.length} projects
        </span>
        {hasFilters && (
          <button type="button" className="repo-reset" onClick={() => updateFilters("", "All")}>
            Clear filters
          </button>
        )}
      </div>

      {selected ? (
        <div className="repository-layout">
          <div className="repository-list" role="group" aria-label="Select a project">
            {visibleProjects.map((project) => (
              <button
                type="button"
                className={`repository-row ${selected.id === project.id ? "active" : ""}`}
                aria-pressed={selected.id === project.id}
                aria-controls="project-detail"
                onClick={() => setSelectedId(project.id)}
                key={project.id}
              >
                <span className="repo-row-copy">
                  <span className="repo-name-line">
                    <strong>{project.title}</strong>
                    {project.featured && <span className="repo-featured">Featured</span>}
                  </span>
                  <span className="repo-tags">{project.stack.join(" · ")}</span>
                </span>
                <ChevronRight className="repo-chevron" size={18} aria-hidden="true" />
              </button>
            ))}
          </div>

          <div id="project-detail">
            <motion.article
              key={selected.id}
              className="repository-detail"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              aria-labelledby="project-detail-title"
            >
              <div className="repo-detail-top">
                <span>{selected.category}</span>
                {selected.status && <span className="repo-status">{selected.status}</span>}
              </div>
              <h3 id="project-detail-title">{selected.title}</h3>
              <p className="repo-description">{selected.description}</p>

              <figure className="repo-preview">
                {selected.image ? (
                  <img
                    src={selected.image}
                    alt={`${selected.title} project preview`}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="repo-preview-empty">
                    <ImageOff size={24} aria-hidden="true" />
                    <span>Project preview unavailable</span>
                  </div>
                )}
                <figcaption>{selected.slug}</figcaption>
              </figure>

              <div className="repo-tech-row">
                <span>Technologies</span>
                <p>{selected.stack.join(" · ")}</p>
              </div>
              <div className="repo-actions">
                {selected.liveUrl && (
                  <a
                    className="sw-btn primary"
                    href={selected.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={16} aria-hidden="true" /> View live demo
                  </a>
                )}
                <a
                  className="sw-btn"
                  href={selected.github}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Github size={16} aria-hidden="true" /> View on GitHub
                </a>
              </div>
            </motion.article>
          </div>
        </div>
      ) : (
        <div className="repository-empty">
          <h3>{hasFilters ? "No projects match your search." : "No projects available."}</h3>
          <p>{hasFilters ? "Try another search or clear the filters." : "Check back when new work is available."}</p>
        </div>
      )}
    </div>
  );
}
