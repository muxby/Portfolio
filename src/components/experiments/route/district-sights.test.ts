import { describe, expect, it } from "vitest";
import { addDistrictSight } from "./district-sights";
import {
  addDistrictCampusWings,
  districtCampusEnvelope,
  districtCampusWings,
} from "./district-campus";
import type { SightBuilder } from "./landmark-sights";

describe("Five project-district models", () => {
  it("sculpts original shapes rather than recoloring one mesh, within each roadside pad", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      const coords: number[][] = [];
      const silhouette: string[] = [];
      const sphere = (
        x: number,
        y: number,
        z: number,
        rx: number,
        ry: number,
        rz: number,
      ) => {
        coords.push([x - rx, y - ry, z - rz], [x + rx, y + ry, z + rz]);
      };
      const rect: SightBuilder["box"] = (x, y, z, w, h, d) => {
        sphere(x, y + h / 2, z, w / 2, h / 2, d / 2);
        silhouette.push("box:" + [x, y, z, w, h, d]);
      };
      addDistrictSight(
        {
          box: rect,
          rounded: (x, y, z, w, h, d, r) => {
            sphere(x, y + h / 2, z, w / 2, h / 2, d / 2);
            silhouette.push("bevel:" + [x, y, z, w, h, d, r]);
          },
          cone: (x, y, z, rx, rz, h, _, sides, top = 1) => {
            sphere(
              x,
              y + h / 2,
              z,
              Math.max(1, top) * rx,
              h / 2,
              Math.max(1, top) * rz,
            );
            silhouette.push("cone:" + [x, y, z, rx, rz, h, sides, top]);
          },
          beam: (ax, ay, az, bx, by, bz, w) => {
            sphere(ax, ay, az, w / 2, w / 2, w / 2);
            sphere(bx, by, bz, w / 2, w / 2, w / 2);
            silhouette.push("beam:" + [ax, ay, az, bx, by, bz, w]);
          },
          face: (a, b, c) => {
            const u = b.map((n, j) => n - a[j]!),
              v = c.map((n, j) => n - a[j]!);
            const mul = (i: number, j: number) => u[i]! * v[j]! - u[j]! * v[i]!;
            expect(Math.hypot(mul(0, 1), mul(1, 2), mul(2, 0))).toBeGreaterThan(
              1e-9,
            );
            coords.push(a, b, c);
            silhouette.push("face:" + [...a, ...b, ...c]);
          },
        },
        i,
      );
      expect(silhouette.length).toBeGreaterThan(35);
      for (const [x, y, z] of coords) {
        expect(Math.abs(x!)).toBeLessThanOrEqual(
          districtCampusEnvelope.halfWidth,
        );
        expect(Math.abs(z!)).toBeLessThanOrEqual(
          districtCampusEnvelope.halfDepth,
        );
        expect(y!).toBeGreaterThanOrEqual(-1e-8);
        expect(y!).toBeLessThan(districtCampusEnvelope.maxHeight);
      }
      const shape = silhouette.join(";");
      expect(seen.has(shape)).toBe(false);
      seen.add(shape);
    }
  });
  it("keeps an open entry, positive grounded geometry, and a bounded triangle budget", () => {
    const uniqueBudgets = new Set<number>();
    let total = 0;
    for (let i = 0; i < 5; i++) {
      let estimate = 0;
      let roundedPad = 0;
      const clearEntry = (
        minX: number,
        maxX: number,
        minZ: number,
        maxZ: number,
        maxY: number,
      ) => {
        // The low pavers and stair treads may enter this strip; no door, planter, or
        // building wall may block the final platform-to-district-track connection.
        if (maxY <= 0.105) return;
        expect(
          minX >= 0.42 || maxX <= -0.42 || maxZ <= 1.18 || minZ >= 1.95,
        ).toBe(true);
      };
      const rect = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
      ) => {
        expect(Math.min(w, h, d)).toBeGreaterThan(0);
        clearEntry(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h);
      };
      addDistrictSight(
        {
          box: (x, y, z, w, h, d) => {
            estimate += 10;
            rect(x, y, z, w, h, d);
          },
          rounded: (x, y, z, w, h, d, r) => {
            estimate += 112;
            expect(r).toBeLessThanOrEqual(Math.min(w, d) / 2);
            if (y === 0 && w > 2 && d > 2) roundedPad++;
            rect(x, y, z, w, h, d);
          },
          cone: (x, y, z, rx, rz, h, _, sides = 8, top = 1) => {
            estimate += 3 * sides;
            const a = Math.max(1, top);
            rect(x, y, z, 2 * rx * a, h, 2 * rz * a);
          },
          beam: (x, y, z, a, b, c, w) => {
            estimate += 12;
            expect(Math.hypot(a - x, b - y, c - z)).toBeGreaterThan(1e-8);
            clearEntry(
              Math.min(x, a) - w / 2,
              Math.max(x, a) + w / 2,
              Math.min(z, c) - w / 2,
              Math.max(z, c) + w / 2,
              Math.max(y, b) + w / 2,
            );
          },
          face: (a, b, c) => {
            estimate++;
            const p = [a, b, c];
            clearEntry(
              Math.min(...p.map((v) => v[0])),
              Math.max(...p.map((v) => v[0])),
              Math.min(...p.map((v) => v[2])),
              Math.max(...p.map((v) => v[2])),
              Math.max(...p.map((v) => v[1])),
            );
          },
        },
        i,
      );
      expect(roundedPad).toBe(1);
      expect(estimate).toBeLessThan(9500);
      uniqueBudgets.add(estimate);
      total += estimate;
    }
    expect(total).toBeLessThan(37_000);
    expect(uniqueBudgets.size).toBe(5);
  });

  it("builds two full scale, project-specific separated wings with a clear forecourt", () => {
    const occupiedNames = new Set<string>();
    for (const [site, wings] of districtCampusWings.entries()) {
      const data: Array<[number, number, number]> = [];
      const rect = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
      ) => {
        data.push([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2]);
      };
      addDistrictCampusWings(
        {
          box: rect,
          rounded: rect,
          cone: (x, y, z, rx, rz, h, _, _s, top = 1) =>
            rect(
              x,
              y,
              z,
              2 * rx * Math.max(top, 1),
              h,
              2 * rz * Math.max(top, 1),
            ),
          beam: (x, y, z, xx, yy, zz) => data.push([x, y, z], [xx, yy, zz]),
          face: (a, b, c) => data.push(a, b, c),
        },
        site,
      );
      for (const {
        title,
        at: [x, z],
      } of wings) {
        expect(occupiedNames.has(title)).toBe(false);
        occupiedNames.add(title);
        const exterior = data.filter(
          ([a, b, c]) =>
            Math.abs(x - a) < 0.66 &&
            Math.abs(c - z) < 0.7 &&
            b > 0.1 &&
            c < 1.12,
        );
        expect(exterior.length, title).toBeGreaterThan(28);
        const width =
          Math.max(...exterior.map((p) => p[0])) -
          Math.min(...exterior.map((p) => p[0]));
        const depth =
          Math.max(...exterior.map((p) => p[2])) -
          Math.min(...exterior.map((p) => p[2]));
        expect(width, title).toBeGreaterThan(0.88);
        expect(depth, title).toBeGreaterThan(0.67);
        expect(Math.max(...exterior.map((p) => p[1]))).toBeGreaterThan(0.98);
      }
      expect(
        data.filter(([x, y, z]) => Math.abs(x) < 0.42 && z >= 1.18 && y > 0.1),
      ).toEqual([]);
    }
    expect(occupiedNames.size).toBe(10);
  });
});
