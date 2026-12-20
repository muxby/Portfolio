import type { Bounds } from "./site-layout";

/** Keep the layout solver off the per-frame DOM layout path. The guide is a
 * sibling of the map and may grow when a landmark or mobile disclosure opens. */
export function observeGuide(
  map: HTMLElement | null,
  update: (bounds: Bounds | null) => void,
) {
  if (!map) return () => {};
  let guide: HTMLElement | null = null;
  const measure = () => {
    if (!guide || !guide.getClientRects().length) return update(null);
    const r = guide.getBoundingClientRect(),
      m = map.getBoundingClientRect();
    update({
      minX: r.left - m.left,
      maxX: r.right - m.left,
      minZ: r.top - m.top,
      maxZ: r.bottom - m.top,
    });
  };
  const resize = new ResizeObserver(measure);
  resize.observe(map);
  const notice = () => {
    const next = map.querySelector<HTMLElement>(
      ":scope > :is(.ff-poi, .ff-district-card, .ff-district-journey)",
    );
    if (guide === next) return;
    if (guide) resize.unobserve(guide);
    guide = next;
    if (guide) resize.observe(guide);
    measure();
  };
  const children = new MutationObserver(notice);
  children.observe(map, { childList: true });
  notice();
  return () => {
    children.disconnect();
    resize.disconnect();
  };
}
