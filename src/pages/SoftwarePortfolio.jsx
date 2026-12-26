import "../software-portfolio.css";
import "../certification-vault.css";
import "../features/public/public-portfolio.css";
import Navbar from "../features/navigation/Navbar";
import HeroSection from "../features/hero/HeroSection";
import AboutSection from "../features/about/AboutSection";
import ProjectsSection from "../features/projects/ProjectsSection";
import TechStackSection from "../features/stack/TechStackSection";
import EducationSection from "../features/education/EducationSection";
import ExperienceSection from "../features/experience/ExperienceSection";
import CertificationsSection from "../features/certifications/CertificationsSection";
import WesMindShowcase from "../features/wesmind/WesMindShowcase";
import ContactSection from "../features/contact/ContactSection";
import Footer from "../features/footer/Footer";
import usePublicPortfolio from "../services/portfolio/usePublicPortfolio";
import { adaptProjects, adaptCertifications, adaptEducation } from "../services/portfolio/publicApi";

export default function SoftwarePortfolio() {
  const { sections, mediaUrl, retry, demo } = usePublicPortfolio();
  const live = name => sections[name].status === "ready" ? sections[name].data : undefined;
  const profile = live("profile");
  const portraitUrl = profile ? mediaUrl(profile.imageId) : undefined;
  const resumeUrl = demo ? import.meta.env.BASE_URL + "Sam_Resume.pdf" : mediaUrl(live("resume")?.documentId);
  const projects = live("projects");
  const certifications = live("certifications");
  const education = live("education");
  const experiences = live("experiences");
  const showExperience = !!experiences || sections.experiences.status === "error";
  const status = name => ({ status: sections[name].status, retry });

  return (
    <div className="sw-shell">
      <a className="sw-skip-link" href="#main-content" onClick={() => document.getElementById("main-content")?.focus({ preventScroll: true })}>Skip to main content</a>
      <Navbar resumeUrl={resumeUrl} hasExperience={showExperience} profile={profile} />
      <main id="main-content" tabIndex={-1}>
        <HeroSection profile={profile} portraitUrl={portraitUrl} resumeUrl={resumeUrl} resumeStatus={sections.resume.status} {...status("profile")} />
        <AboutSection key={"profile-" + sections.profile.status} profile={profile} portraitUrl={portraitUrl} {...status("profile")} />
        <ProjectsSection key={"projects-" + sections.projects.status} projects={projects && adaptProjects(projects, mediaUrl)} {...status("projects")} />
        <TechStackSection groups={live("technologies")} {...status("technologies")} />
        {showExperience && <ExperienceSection experiences={experiences} {...status("experiences")} />}
        <EducationSection key={"education-" + sections.education.status} records={education && adaptEducation(education)} {...status("education")} />
        <CertificationsSection key={"certifications-" + sections.certifications.status} certifications={certifications && adaptCertifications(certifications, mediaUrl)} {...status("certifications")} />
        <WesMindShowcase />
        <ContactSection profile={profile} {...status("profile")} />
      </main>
      <Footer />
    </div>
  );
}
