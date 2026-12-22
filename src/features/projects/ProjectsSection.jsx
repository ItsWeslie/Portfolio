import ProjectRepositoryExplorer from "../../components/ProjectRepositoryExplorer";

export default function ProjectsSection({ projects, status, retry }) {
  return (
    <section id="projects" className="sw-section sw-block" aria-labelledby="projects-heading">
      <ProjectRepositoryExplorer projects={projects} live={status === "ready"} status={status} retry={retry} />
    </section>
  );
}
