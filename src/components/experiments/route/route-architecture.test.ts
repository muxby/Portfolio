import { describe, expect, it } from "vitest";
import {
  buildChicago,
  buildStLouis,
  buildTulsaMarket,
  buildGasSign,
  buildMotorLodge,
} from "./route-architecture";
import type { ArchitectureBuilder } from "./route-architecture";
import {
  landmarkMeshBounds,
  measureSatelliteSites,
  measureSites,
  originalStopPlotReserves,
} from "./world";
import { overlaps, roadTouches } from "./site-layout";
import { pathPoints } from "./stops";
describe("Distinct architecture on the eight existing Field Drive stops", () => {
  it("uses five differently constructed native assemblies, not a colored instancing loop", () => {
    const builders = [
      buildChicago,
      buildStLouis,
      buildTulsaMarket,
      buildGasSign,
      buildMotorLodge,
    ];
    const seen = new Set<string>();
    for (const build of builders) {
      const geo: string[] = [];
      const record =
        (prefix: string) =>
        (...values: unknown[]) => {
          geo.push(
            prefix +
              JSON.stringify(values.filter((x) => typeof x !== "string")),
          );
        };
      const builder: ArchitectureBuilder = {
        ground: () => 0,
        box: record("box"),
        bevel: record("bevel"),
        column: record("column"),
        face: record("face"),
      };
      build(builder);
      expect(geo.length).toBeGreaterThan(25);
      expect(seen.has(geo.join(";"))).toBe(false);
      seen.add(geo.join(";"));
    }
  });
  it("keeps changed meshes in the original road-checked plot reservations", () => {
    const meshes = landmarkMeshBounds();
    for (const [raw, pad] of Object.entries(originalStopPlotReserves)) {
      if (!pad) throw new Error("Missing plot reservation for stop " + raw);
      const i = Number(raw),
        m = meshes[i]!;
      expect(m.minX, "minX stop " + i).toBeGreaterThanOrEqual(pad.minX - 1e-8);
      expect(m.minZ, "minZ stop " + i).toBeGreaterThanOrEqual(pad.minZ - 1e-8);
      expect(m.maxX, "maxX stop " + i).toBeLessThanOrEqual(pad.maxX + 1e-8);
      expect(m.maxZ, "maxZ stop " + i).toBeLessThanOrEqual(pad.maxZ + 1e-8);
    }
    const sites = [...measureSites(), ...measureSatelliteSites()];
    expect(sites).toHaveLength(24);
    for (const [i, p] of sites.entries()) {
      expect(roadTouches(p.limits, pathPoints, 1.75)).toBe(false);
      for (const q of sites.slice(0, i))
        expect(overlaps(p.limits, q.limits, 0.6)).toBe(false);
    }
  });
});
