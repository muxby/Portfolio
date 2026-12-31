// One camera percentage normally takes 20svh. Give the ten skill pages
// more reading time without moving the bridge or speeding up other scenes.
export const toolkit = { from: 23.7, to: 34.2, fade: 0.7 } as const;
const { from, to, fade } = toolkit;
const stretch = 3.5;
const extra = (to - from - fade) * (stretch - 1);
const length = 100 + extra;
export const travelSvh = Math.round(20 * length);

// Ease into the slower pace across each fade, with a constant rate between
// them. Measure from the nearer end so the exit mirrors the entrance.
const edge = (fade * (1 + stretch)) / 2;
export function scrollFraction(phase: number) {
  if (phase <= from) return phase / length;
  if (phase >= to) return (phase + extra) / length;
  const distance = Math.min(phase - from, to - phase);
  const offset =
    distance < fade
      ? distance + ((stretch - 1) * distance * distance) / (2 * fade)
      : edge + (distance - fade) * stretch;
  return (phase - from < to - phase ? from + offset : to + extra - offset) / length;
}

// The inverse keeps native scrolling, chapter links and viewport resizes
// on the same timeline, including when the visitor scrolls backwards.
export function tourPhase(fraction: number) {
  const offset = Math.min(1, Math.max(0, fraction)) * length;
  if (offset <= from) return offset;
  if (offset >= to + extra) return offset - extra;
  const distance = Math.min(offset - from, to + extra - offset);
  const phase =
    distance < edge
      ? (2 * distance) / (1 + Math.sqrt(1 + (2 * (stretch - 1) * distance) / fade))
      : fade + (distance - edge) / stretch;
  return offset - from < to + extra - offset ? from + phase : to - phase;
}

export function skillPage(phase: number, count: number) {
  const progress = (phase - from - fade) / (to - from - 2 * fade);
  return Math.min(count - 1, Math.max(0, Math.floor(progress * count)));
}
