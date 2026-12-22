import { filterProjects, resolveSelection } from "../features/projects/projectFilters";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Github, ExternalLink, Search, ArrowLeft, ArrowRight, ArrowUpRight, ImageOff, X } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import "../project-repository.css";
import PortfolioDataStatus from "../features/public/PortfolioDataStatus";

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

const staticFilters = ["All", "Full Stack", "Java", "React", "MySQL"];


const number = value => String(value).padStart(2, "0");

function ProjectImage({ project, priority = "auto" }) {
  const [failed, setFailed] = useState(false);
  return project.image && !failed ? (
    <img src={project.image} alt={project.title + " project preview"} loading="lazy"
      decoding="async" fetchPriority={priority} draggable={false} onError={() => setFailed(true)} />
  ) : (
    <span className="deck-image-empty"><ImageOff size={28} aria-hidden="true" /> Preview unavailable</span>
  );
}

export default function ProjectRepositoryExplorer({ projects = fallbackProjects, live = false, status, retry }) {
  const filters = live ? ["All", ...new Set(projects.flatMap(project => project.stack).filter(name => name !== "All"))] : staticFilters;
  const [selectedId, setSelectedId] = useState(projects[0]?.id ?? null);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const pointer = useRef(null);
  const suppressClick = useRef(false);
  const exploreRef = useRef(null);

  const visibleProjects = useMemo(() => filterProjects(projects, query, filter), [projects, query, filter]);
  const selected = resolveSelection(visibleProjects, selectedId);
  const activeIndex = visibleProjects.findIndex(project => project.id === selected?.id);
  const total = visibleProjects.length;
  const hasFilters = Boolean(query.trim()) || filter !== "All";

  function selectProject(id) {
    setSelectedId(id);
    setDetailsOpen(false);
  }

  function step(direction) {
    if (total < 2) return;
    selectProject(visibleProjects[(activeIndex + direction + total) % total].id);
  }

  function updateFilters(nextQuery, nextFilter) {
    const nextProjects = filterProjects(projects, nextQuery, nextFilter);
    setSelectedId(resolveSelection(nextProjects, selected?.id)?.id ?? null);
    setQuery(nextQuery);
    setFilter(nextFilter);
    setDetailsOpen(false);
  }

  function startGesture(event) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function finishGesture(event) {
    const start = pointer.current;
    if (!start || start.id !== event.pointerId) return;
    pointer.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      suppressClick.current = true;
      step(dx < 0 ? 1 : -1);
    }
  }

  function deckKeyDown(event) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.currentTarget.focus({ preventScroll: true });
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  return (
    <div className="project-explorer digital-collection">
      <motion.header className="project-intro"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: reduceMotion ? 0 : 0.6 }}>
        <p className="eyebrow">02 / SELECTED WORK</p>
        <h2 id="projects-heading">Ideas brought <em>to life.</em></h2>
        <p className="section-copy">A collection of applications I've built and explored.</p>
      </motion.header>

      <PortfolioDataStatus status={status} retry={retry} />
      <div className="project-controls">
        <div className="repo-search">
          <Search size={17} aria-hidden="true" />
          <Input type="search" value={query} onChange={event => updateFilters(event.target.value, filter)}
            placeholder="Search projects..." aria-label="Search projects" />
        </div>
        <div className="repo-filters" role="group" aria-label="Filter projects by technology">
          {filters.map(item => (
            <Button type="button" key={item} variant="outline" className={filter === item ? "active" : ""}
              aria-pressed={filter === item} onClick={() => updateFilters(query, item)}>{item}</Button>
          ))}
        </div>
      </div>
      <div className="repo-results">
        <span role="status">{total} of {projects.length} projects</span>
        {hasFilters && <Button type="button" variant="ghost" className="repo-reset"
          onClick={() => updateFilters("", "All")}>Clear filters</Button>}
      </div>

      {selected ? (
        <>
          <motion.div className="deck-stage" role="group" aria-label="3D project deck"
            tabIndex={0} onKeyDown={deckKeyDown}
            onPointerDown={startGesture} onPointerUp={finishGesture}
            onPointerCancel={() => { pointer.current = null; }}
            onPointerLeave={() => { pointer.current = null; }}
            onClickCapture={event => {
              if (suppressClick.current && event.detail !== 0) {
                event.preventDefault(); event.stopPropagation(); suppressClick.current = false;
              }
            }}
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduceMotion ? 0 : 0.65 }}>
            <div className="deck-floor" aria-hidden="true" />
            {visibleProjects.map((project, index) => {
              let offset = (index - activeIndex + total) % total;
              if (offset > total / 2) offset -= total;
              const front = offset === 0;
              const hidden = Math.abs(offset) > 1;
              const direction = Math.sign(offset);
              return (
                <div key={project.id} className={`deck-position${front ? " is-front" : ""}${hidden ? " is-hidden" : ""}`}
                  style={{ "--deck-offset": direction, "--deck-depth": front ? "65px" : hidden ? "-240px" : "-95px",
                    "--deck-angle": direction * -30 + "deg", "--deck-scale": front ? 1 : 0.87,
                    zIndex: front ? 5 : hidden ? 1 : 3 }}>
                  <Button type="button" variant="outline" className="deck-card"
                    aria-label={(front ? "Explore " : "Select ") + project.title}
                    aria-pressed={front} aria-hidden={hidden || undefined} tabIndex={hidden ? -1 : 0}
                    aria-expanded={front ? detailsOpen : undefined} aria-controls={front ? "project-detail" : undefined}
                    onClick={() => front ? setDetailsOpen(value => !value) : selectProject(project.id)}>
                    <span className="deck-picture">{!hidden && <ProjectImage key={project.image} project={project} priority={front ? "auto" : "low"} />}</span>
                    <span className="deck-card-number">{number(projects.indexOf(project) + 1)} / {project.featured ? "FEATURED" : project.category}</span>
                    <span className="deck-card-title">{project.title}</span>
                    <span className="deck-card-category">{project.status || project.category}</span>
                    <span className="deck-card-link"><span>EXPLORE PROJECT</span><ArrowUpRight aria-hidden="true" size={15} /></span>
                  </Button>
                </div>
              );
            })}
          </motion.div>

          <div className="deck-navigation" role="group" aria-label="Project navigation">
            <Button type="button" variant="outline" size="icon-lg" className="deck-arrow"
              aria-label="Previous project" disabled={total < 2} onClick={() => step(-1)}><ArrowLeft /></Button>
            <div className="deck-dots">
              {visibleProjects.map(project => (
                <Button key={project.id} type="button" size="icon-sm" variant="ghost"
                  className="deck-dot" aria-label={"Show " + project.title} aria-pressed={project.id === selected.id}
                  onClick={() => selectProject(project.id)}><span /></Button>
              ))}
            </div>
            <Button type="button" variant="outline" size="icon-lg" className="deck-arrow"
              aria-label="Next project" disabled={total < 2} onClick={() => step(1)}><ArrowRight /></Button>
          </div>
          <div className="deck-progress"><span aria-hidden="true">{number(activeIndex + 1)} / {number(total)}</span><span className="sr-only" role="status">Project {activeIndex + 1} of {total}: {selected.title}</span>
            <span className="deck-hint">DRAG OR SWIPE TO EXPLORE</span></div>

          <motion.article key={selected.id} className="deck-summary"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.35 }}>
            <div className="deck-summary-copy">
              <p className="deck-card-number">{number(projects.indexOf(selected) + 1)} / {selected.featured ? "FEATURED PROJECT" : selected.category}</p>
              <h3>{selected.title}</h3>
              <p>{selected.description}</p>
            </div>
            <div className="repo-actions">
              <Button ref={exploreRef} type="button" className="deck-primary" aria-controls="project-detail"
                aria-expanded={detailsOpen} onClick={() => setDetailsOpen(value => !value)}>
                {detailsOpen ? "Hide details" : "Explore project"} <ArrowUpRight />
              </Button>
              {selected.liveUrl && <Button asChild variant="outline"><a href={selected.liveUrl} target="_blank" rel="noreferrer"><ExternalLink /> Live demo</a></Button>}
              {selected.github && <Button asChild variant="outline"><a href={selected.github} target="_blank" rel="noreferrer"><Github /> GitHub</a></Button>}
            </div>
          </motion.article>

          <div id="project-detail">
            <AnimatePresence initial={false}>
              {detailsOpen && (
                <motion.div className="deck-detail-clip" key={selected.id}
                  initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.35 }}>
                  <article className="deck-details" aria-labelledby="project-detail-title">
                    <div className="deck-details-header">
                      <p className="deck-card-number">A CLOSER LOOK / PROJECT OVERVIEW</p>
                      <Button type="button" variant="ghost" size="icon" aria-label="Close project details"
                        onClick={() => { setDetailsOpen(false); exploreRef.current?.focus({ preventScroll: true }); }}><X /></Button>
                    </div>
                    <h3 id="project-detail-title">{selected.title}</h3>
                    <p className="repo-description">{selected.description}</p>
                    <div className="repo-preview"><ProjectImage key={selected.id} project={selected} /></div>
                    <div className="repo-tech-row"><span>Technologies</span><p>{selected.stack.join(" · ")}</p></div>
                    {selected.status && <p className="deck-card-number">STATUS / {selected.status}</p>}
                    <div className="repo-actions">
                      {selected.liveUrl && <Button asChild variant="outline"><a href={selected.liveUrl} target="_blank" rel="noreferrer"><ExternalLink /> View live demo</a></Button>}
                      {selected.github && <Button asChild variant="outline"><a href={selected.github} target="_blank" rel="noreferrer"><Github /> View on GitHub</a></Button>}
                    </div>
                  </article>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      ) : (
        <div className="repository-empty">
          <h3>{hasFilters ? "No projects match your search." : "No projects available."}</h3>
          <p>{hasFilters ? "Try another search or clear the filters." : "Check back when new work is available."}</p>
        </div>
      )}
    </div>
  );
}
