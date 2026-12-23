import { toLocalInput } from "@/lib/domain";
import { elapsedLabel } from "./current-lock";

export function ClockTime({
  at,
  zone,
  showDay = false,
}: {
  at: number;
  zone: string;
  showDay?: boolean;
}) {
  const local = toLocalInput(new Date(at), zone);
  return (
    <time dateTime={new Date(at).toISOString()} title={local.replace("T", " ")}>
      {showDay && local.slice(5, 10) + " · "}
      {local.slice(-5)}
    </time>
  );
}

export function fixedDuration(ms: number) {
  return elapsedLabel(Math.max(1000, Math.round(ms / 1000) * 1000)).replace(
    / 0[ms]$/,
    "",
  );
}
