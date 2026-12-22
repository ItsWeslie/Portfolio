export const STUDIO_SECTIONS = [
  { path: "/dashboard", label: "Overview", icon: "overview", group: "Workspace" },
  { path: "/profiles", label: "Profile", icon: "profile", group: "Portfolio" },
  { path: "/projects", label: "Projects", icon: "projects", group: "Portfolio" },
  { path: "/technologies", label: "Technologies", icon: "technologies", group: "Portfolio" },
  { path: "/technology-categories", label: "Tech categories", icon: "categories", group: "Portfolio" },
  { path: "/certifications", label: "Certifications", icon: "certifications", group: "Portfolio" },
  { path: "/experiences", label: "Experience", icon: "experience", group: "Portfolio" },
  { path: "/education", label: "Education", icon: "education", group: "Portfolio" },
  { path: "/social-links", label: "Social links", icon: "social", group: "Portfolio" },
  { path: "/resumes", label: "Resume", icon: "resume", group: "Portfolio" },
  { path: "/media", label: "Media library", icon: "media", group: "Assets" },
];

export const STUDIO_GROUPS = ["Workspace", "Portfolio", "Assets"];

export const SECTION_DESCRIPTIONS = {
  "/profiles": "Manage the name, designation, biography and portrait shown on the portfolio.",
  "/projects": "Manage project details, associated technologies and project visibility.",
  "/technologies": "Manage the technologies displayed across your portfolio.",
  "/technology-categories": "Organize technologies into categories.",
  "/certifications": "Manage certifications, credentials and supporting documents.",
  "/experiences": "Manage your professional experience.",
  "/education": "Manage your academic background.",
  "/social-links": "Manage links to your professional and social profiles.",
  "/resumes": "Manage resume files and choose the active resume.",
  "/media": "Manage uploaded images and documents.",
};

export function getStudioSection(pathname) {
  return STUDIO_SECTIONS.find(section => section.path === pathname);
}
