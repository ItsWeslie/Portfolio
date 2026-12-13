export function filterProjects(projects, query, filter) {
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

export function resolveSelection(projects, selectedId) {
  return projects.find((project) => project.id === selectedId) || projects[0] || null;
}
