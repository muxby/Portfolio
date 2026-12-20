/** Original periodic combustion voices. Recordings contribute texture, not the rev curve. */
export const engineVoices = [
  {
    sample: "boxer",
    firing: 76,
    accents: [1, 0.72, 0.94, 0.78],
    harmonics: [0.8, -0.34, 0.16, -0.068, 0.025, 0.018],
    impact: 0.077,
    turbulence: 0.28,
    bodyBlend: 0.9,
    sampleBlend: 0.35,
    baseRate: 0.86,
    rateRange: 0.61,
    baseSampleRate: 0.89,
    sampleRateRange: 0.4,
    cutoff: 1180,
    airRange: 1390,
    attack: 0.055,
    revResponse: 0.105,
    throttlePush: 0.14,
    pitchBend: 0.064,
    targetRms: 0.184,
  },
  {
    sample: "diesel",
    firing: 52,
    accents: [1, 0.47, 0.89, 0.62],
    harmonics: [0.86, -0.42, 0.34, -0.22, 0.092, -0.062, 0.043],
    impact: 0.48,
    turbulence: 0.18,
    bodyBlend: 0.95,
    sampleBlend: 0.27,
    baseRate: 0.82,
    rateRange: 0.57,
    baseSampleRate: 0.79,
    sampleRateRange: 0.33,
    cutoff: 1160,
    airRange: 1200,
    attack: 0.096,
    revResponse: 0.152,
    throttlePush: 0.29,
    pitchBend: 0.052,
    targetRms: 0.201,
  },
  {
    sample: "tourer",
    firing: 132,
    accents: [1, 0.88, 0.95, 0.87, 0.97, 0.92],
    harmonics: [0.34, 0.56, -0.34, 0.22, -0.15, 0.11, -0.06, 0.038],
    impact: 0.094,
    turbulence: 0.42,
    bodyBlend: 0.96,
    sampleBlend: 0.092,
    baseRate: 0.77,
    rateRange: 1.18,
    baseSampleRate: 1.1,
    sampleRateRange: 0.46,
    cutoff: 1990,
    airRange: 1930,
    attack: 0.032,
    revResponse: 0.055,
    throttlePush: 0.17,
    pitchBend: 0.142,
    targetRms: 0.164,
  },
] as const;
export type EngineProfile = (typeof engineVoices)[number];
const tau = Math.PI * 2;

export function buildCombustion(profile: EngineProfile, sampleRate: number) {
  // One second comprises a whole number of complete firing sequences.
  const length = Math.floor(sampleRate);
  const audio = new Float32Array(length);
  let seed = profile.firing * 1571;
  let haze = 0,
    body = 0,
    mean = 0;
  // Preroll the identical pseudorandom period to establish cyclic filter state.
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = seed / 2147483648 - 1;
    haze += 0.16 * (n - haze);
    body += 0.019 * (haze - body);
    return haze - body;
  };
  for (let i = 0; i < length; i++) next();
  seed = profile.firing * 1571;
  for (let i = 0; i < length; i++) {
    const t = i / length;
    const flight = t * profile.firing;
    const pulse = Math.floor(flight),
      phase = flight - pulse;
    const sequence = flight / profile.accents.length;
    const a = profile.accents[pulse % profile.accents.length]!;
    const nextPulse = profile.accents[(pulse + 1) % profile.accents.length]!;
    // Ease the outgoing pressure envelope into the next firing, not a step
    // changes at the repeat point (likewise keep the lightly uneven crank phase).
    const end = Math.max(0, (phase - 0.74) / 0.26);
    const accent = a + (nextPulse - a) * end * end * (3 - 2 * end);
    const angle = tau * (flight + 0.018 * Math.sin(tau * sequence));
    let pressure = 0;
    for (let k = 0; k < profile.harmonics.length; k++)
      pressure += profile.harmonics[k]! * Math.sin((k + 1) * angle);
    const crank =
      0.91 + 0.063 * Math.sin(tau * t * 3) + 0.027 * Math.sin(tau * t * 7);
    // Short pressure knock, strongest on the diesel; band-limited seeded exhaust air.
    const attack =
      (1 - Math.exp(-phase * 80)) * Math.exp(-phase * 10) * (1 - end);
    const knock = Math.sin(tau * phase * 7) * attack * profile.impact;
    const air = next() * (0.45 + attack * 1.6) * profile.turbulence;
    const value = pressure * accent * crank + knock + air;
    audio[i] = value;
    mean += value / length;
  }
  let energy = 0;
  for (const x of audio) energy += (x - mean) ** 2;
  const makeup = profile.targetRms / Math.sqrt(energy / length);
  for (let i = 0; i < audio.length; i++) {
    // Tanh bounds rare transient sums without hard digital clipping.
    audio[i] = Math.tanh((audio[i]! - mean) * makeup);
  }
  return audio;
}
