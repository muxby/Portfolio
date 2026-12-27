// Boarding and disembarking are shared by the camera and the Foley track.
export const railJourney = { board: 71.1, stop: 85.55 } as const;

// Scroll percentages are shared by the camera, section links and overlays.
export const stops = [
  { id: "top", label: "Alpine meadow", at: 0 },
  { id: "about", label: "About me", at: 14 },
  { id: "toolkit", label: "My toolkit", at: 28 },
  { id: "observatory", label: "Observatory", at: 43 },
  { id: "experience", label: "Studio & experience", at: 51.1 },
  { id: "forest", label: "Railway station", at: 68.5 },
  { id: "railway", label: "Forest railway", at: 71.8 },
  { id: "education", label: "Education", at: 75.7 },
  { id: "certifications", label: "Certifications", at: 82.1 },
  { id: "tree", label: "Ancient tree", at: 91 },
  { id: "beyond", label: "One Thread", at: 100 },
] as const;

export type StopId = (typeof stops)[number]["id"];
// The other waypoints are paired with articles in the static version.
export function scenic(id: StopId) {
  return (
    id === "forest" || id === "railway" || id === "tree" || id === "observatory"
  );
}

export function ramp(x: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
  return t * t * (3 - 2 * t);
}
export function threshold(p: number) {
  // Ease the heavy leaf off the latch, then slow the leading edge as
  // it passes the lens so the opening reads on a narrow phone screen.
  const swing =
    0.45 * ramp(p, 94.25, 95.55) +
    0.37 * ramp(p, 94.6, 97.02) +
    0.18 * ramp(p, 96.4, 97.12);
  return {
    swing: swing * Math.PI * 0.49,
    light: ramp(p, 92.75, 96.45),
  };
}
