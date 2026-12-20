import { describe, expect, it } from "vitest";
import { targets, parkedFrame, defaultLevels } from "./road-audio";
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
  it("uses distinct environments and coast only on the coast", () => {
    expect(targets({ ...parkedFrame, stop: 7 }).coast).toBeGreaterThan(0);
    expect(targets({ ...parkedFrame, stop: 2 }).coast).toBe(0);
    expect(targets({ ...parkedFrame, stop: 0 }).reflections).toBeGreaterThan(
      targets({ ...parkedFrame, stop: 4 }).reflections,
    );
  });
});
