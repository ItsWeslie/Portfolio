import { useState } from "react";
import { ImageOff } from "lucide-react";

export default function PortfolioImage({ src, alt, className, ...props }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? <img {...props} src={src} alt={alt} className={className} onError={() => setFailed(true)} />
    : <span className={className + " portfolio-image-empty"} role="img" aria-label={alt + " unavailable"}><ImageOff aria-hidden="true" /></span>;
}
