import { BookOpenText } from "lucide-react";
import styles from "./journal-preview-artwork.module.css";

export function JournalPreviewArtwork() {
  return (
    <span
      aria-hidden="true"
      className={styles.tile}
      data-journal-preview-artwork
    >
      <BookOpenText size={26} strokeWidth={2.25} />
    </span>
  );
}
