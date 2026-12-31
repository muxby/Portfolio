import { ramp } from "./journey";
import { tourPhase } from "./toolkit";

// The first itinerary is measured in the original percentages so its
// chapter anchors don't move when the second camera track is extended.
export const crossing = 97.7;
export const footerShare = 0.025;
export function timeline(y: number, approach: number, continuation: number, touring = false) {
  const phase = touring
    ? tourPhase(y / approach)
    : Math.max(0, Math.min(100, (100 * y) / approach));
  const progress = (y - approach) / continuation;
  return {
    phase,
    inside: phase >= crossing,
    reveal: ramp(phase, crossing, 99.9),
    push: 1 + 0.16 * ramp(phase, 94, 100) * (1 - ramp(progress, 0, 0.032)),
    story: Math.max(0, Math.min(1, progress / (1 - footerShare))),
    footer: ramp(progress, 1 - footerShare, 1),
  };
}
export function studyOffset(fraction: number, approach: number, continuation: number) {
  if (fraction < 0) return 0;
  return approach + continuation * (fraction > 1 ? 1 : fraction * (1 - footerShare));
}
