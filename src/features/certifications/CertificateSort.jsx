import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";

export default function CertificateSort({ value, onValueChange }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="cert-sort-trigger" aria-labelledby="certificate-sort-label">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="cert-sort-menu" position="popper" align="end" sideOffset={6}>
        <SelectItem value="newest">Newest</SelectItem>
        <SelectItem value="oldest">Oldest</SelectItem>
        <SelectItem value="title">A–Z</SelectItem>
      </SelectContent>
    </Select>
  );
}
