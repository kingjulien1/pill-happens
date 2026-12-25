export const INTRO_ENTRY_MS = 840;
export const INTRO_WEAVE_MS = 8200;
export const INTRO_HOLD_MS = 350;
export const INTRO_EXIT_MS = 940;
export const INTRO_EXIT_START_MS = INTRO_ENTRY_MS + INTRO_WEAVE_MS + INTRO_HOLD_MS;
export const INTRO_DURATION_MS = INTRO_EXIT_START_MS + INTRO_EXIT_MS;

const unit = (value: number) => Math.min(1, Math.max(0, value));

/** CSS, WebGL and the projected canvas all use the mount as their time origin. */
export function introPlayback(elapsed: number) {
  return {
    entry: unit(elapsed / INTRO_ENTRY_MS),
    weave: unit((elapsed - INTRO_ENTRY_MS) / INTRO_WEAVE_MS),
    exit: unit((elapsed - INTRO_EXIT_START_MS) / INTRO_EXIT_MS),
  };
}

/** Decide before first paint. Fresh links and history traversals stay immediate. */
export const REFRESH_INTRO_BOOT = `(() => {
  try {
    const root = document.documentElement;
    const nav = performance.getEntriesByType("navigation")[0];
    const reload = nav ? nav.type === "reload" : performance.navigation?.type === 1;
    if ((!reload && root.getAttribute("data-page-refresh-active") !== "restoring")
      || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.setAttribute("data-refresh-intro", "");
    const release = () => {
      root.removeAttribute("data-refresh-intro");
      window.dispatchEvent(new Event("pill:intro-release"));
    };
    // A delayed or failed hydration must never leave the first paint covering the app.
    const deadline = setTimeout(release, 10000);
    window.addEventListener("pill:intro-mounted", () => clearTimeout(deadline), { once: true });
    window.addEventListener("pagehide", release, { once: true });
  } catch { /* Navigation timing is optional. */ }
})();`;
