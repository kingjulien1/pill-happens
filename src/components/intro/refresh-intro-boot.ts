/** Decide before the first paint. The handoff has already validated any in-app
 * refresh marker. Fresh links and browser history traversals stay immediate. */
export const INTRO_DURATION_MS = Math.round(8000 / (1 + 1 / 7.5));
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
