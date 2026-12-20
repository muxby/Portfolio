import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { decodeContinentalTerrain, terrainPoints } from "./continental-terrain";
import {
  districtSpur,
  districtSpurCenterline,
  DISTRICT_JUNCTION_U,
  DISTRICT_TERMINAL_U,
  districtJunctionPaint,
} from "./district-spur";
import { makeDrivableRoad } from "./drivable-road";
import { measureSites, measureSatelliteSites } from "./world";
import { roadTouches } from "./site-layout";
import { pathAt, pathPoints } from "./stops";
describe("Physical access road into the existing northern Project District", () => {
  it("begins on the authored main highway, turns with a real-radius exit, and stops on pavement", () => {
    const route = pathAt(DISTRICT_JUNCTION_U),
      p = districtSpurCenterline[0]!,
      q = districtSpurCenterline[1]!;
    expect(p).toEqual([route.x, route.z]);
    expect(
      Math.abs(Math.atan2(q[1] - p[1], q[0] - p[0]) - route.angle),
    ).toBeLessThan(0.04);
    let worst = 0;
    for (let i = 1; i < districtSpurCenterline.length - 1; i++) {
      const a = districtSpurCenterline[i - 1]!,
        b = districtSpurCenterline[i]!,
        c = districtSpurCenterline[i + 1]!;
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        ex = c[0] - b[0],
        ez = c[1] - b[1];
      const k =
        (2 * Math.abs(dx * ez - dz * ex)) /
        (Math.hypot(dx, dz) *
          Math.hypot(ex, ez) *
          Math.hypot(c[0] - a[0], c[1] - a[1]));
      worst = Math.max(k, worst);
    }
    expect(1 / worst).toBeGreaterThan(2.59);
    expect(districtSpur.length).toBeGreaterThan(25);
    expect((1 - DISTRICT_TERMINAL_U) * districtSpur.length).toBeGreaterThan(
      1.1,
    );
  });
  it("keeps the actual road strip on dry atlas terrain and clear of all 24 existing landmark plots", () => {
    const bytes = readFileSync(
      "public/experiments/route/continental-relief.fdmap",
    );
    const b = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    const t = decodeContinentalTerrain(b);
    const faces = Object.values(t).flatMap((m) => {
      const pts = terrainPoints(m, () => 0);
      return Array.from(
        { length: m.order.length / 3 },
        (_, i) =>
          [
            pts[m.order[i * 3]!]!,
            pts[m.order[i * 3 + 1]!]!,
            pts[m.order[i * 3 + 2]!]!,
          ] as const,
      );
    });
    const dry = (x: number, z: number) =>
      faces.some(([a, b, c]) => {
        if (
          x < Math.min(a[0], b[0], c[0]) - 0.001 ||
          x > Math.max(a[0], b[0], c[0]) + 0.001 ||
          z < Math.min(a[2], b[2], c[2]) - 0.001 ||
          z > Math.max(a[2], b[2], c[2]) + 0.001
        )
          return false;
        const u = b[0] - a[0],
          r = b[2] - a[2],
          s = c[0] - a[0],
          t = c[2] - a[2],
          det = u * t - r * s;
        if (Math.abs(det) < 1e-8) return false;
        const p = ((x - a[0]) * t - (z - a[2]) * s) / det,
          q = ((z - a[2]) * u - (x - a[0]) * r) / det;
        return p >= -1e-6 && q >= -1e-6 && p + q <= 1.000001;
      });
    for (const p of districtSpur.rows)
      for (const s of [-1.17, 0, 1.17])
        expect(dry(p.x + p.nx * s, p.z + p.nz * s)).toBe(true);
    for (const land of [...measureSites(), ...measureSatelliteSites()])
      expect(roadTouches(land.limits, districtSpurCenterline, 1.17)).toBe(
        false,
      );
  });
  it("clips the shared asphalt once and provides a smooth draped deck under both drive directions", () => {
    const main = makeDrivableRoad(pathPoints);
    const grade = (x: number, z: number) =>
      0.8 + 0.037 * Math.sin(x * 0.9) + 0.05 * Math.cos(z * 0.85);
    main.emit(grade, () => undefined);
    const shared = (x: number, z: number) =>
      main.deckAt(DISTRICT_JUNCTION_U, x, z);
    let quads = 0,
      changedLines = 0;
    main.emit(grade, (a, b, c, d, paint) => {
      if (
        paint === "dfdac4" &&
        districtJunctionPaint(paint, a, b, c, d) !== paint
      )
        changedLines++;
    });
    expect(changedLines).toBeGreaterThan(1);
    let overlap = 0;
    districtSpur.emit(
      grade,
      (a, b, c, d) => {
        quads++;
        const x = (a[0] + b[0] + c[0]) * 0.3333333333,
          z = (a[2] + b[2] + c[2]) * 0.3333333333;
        const branch = districtSpur.vehicleAt(0.22, false, 0);
        if (z > branch.z && shared(x, z) !== undefined) overlap++;
      },
      undefined,
      shared,
    );
    expect(quads).toBeGreaterThan(500);
    expect(overlap).toBe(0);
    for (const direction of [false, true]) {
      let previous: number | undefined;
      for (let i = 0; i <= 110; i++) {
        const u = (i / 110) * (DISTRICT_TERMINAL_U - 0.05) + 0.05;
        const v = districtSpur.vehicleAt(u, direction);
        const groundShared = shared(v.x, v.z);
        const y = groundShared ?? districtSpur.deckAt(u, v.x, v.z);
        expect(y).toBeDefined();
        if (previous !== undefined)
          expect(Math.abs(y! - previous)).toBeLessThan(0.135);
        previous = y;
      }
    }
  });
});
