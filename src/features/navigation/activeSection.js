export function getActiveSection(sections, threshold, atBottom) {
  if (!sections.length) return "home";
  if (atBottom) return sections[sections.length - 1].id;
  let active = sections[0].id;
  for (const section of sections) {
    if (section.top <= threshold) active = section.id;
    else break;
  }
  return active;
}
