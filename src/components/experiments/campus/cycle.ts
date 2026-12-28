// Civil time keeps the experience local without requesting coordinates.
// Fixed dawn and dusk are art direction, not an astronomical forecast.
export function skyAt(hour: number) {
  const ramp = (a: number, b: number) => {
    const t = Math.min(1, Math.max(0, (hour - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const daylight = ramp(5, 7) - ramp(17.5, 19.5);
  const noon = ramp(6.5, 9) - ramp(15.5, 18);
  return {
    night: 1 - daylight,
    gold: daylight - noon,
    // Sweep from east to west, returning under moonlight across midnight.
    azimuth: Math.PI * (hour - 12) / 12,
    elevation: 0.23 + 0.56 * noon + 0.32 * (1 - daylight),
  };
}
