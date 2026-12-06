import { Heart } from "lucide-react";
import heartbeat from "./intake-heartbeat.module.css";

const lobeTicks = "m1.25 4.4-1.6-1.1m4.1-.75-.6-1.65";

export function IntakeHeart() {
  return (
    <span className={heartbeat.heart} aria-hidden="true">
      <Heart className={heartbeat.glyph} strokeWidth={3.85} />
      <Heart className={heartbeat.echo} strokeWidth={1.75} />
      <Heart className={heartbeat.afterbeat} strokeWidth={1.25} />
      <svg
        className={heartbeat.signal}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          className={heartbeat.trace}
          pathLength="100"
          strokeWidth="1.6"
          d="M3.22 13h5.5l1.5-2 2 7.3 2-11 2.2 5.7h4.35"
        />
        <circle
          className={heartbeat.traceTip}
          cx="18.23"
          cy="13"
          r="1"
          strokeWidth="1.2"
        />
        <path
          className={heartbeat.beatMarks}
          d={lobeTicks}
          strokeWidth="1.35"
        />
        <g transform="rotate(180 12 12)">
          <path
            className={heartbeat.beatMarks}
            d={lobeTicks}
            strokeWidth="1.35"
          />
        </g>
      </svg>
    </span>
  );
}
