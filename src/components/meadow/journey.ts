// Scroll percentages are shared by the camera, section links and overlays.
export const stops = [
  { id: "top", label: "Alpine meadow", at: 0 },
  { id: "about", label: "About me", at: 14 },
  { id: "work", label: "Selected work", at: 30 },
  { id: "observatory", label: "Observatory", at: 43 },
  { id: "experience", label: "Studio & experience", at: 54 },
  { id: "contact", label: "Contact", at: 61 },
  { id: "forest", label: "Deep forest", at: 70 },
  { id: "tree", label: "Ancient tree", at: 91 },
] as const;

export type StopId = (typeof stops)[number]["id"];
// The other waypoints are paired with articles in the static version.
export function scenic(id: StopId) {
  return id === "forest" || id === "tree" || id === "observatory";
}

export function ramp(x: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
  return t * t * (3 - 2 * t);
}
export function threshold(p: number) {
  const opening = ramp(p, 94.25, 97.12);
  const closing = ramp(p, 98.52, 99.85);
  return {
    swing: (opening - closing) * Math.PI * 0.49,
    light: ramp(p, 94, 96.65) * (1 - ramp(p, 98.02, 98.74)),
    veil: ramp(p, 97.08, 97.68) * (1 - ramp(p, 98, 98.67)),
    black: ramp(p, 99.42, 100),
  };
}
