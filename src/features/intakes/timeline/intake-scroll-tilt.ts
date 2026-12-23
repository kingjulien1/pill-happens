/** A single passive scroll listener tilts visible intake artwork without rendering React. */
const visible = new Set<HTMLElement>();
const moving = new Set<HTMLElement>();
const samples = new WeakMap<Element, { y: number; time: number }>();
let observer: IntersectionObserver | undefined;
let registered = 0;
let settle: ReturnType<typeof setTimeout>;

function rest() {
  for (const card of moving) card.style.removeProperty("--intake-scroll-angle");
  moving.clear();
}

function onScroll(event: Event) {
  const root =
    event.target === document ? document.scrollingElement : event.target;
  if (!(root instanceof Element)) return;
  const time = performance.now();
  const y = root.scrollTop;
  const previous = samples.get(root);
  samples.set(root, { y, time });
  if (
    !previous ||
    y === previous.y ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;

  // Cap rapid flicks at one sixth-and-a-half of a turn. A resting icon returns
  // to its saved orientation via CSS, independent of its fan or entrance motion.
  const limit = 360 / 6.5;
  const speed =
    (y - previous.y) / Math.max(12, Math.min(60, time - previous.time));
  const angle = Math.max(-limit, Math.min(limit, speed * 5));
  for (const card of visible) {
    if (!root.contains(card) || card.closest('[data-stack-collapsed="true"]'))
      continue;
    card.style.setProperty("--intake-scroll-angle", angle.toFixed(2) + "deg");
    moving.add(card);
  }
  clearTimeout(settle);
  settle = setTimeout(rest, 100);
}

/** React ref for the timestamp present in both recorded cards and receipt previews. */
export function observeIntakeTilt(time: HTMLTimeElement | null) {
  const card = time?.closest<HTMLElement>("[data-intake-card]");
  if (!card || typeof IntersectionObserver === "undefined") return;
  if (!registered++) {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const node = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(node);
        else visible.delete(node);
      }
    });
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    const root = document.scrollingElement;
    if (root) samples.set(root, { y: root.scrollTop, time: performance.now() });
  }
  observer?.observe(card);
  return () => {
    observer?.unobserve(card);
    visible.delete(card);
    moving.delete(card);
    card.style.removeProperty("--intake-scroll-angle");
    if (--registered === 0) {
      observer?.disconnect();
      document.removeEventListener("scroll", onScroll, true);
      clearTimeout(settle);
    }
  };
}
