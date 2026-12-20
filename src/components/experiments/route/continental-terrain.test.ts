import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  decodeContinentalTerrain,
  DRAW_BOARD,
  outerElevation,
  terrainPoints,
  UV_BOARD,
} from "./continental-terrain";
import { constrainMap, WORLD_SCALE } from "./map-space";
import { projectGeo } from "./stops";

const asset = new URL(
  "../../../../public/experiments/route/continental-relief.fdmap",
  import.meta.url,
);
const data = Uint8Array.from(readFileSync(asset)).buffer;
const sheet = decodeContinentalTerrain(data);

describe("Field Drive continental geometry", () => {
  it("enlarges the drawable board and the reachable physical terrain, not the route-scale factor", () => {
    expect(WORLD_SCALE).toBe(4);
    expect((UV_BOARD.halfX * UV_BOARD.halfZ) / (80 * 60)).toBeGreaterThan(2.1);
    expect(DRAW_BOARD.halfX).toBeGreaterThan(UV_BOARD.halfX);
    expect(DRAW_BOARD.halfZ).toBeGreaterThan(UV_BOARD.halfZ);
    const view = constrainMap(
      {
        x: -99 * WORLD_SCALE,
        z: -74 * WORLD_SCALE,
        scale: 6,
        pitch: 0.82,
        yaw: 0,
      },
      { width: 1440, height: 900, factor: 1440 / 96 / WORLD_SCALE },
    );
    expect(Math.abs(view.x) / WORLD_SCALE).toBeGreaterThan(80);
    expect(Math.abs(view.z) / WORLD_SCALE).toBeGreaterThan(60);
  });

  it("contains geographic neighboring land with real triangle elevation, not ocean alone", () => {
    const points = terrainPoints(sheet.neighbors, outerElevation);
    const triangles = sheet.neighbors.order;
    let area = 0;
    const hit = (lon: number, lat: number) => {
      const [x, z] = projectGeo(lon, lat);
      for (let i = 0; i < triangles.length; i += 3) {
        const [a, b, c] = [
          points[triangles[i]!]!,
          points[triangles[i + 1]!]!,
          points[triangles[i + 2]!]!,
        ];
        const ux = b[0] - a[0],
          uz = b[2] - a[2],
          vx = c[0] - a[0],
          vz = c[2] - a[2];
        const dx = x - a[0],
          dz = z - a[2],
          d = ux * vz - uz * vx;
        if (Math.abs(d) < 1e-8) continue;
        const u = (dx * vz - dz * vx) / d,
          v = (ux * dz - uz * dx) / d;
        if (u >= 0 && v >= 0 && u + v <= 1) return true;
      }
      return false;
    };
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [
        points[triangles[i]!]!,
        points[triangles[i + 1]!]!,
        points[triangles[i + 2]!]!,
      ];
      area +=
        Math.abs(
          (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]),
        ) / 2;
    }
    expect(area).toBeGreaterThan(9800);
    expect(Math.max(...points.map((p) => p[1]))).toBeGreaterThan(2.7);
    expect(hit(-114.07, 51.05), "Canadian Rockies foothills").toBe(true);
    expect(hit(-99.13, 19.43), "Central Mexico plateau").toBe(true);
    expect(hit(-78.76, 21.84), "Cuba").toBe(true);
    expect(hit(-142, 36), "open Pacific").toBe(false);
    expect(sheet.states.order.length).toBeGreaterThan(24000);
  });

  it("rejects truncated terrain rather than treating malformed input as a real map", () => {
    expect(() => decodeContinentalTerrain(data.slice(0, -2))).toThrow();
    expect(() => decodeContinentalTerrain(data.slice(0, 12))).toThrow();
  });
});
