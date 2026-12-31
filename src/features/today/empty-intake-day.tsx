import { BookOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ItemMedia } from "@/components/ui/item";
import { formatDay } from "@/lib/domain";
import styles from "./empty-intake-day.module.css";

export function EmptyIntakeDay({
  today,
  day,
  onLog,
}: {
  today: boolean;
  day: string;
  onLog?: () => void;
}) {
  if (today)
    return (
      <Button
        className={styles.firstPage}
        variant="ghost"
        onClick={onLog}
        aria-haspopup="dialog"
      >
        <ItemMedia className={styles.bookScene} aria-hidden>
          <ItemMedia className={styles.shadow} />
          <ItemMedia className={styles.book}>
            <ItemMedia className={styles.ribbon} />
            <ItemMedia className={styles.cover}>
              <ItemMedia className={styles.eyes} />
              <ItemMedia className={styles.smile} />
            </ItemMedia>
          </ItemMedia>
        </ItemMedia>
        Start today’s log
      </Button>
    );

  return (
    <div className={styles.archive} data-empty-intake-day>
      <BookOpen size={19} aria-hidden />
      <p>
        No intakes recorded for{" "}
        <time dateTime={day}>
          {formatDay(day, {
            weekday: undefined,
            month: "short",
            day: "numeric",
          })}
        </time>
        .
      </p>
      {onLog && (
        <button
          type="button"
          onClick={onLog}
          aria-label="Log an intake for this day"
          aria-haspopup="dialog"
        >
          <Plus size={18} aria-hidden />
        </button>
      )}
    </div>
  );
}
