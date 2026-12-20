import { describe, expect, it } from "vitest";
import { overlapLift, type Triangle } from "./pavement-clearance";
describe("Vanishing-point-safe ground clearance under the highway", () => {
  it("catches a slender terrain triangle entirely between the road's sampled vertices", () => {
    const pavement: Triangle = [
      [0, 0.12, 0],
      [1, 0.12, 0],
      [0, 0.12, 1],
    ];
    const skinny: Triangle = [
      [0.31, 0.24, 0.14],
      [0.39, 0.22, 0.12],
      [0.42, 0.25, 0.43],
    ];
    const gain = overlapLift(pavement, skinny);
    expect(gain).toBeCloseTo(0.14, 8);
    expect(
      overlapLift(
        pavement.map(([x, y, z]) => [x, y + gain, z]) as Triangle,
        skinny,
      ),
    ).toBeCloseTo(0, 8);
  });
  it("keeps non-overlapping land, low ground, and view coordinates unchanged", () => {
    const deck: Triangle = [
      [0, 0.12, 0],
      [1, 0.12, 0],
      [0, 0.12, 1],
    ];
    expect(
      overlapLift(deck, [
        [0, 0, 0],
        [2, -0.1, 0],
        [0, 0, 2],
      ]),
    ).toBe(0);
    expect(
      overlapLift(deck, [
        [1.4, 3, 0],
        [2, 4, 0],
        [2.6, 4, 2],
      ]),
    ).toBe(0);
    expect(
      overlapLift(deck, [
        [0.4, 2, 0],
        [0.8, 2, 0],
        [1.5, 2, 0],
      ]),
    ).toBe(0);
  });
});

import { limitGrade } from "./pavement-clearance";
it("backs the repair away at a constant grade without lowering any cleared surface", () => {
  const trail = new Float64Array([0, 0, 0.28, 0, 0]);
  const km = [0, 0.5, 1, 1.25, 2];
  limitGrade(trail, km, 0.2);
  expect(trail[2]).toBe(0.28);
  expect(trail[3]).toBeCloseTo(0.23);
  expect(trail[1]).toBeCloseTo(0.18);
  expect(trail[4]).toBeCloseTo(0.08);
  for (let i = 1; i < km.length; i++)
    expect(Math.abs(trail[i]! - trail[i - 1]!)).toBeLessThanOrEqual(
      0.2 * (km[i]! - km[i - 1]!) + 1e-8,
    );
});
