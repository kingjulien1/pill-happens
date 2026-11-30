import { Heart, HeartPulse } from "lucide-react";
import heartbeat from "./intake-heartbeat.module.css";

export function IntakeHeart() {
  return (
    <span className={heartbeat.heart} aria-hidden="true">
      <Heart className={heartbeat.glyph} strokeWidth={3.85} />
      <HeartPulse className={heartbeat.signal} strokeWidth={3.85}>
        <circle
          className={heartbeat.traceTip}
          cx="18.23"
          cy="13"
          r="1"
          strokeWidth="1.2"
        />
        <path
          className={heartbeat.beatMarks}
          d="m1.25 4.4-1.6-1.1m4.1-.75-.6-1.65"
          strokeWidth="1.35"
        />
      </HeartPulse>
    </span>
  );
}
