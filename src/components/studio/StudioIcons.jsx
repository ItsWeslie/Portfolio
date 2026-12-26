import {
  Award, BriefcaseBusiness, FileText, FolderKanban, GraduationCap, Images, Layers3,
  LayoutDashboard, Link2, Tags, UserRound,
} from "lucide-react";

const icons = {
  overview: LayoutDashboard,
  profile: UserRound,
  projects: FolderKanban,
  technologies: Layers3,
  categories: Tags,
  certifications: Award,
  experience: BriefcaseBusiness,
  education: GraduationCap,
  social: Link2,
  resume: FileText,
  media: Images,
};

export default function StudioIcon({ name, ...props }) {
  const Icon = icons[name];
  return Icon ? <Icon aria-hidden="true" {...props} /> : null;
}
