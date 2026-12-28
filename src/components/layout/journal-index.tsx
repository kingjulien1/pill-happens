import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { BrandMark } from "./brand";
import { directoryLinks } from "./journal-destinations";
import styles from "./journal-index.module.css";

const home = { href: "/", label: "Today", page: "today", icon: CalendarDays };
const frequent = ["today", "history", "medications", "goals", "journal"];
const entries = [home, ...directoryLinks].sort((a, b) => {
  const rank = (key: string) =>
    frequent.includes(key) ? frequent.indexOf(key) : frequent.length;
  return rank(a.page) - rank(b.page);
});

/** One set of links serves the mobile strip and desktop index. The full menu
 * retains account actions, appearance controls, and deep navigation. */
export function JournalIndex({ path }: { path: string }) {
  if (path === "/guide" || path === "/developer-guide") return null;
  return (
    <nav className={styles.index} aria-label="Journal shortcuts">
      <div className={styles.signature}>
        <BrandMark /> pill happens
      </div>
      <ul>
        {entries.map(({ href, label, page, icon: Icon }) => {
          const route = href.split("#")[0];
          const active =
            path === route || (route !== "/" && path.startsWith(route + "/"));
          return (
            <li key={page} data-primary={frequent.includes(page)}>
              <Link
                href={href}
                prefetch={false}
                aria-label={label}
                aria-current={active ? "page" : undefined}
              >
                <Icon aria-hidden="true" />
                <span>
                  {page === "history" ? (
                    "History"
                  ) : page === "medications" ? (
                    <>
                      <span className={styles.fullLabel}>Medications</span>
                      <span className={styles.shortLabel}>Meds</span>
                    </>
                  ) : (
                    label
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
