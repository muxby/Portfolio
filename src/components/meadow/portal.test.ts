import { describe, expect, it } from "vitest";
import { timeline, studyOffset } from "./portal";
import { mixAt, playbackPosition, contactAt } from "./soundscape";

describe("continuous chapter track", () => {
  it("keeps the study behind the moving door until the camera reaches the aperture", () => {
    const view = (p: number) => timeline(p * 10, 1000, 1250);
    expect(view(96).inside).toBe(false);
    expect(view(97.7).inside).toBe(true);
    expect(view(97.7).story).toBe(0);
    expect(view(100).push).toBeGreaterThan(view(96).push);
    expect(view(105).push).toBe(1);
    expect(view(100).reveal).toBe(1);
    expect(view(100.01).story).toBeGreaterThan(0);
    expect(view(225).footer).toBe(1);
    expect(view(98).story).toBe(0);
    expect(view(96).reveal).toBe(0);
  });
  it("lands on every camera mark in both directions at different viewport heights", () => {
    for (const h of [844, 768, 420]) {
      for (const fraction of [0, 0.35, 0.1, 0.99, 1, 0.55, 0]) {
        const y = studyOffset(fraction, 20 * h, 24.7 * h);
        expect(timeline(y, 20 * h, 24.7 * h).story).toBeCloseTo(fraction);
      }
    }
    expect(studyOffset(-1, 1600, 1100)).toBe(0);
    expect(studyOffset(2, 1600, 1100)).toBe(2700);
  });
});
describe("reversible audio", () => {
  it("retraces the playhead across loop boundaries", () => {
    const t = playbackPosition(9, 4, 1, 10);
    expect(t).toBe(3);
    expect(playbackPosition(t, 4, -1, 10)).toBe(9);
    expect(playbackPosition(0, 31, -1, 10)).toBe(9);
  });
  it("revisits each contact in reverse without retriggering when still", () => {
    for (const [a, b, name] of [
      [31.1, 31.3, "plank"],
      [50, 50.2, "floor"],
      [68, 68.2, "leaves"],
      [94, 94.4, "latch"],
      [95.1, 95.3, "hinge"],
    ] as const) {
      expect(contactAt(a, b)?.material).toBe(name);
      expect(contactAt(b, a)).toEqual(contactAt(a, b));
      expect(contactAt(a, a)).toBeUndefined();
    }
  });
  it("mixes the creek, room and canopy only in their locations", () => {
    expect(mixAt(0).river).toBe(0);
    expect(mixAt(34).river).toBe(1);
    expect(mixAt(54).room).toBe(1);
    expect(mixAt(54).river).toBe(0);
    expect(mixAt(75).forest).toBe(1);
    expect(mixAt(94).wet).toBeGreaterThan(mixAt(54).wet);
    expect(mixAt(100).wind).toBe(0);
    for (let p = 0; p <= 100; p++) expect(mixAt(p).cutoff).toBeGreaterThan(0);
  });
});
