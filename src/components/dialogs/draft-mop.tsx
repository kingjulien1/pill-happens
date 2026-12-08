import styles from "./draft-mop.module.css";

/** Lucide's Mop, articulated at its socket so the handle can lead each stroke.
 * The expanded viewBox reserves the entire sweep before the animation starts. */
export function DraftMop({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      className={styles.mop}
      data-compact={compact || undefined}
      viewBox={compact ? "0 0 24 24" : "-4 -3 32 31"}
      fill="none"
      stroke="currentColor"
      strokeWidth={compact ? 2.3125 : 1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {!compact && (
        <path className={styles.trail} d="M1.5 22q6 1.7 16 0" pathLength="1" />
      )}
      <g className={styles.pass}>
        <path
          data-mop-cloth=""
          className={styles.cloth}
          d="M10 22c2.761 0 5-1.79 5-4-4.42 0-4.08-5-8.5-5a1 1 0 1 0 0 9za3 3 0 0 1-3-3"
        />
        <path d="m6.98 13.02 2.665-2.664a1.21 1.21 0 0 1 1.71 0l2.29 2.288a1.21 1.21 0 0 1 0 1.712l-2.088 2.087" />
        <path
          data-mop-handle=""
          className={styles.handle}
          d="M12.5 11.5 22 2"
        />
      </g>
    </svg>
  );
}

/*! Mop paths from https://lucide.dev/icons/mop
 * Copyright (c) Lucide Contributors. ISC License.
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */
