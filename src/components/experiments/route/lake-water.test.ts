import { describe, expect, it } from "vitest";
import { UV_BOARD } from "./continental-terrain";
import { lakeInFrame, WATER_IDLE_MS, waterPhase } from "./lake-water";

describe("Project District lake rendering", () => {
  it("advances a seamless clock at a bounded idle cadence", () => {
    expect(WATER_IDLE_MS).toBeGreaterThanOrEqual(80);
    expect(waterPhase(0)).toBe(0);
    expect(waterPhase(8_700)).toBeCloseTo(Math.PI);
    expect(waterPhase(17_400)).toBe(0);
    expect(waterPhase(17_400 * 13 + 840)).toBeCloseTo(waterPhase(840));
  });

  it("only wakes the visible map when enough of the water plate projects into frame", () => {
    const project = (x: number, y: number, z: number): [number, number] => {
      expect(y).toBe(UV_BOARD.y);
      return [740 + 25 * x, 560 + 9 * z];
    };
    expect(lakeInFrame(project, 1440, 900)).toBe(true);
    expect(
      lakeInFrame(
        (x, y, z) => {
          const [a, b] = project(x, y, z);
          return [a + 1600, b];
        },
        1440,
        900,
      ),
    ).toBe(false);
    expect(
      lakeInFrame(
        (x, y, z) => {
          const [a, b] = project(x, y, z);
          return [a, b - 245];
        },
        1440,
        900,
      ),
    ).toBe(false);
    expect(lakeInFrame((_x, _y, z) => [1433, 600 + z], 1440, 900)).toBe(false);
  });
});
