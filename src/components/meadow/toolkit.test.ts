import { expect, it } from "vitest";
import { stops } from "./journey";
import { timeline } from "./portal";
import { scrollFraction, skillPage, toolkit, tourPhase, travelSvh } from "./toolkit";

it("keeps chapter links, resize recovery and reverse scrolling on the same camera path", () => {
  const positions = Array.from({ length: 1001 }, (_, i) => i / 10);
  let last = -1;
  for (const phase of positions) {
    const offset = scrollFraction(phase);
    expect(offset).toBeGreaterThan(last);
    expect(tourPhase(offset)).toBeCloseTo(phase, 8);
    last = offset;
  }
  for (const { at, id } of stops) {
    for (const height of [320, 844, 1080]) {
      const approach = (travelSvh * height) / 100;
      const y = Math.round(approach * scrollFraction(at));
      const view = timeline(y, approach, 24.7 * height, true);
      expect(view.phase).toBeCloseTo(at, 1);
      if (id === "toolkit") expect(skillPage(view.phase, 10)).toBe(0);
    }
  }
  expect(tourPhase(-1)).toBe(0);
  expect(tourPhase(2)).toBe(100);
});

it("gives every skill page equal reading distance and slows only the toolkit", () => {
  const { from, to, fade } = toolkit;
  const offset = (phase: number) => scrollFraction(phase) * travelSvh;
  expect(offset(from)).toBeCloseTo(20 * from);
  expect(travelSvh - offset(to)).toBeCloseTo(20 * (100 - to));
  const start = offset(from + fade);
  const end = offset(to - fade);
  const step = (end - start) / 10;
  expect(step).toBeGreaterThan(60);
  for (let i = 0; i < 10; i++) {
    for (const t of [0.01, 0.5, 0.99]) {
      const phase = tourPhase((start + (i + t) * step) / travelSvh);
      expect(skillPage(phase, 10)).toBe(i);
    }
  }
  expect(skillPage(from, 10)).toBe(0);
  expect(skillPage(to, 10)).toBe(9);
});
