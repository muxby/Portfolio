import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { projects } from "@/lib/portfolio-data";
import { decodeContinentalTerrain, UV_BOARD } from "./continental-terrain";
import {
  district,
  districtLift,
  districtPlots,
  districtTracks,
} from "./project-district";
import { pathPoints, stops } from "./stops";
import { overlaps, roadTouches } from "./site-layout";
import { districtSpurCenterline } from "./district-spur";

const terrainAsset = new URL(
  "../../../../public/experiments/route/continental-relief.fdmap",
  import.meta.url,
);

describe("northern Field Drive district", () => {
  it("lists five distinct public portfolio records beyond the original eight project stops", () => {
    expect(district).toHaveLength(5);
    expect(new Set(district.map((p) => p.id)).size).toBe(5);
    for (const p of district) {
      expect(p.project.path).toBe("/projects#project-" + p.id);
      expect(p.project.title).toBe(projects.find((q) => q.id === p.id)?.title);
      expect(stops.some((s) => s.project === p.project.title)).toBe(false);
      expect(p.project.description).not.toMatch(/https?:\/\//);
    }
  });

  it("keeps all five separate pads and access trails on new 3D land, away from the original road", () => {
    expect(UV_BOARD.halfZ).toBeGreaterThan(88);
    const source = Uint8Array.from(readFileSync(terrainAsset)).buffer;
    const { neighbors } = decodeContinentalTerrain(source);
    const pts = (i: number) => [
      neighbors.xy[i * 2]! / neighbors.precision,
      neighbors.xy[i * 2 + 1]! / neighbors.precision,
    ];
    const land = (x: number, z: number) => {
      for (let i = 0; i < neighbors.order.length; i += 3) {
        const [a, b, c] = [
          pts(neighbors.order[i]!),
          pts(neighbors.order[i + 1]!),
          pts(neighbors.order[i + 2]!),
        ];
        const ux = b![0]! - a![0]!,
          uz = b![1]! - a![1]!,
          vx = c![0]! - a![0]!,
          vz = c![1]! - a![1]!;
        const dx = x - a![0]!,
          dz = z - a![1]!,
          d = ux * vz - uz * vx;
        if (Math.abs(d) < 1e-7) continue;
        const s = (dx * vz - dz * vx) / d,
          t = (ux * dz - uz * dx) / d;
        if (s >= 0 && t >= 0 && s + t <= 1) return true;
      }
      return false;
    };
    const plots = district.map(({ at: [x, z] }, i) => {
      const { width, depth } = districtPlots[i]!;
      return {
        minX: x - width,
        maxX: x + width,
        minZ: z - depth,
        maxZ: z + depth,
      };
    });
    for (const [i, p] of plots.entries()) {
      for (let u = 0; u <= 8; u++)
        for (let v = 0; v <= 8; v++) {
          const x = p.minX + ((p.maxX - p.minX) * u) / 8,
            z = p.minZ + ((p.maxZ - p.minZ) * v) / 8;
          expect(land(x, z), "dry campus " + district[i]!.building).toBe(true);
        }
      expect(
        roadTouches(p, districtSpurCenterline, 1.4),
        "spur clearance",
      ).toBe(false);
      expect(roadTouches(p, pathPoints, 3)).toBe(false);
      expect(
        districtLift(district[i]!.at[0], district[i]!.at[1]),
      ).toBeGreaterThan(0.65);
      for (const other of plots.slice(0, i))
        expect(overlaps(p, other, 0.81)).toBe(false);
    }
    for (const track of districtTracks)
      for (let i = 1; i < track.length; i++)
        for (let n = 0; n <= 8; n++) {
          const [x, z] = track[i - 1]!,
            [u, v] = track[i]!,
            q = n / 8;
          expect(land(x + (u - x) * q, z + (v - z) * q), "dry footpath").toBe(
            true,
          );
        }
  });
});
