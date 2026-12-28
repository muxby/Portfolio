import { describe, expect, it } from "vitest";
import { skyAt } from "./cycle";

describe("Campus Atlas local lighting", () => {
  it("uses moonlight overnight and daylight at noon", () => {
    expect(skyAt(0).night).toBe(1);
    expect(skyAt(22).night).toBe(1);
    expect(skyAt(12)).toMatchObject({ night: 0, gold: 0 });
    expect(skyAt(7).gold).toBeGreaterThan(.8);
    expect(skyAt(17).gold).toBeGreaterThan(.6);
    expect(skyAt(18.5).night).toBeCloseTo(.5);
  });

  it("keeps all 30-second lighting steps bounded and continuous", () => {
    let previous = skyAt(0);
    for (let step = 1; step <= 2880; step++) {
      const now = skyAt(step / 120);
      if (now.night < 0 || now.gold < 0 || now.night + now.gold > 1.000001 ||
          Math.abs(now.night - previous.night) > .01 ||
          Math.abs(now.gold - previous.gold) > .01) {
        throw new Error("Invalid sky at step " + step);
      }
      previous = now;
    }
    expect(Math.cos(previous.azimuth)).toBeCloseTo(Math.cos(skyAt(0).azimuth));
  });
});
