import { useId } from "react";
import "./scene.css";
import { getFinTransform, isBurgundyFin } from "./waveGeometry";

export default function SceneFallback({ reason = "3D rendering is unavailable on this device.", decorative = false }) {
  const gradientId = useId();
  return (
    <div className="wave-fallback" role={decorative ? undefined : "status"}>
      <svg viewBox="0 0 640 320" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0.7">
            <stop stopColor="#76512c" /><stop offset=".35" stopColor="#e6cf9d" />
            <stop offset=".6" stopColor="#b89b5e" /><stop offset="1" stopColor="#78571f" />
          </linearGradient>
        </defs>
        {Array.from({ length: 40 }, (_, i) => {
          const pose = getFinTransform(i, 40);
          const x = 320 + pose.x * 76;
          const y = 165 - pose.y * 48 + pose.z * 19;
          return <path key={i} d={`M${x - 19} ${y + 78 * pose.height} C${x - 43} ${y + 22} ${x + 52} ${y - 12} ${x + 6} ${y - 92 * pose.height}`} stroke={isBurgundyFin(i) ? "#76253f" : `url(#${gradientId})`} strokeWidth="7" fill="none" strokeLinecap="round" />;
        })}
      </svg>
      {!decorative && <p>Static sculpture preview · {reason}</p>}
    </div>
  );
}
