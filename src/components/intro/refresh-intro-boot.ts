export const INTRO_DURATION_MS = 6425;
export const INTRO_MOUNT_GRACE_MS = 2200;
export const INTRO_FADE_MS = 480;

/** Decide before first paint. Fresh links and history traversals stay immediate. */
export const REFRESH_INTRO_BOOT = `(() => {
  try {
    const root = document.documentElement;
    const nav = performance.getEntriesByType("navigation")[0];
    const reload = nav ? nav.type === "reload" : performance.navigation?.type === 1;
    if ((!reload && root.getAttribute("data-page-refresh-active") !== "restoring")
      || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.setAttribute("data-refresh-intro", String(performance.now()));
    const release = () => {
      root.removeAttribute("data-refresh-intro");
      window.dispatchEvent(new Event("pill:intro-release"));
    };
    // A delayed or failed hydration must never leave the first paint covering the app.
    const deadline = setTimeout(release, ${INTRO_MOUNT_GRACE_MS});
    window.addEventListener("pill:intro-mounted", () => clearTimeout(deadline), { once: true });
    window.addEventListener("pagehide", release, { once: true });
  } catch { /* Navigation timing is optional. */ }
})();`;
