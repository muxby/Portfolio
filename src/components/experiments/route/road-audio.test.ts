import { describe, expect, it } from "vitest";
import { targets, parkedFrame, defaultLevels } from "./road-audio";
import { buildCombustion, engineVoices } from "./engine-voice";

describe("world-driven Field Drive sound", () => {
  it("moves the dry vehicle source with visible x rather than synthesizing a timed pass", () => {
    expect(targets({ ...parkedFrame, pan: -0.75 }).pan).toBeCloseTo(-0.6975);
    expect(targets({ ...parkedFrame, pan: 0.75 }).pan).toBeCloseTo(0.6975);
    expect(targets({ ...parkedFrame, pan: 0 }).pan).toBe(0);
  });
  it("never invents a moving engine or road hiss when the camera pans over a parked car", () => {
    for (const pan of [-1, 0, 1]) {
      const f = targets({ ...parkedFrame, pan });
      expect(f.engine).toBe(0);
      expect(f.road).toBe(0);
    }
  });
  it("fades the car with distance, changes engine rate with speed and ducks the score modestly", () => {
    const near = targets({ ...parkedFrame, speed: 1, proximity: 1 });
    const far = targets({ ...parkedFrame, speed: 1, proximity: 0 });
    const idle = targets(parkedFrame);
    expect(near.engine).toBeGreaterThan(far.engine);
    expect(near.rate).toBeGreaterThan(idle.rate);
    expect(near.air).toBeLessThan(idle.air);
    expect(defaultLevels.music).toBeLessThan(defaultLevels.effects);
  });
  it("uses different source rhythms, rev curves, transients and tonal focus at equal speed", () => {
    const frames = [0, 1, 2].map((vehicle) =>
      targets({ ...parkedFrame, vehicle, speed: 0.72 }),
    );
    const expectedHz = frames.map((f, i) => f.rate * engineVoices[i]!.firing);
    expect(expectedHz[0]).toBeCloseTo(111, 0);
    expect(expectedHz[1]).toBeCloseTo(72, 0);
    expect(expectedHz[2]).toBeGreaterThan(210);
    expect(engineVoices[1]!.throttlePush).toBeGreaterThan(
      engineVoices[0]!.throttlePush,
    );
    expect(engineVoices[2]!.revResponse).toBeLessThan(
      engineVoices[0]!.revResponse,
    );
    expect(frames[2]!.cutoff).toBeGreaterThan(frames[0]!.cutoff);
  });
  it("moves from a low crawl to an audibly higher cruise and falls again for every vehicle", () => {
    for (const vehicle of [0, 1, 2]) {
      const [crawl, building, cruise, slowing] = [0.15, 0.45, 0.95, 0.35].map(
        (speed) => targets({ ...parkedFrame, proximity: 0.55, speed, vehicle }),
      );
      expect(building!.rate / crawl!.rate).toBeGreaterThan(1.25);
      expect(cruise!.rate / crawl!.rate).toBeGreaterThan(1.9);
      expect(cruise!.textureRate / crawl!.textureRate).toBeGreaterThan(1.8);
      expect(cruise!.cutoff / crawl!.cutoff).toBeGreaterThan(2);
      expect(cruise!.engine / crawl!.engine).toBeGreaterThan(3);
      expect(slowing!.rate).toBeLessThan(building!.rate);
    }
  });
  it("generates original finite repeatable voices, with no click at the seam", () => {
    const rate = 8192;
    for (const voice of engineVoices) {
      const data = buildCombustion(voice, rate);
      const energy = data.reduce((sum, x) => sum + x * x, 0) / rate;
      expect(data.length).toBe(rate);
      expect(Math.sqrt(energy)).toBeCloseTo(voice.targetRms, 1);
      expect(data.every((v) => Number.isFinite(v) && Math.abs(v) < 0.7)).toBe(
        true,
      );
      expect(Math.abs(data[0]! - data.at(-1)!)).toBeLessThan(0.075);
      expect(Array.from(data.slice(0, 24))).toEqual(
        Array.from(buildCombustion(voice, rate).slice(0, 24)),
      );
      expect(voice.firing % voice.accents.length).toBe(0);
    }
  });
  it("uses distinct environments and coast only on the coast", () => {
    expect(targets({ ...parkedFrame, stop: 7 }).coast).toBeGreaterThan(0);
    expect(targets({ ...parkedFrame, stop: 2 }).coast).toBe(0);
    expect(targets({ ...parkedFrame, stop: 0 }).reflections).toBeGreaterThan(
      targets({ ...parkedFrame, stop: 4 }).reflections,
    );
  });
});
