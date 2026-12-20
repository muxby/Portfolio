import { describe, it, expect } from "vitest";
import {
  chapters,
  pathAt,
  pathPoints,
  projectGeo,
  routePoints,
  stops,
  vehicles,
} from "./stops";
import { lastStopIndex, roadsideStops } from "./atlas-navigation";
describe("Field Drive westbound atlas", () => {
  it("makes eight distinct states available and retains the first edition’s souvenirs", () => {
    expect(stops.length).toBe(8);
    expect(new Set(stops.map((s) => s.short)).size).toBe(8);
    expect(stops.map((s) => s.key)).toEqual(
      expect.arrayContaining(["city", "market", "orbit"]),
    );
    expect(vehicles).toHaveLength(3);
  });
  it("places each vehicle endpoint on its stop instead of taking a straight shortcut", () => {
    for (const [i, s] of stops.entries()) {
      const p = pathAt(chapters[i]!);
      const [x, z] = projectGeo(s.lon, s.lat);
      expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(1e-6);
      if (i) expect(chapters[i]).toBeGreaterThan(chapters[i - 1]!);
    }
  });
  it("clamps out-of-range travel and keeps a continuous finite heading", () => {
    expect(pathAt(-1)).toEqual(pathAt(0));
    expect(pathAt(2)).toEqual(pathAt(1));
    for (let j = 1; j <= 200; j++) {
      const a = pathAt((j - 1) / 200),
        b = pathAt(j / 200);
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(1);
      expect(Number.isFinite(b.angle)).toBe(true);
    }
    expect(pathPoints.length).toBeGreaterThan(routePoints.length);
  });
  it("accepts only exact stop keys for resume", () => {
    for (const [index, stop] of stops.entries())
      expect(lastStopIndex(stop.key)).toBe(index);
    for (const bad of [
      null,
      undefined,
      0,
      {},
      ["city"],
      "City",
      " city",
      "https://example.com",
      "../city",
      '["city"]',
    ])
      expect(lastStopIndex(bad)).toBe(-1);
  });
  it("includes one distinct detour per state and assigns owner art to the relevant stops", () => {
    expect(roadsideStops).toHaveLength(stops.length);
    expect(new Set(roadsideStops.map((s) => s.name)).size).toBe(stops.length);
    expect(
      roadsideStops[stops.findIndex((s) => s.region === "Texas")],
    ).toMatchObject({ prop: "desert-gas-pump" });
    expect(
      roadsideStops[stops.findIndex((s) => s.region === "New Mexico")],
    ).toMatchObject({ prop: "motel-sign" });
  });
});
