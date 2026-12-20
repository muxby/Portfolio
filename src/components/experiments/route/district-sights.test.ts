import { describe, expect, it } from "vitest";
import { addDistrictSight } from "./district-sights";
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
        expect(Math.max(Math.abs(x!), Math.abs(z!))).toBeLessThan(1.45);
        expect(y!).toBeGreaterThanOrEqual(-1e-8);
        expect(y!).toBeLessThan(2.6);
      }
      const shape = silhouette.join(";");
      expect(seen.has(shape)).toBe(false);
      seen.add(shape);
    }
  });
});
