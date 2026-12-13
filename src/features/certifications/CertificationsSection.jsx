import CertificationVault from "../../components/CertificationVault";

export default function CertificationsSection() {
  return (
    <section id="certifications" className="sw-section sw-block">
      <p className="eyebrow">05. CERTIFICATIONS</p>
      <h2>Professional credentials.</h2>
      <p className="section-copy">
        Browse my certifications in Java, software engineering, web development and databases.
      </p>
      <CertificationVault />
    </section>
  );
}
