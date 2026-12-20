import { describe, expect, it } from "vitest";
import {
  addSatelliteSight,
  sightLabels,
  type SightBuilder,
} from "./landmark-sights";
import { stops } from "./stops";

describe("Field Drive roadside sights", () => {
  it("offers three distinct named sights at each stop", () => {
    expect(sightLabels).toHaveLength(stops.length);
    const labels = sightLabels.flat();
    expect(new Set(labels).size).toBe(stops.length * 3);
    for (const label of labels) expect(label.trim().length).toBeGreaterThan(4);
  });

  for (const [stop, labels] of sightLabels.entries()) {
    for (const sight of [1, 2] as const) {
      it(`${labels[sight]} fits the local placement envelope`, () => {
        const pts: [number, number, number][] = [];
        const add = (
          lo: [number, number, number],
          hi: [number, number, number],
          hex: string,
        ) => {
          expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
          pts.push(lo, hi);
        };
        const box: SightBuilder["box"] = (x, y, z, w, h, d, hex) => {
          expect(Math.min(w, h, d)).toBeGreaterThan(0);
          add([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], hex);
        };
        addSatelliteSight(
          {
            box,
            rounded: (x, y, z, w, h, d, _r, hex) => box(x, y, z, w, h, d, hex),
            cone: (x, y, z, rx, rz, h, hex, _sides, top = 1) =>
              box(
                x,
                y,
                z,
                Math.max(1, top) * 2 * rx,
                h,
                Math.max(1, top) * 2 * rz,
                hex,
              ),
            face: (a, b, c, hex) => {
              add(a, b, hex);
              add(c, c, hex);
            },
            beam: (ax, ay, az, bx, by, bz, width, hex) => {
              const r = width / 2;
              expect(Math.hypot(bx - ax, by - ay, bz - az)).toBeGreaterThan(0);
              add(
                [
                  Math.min(ax, bx) - r,
                  Math.min(ay, by) - r,
                  Math.min(az, bz) - r,
                ],
                [
                  Math.max(ax, bx) + r,
                  Math.max(ay, by) + r,
                  Math.max(az, bz) + r,
                ],
                hex,
              );
            },
          },
          stop,
          sight,
        );
        expect(pts.length).toBeGreaterThanOrEqual(20);
        for (const [x, y, z] of pts) {
          expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(0.75);
          expect(y).toBeGreaterThanOrEqual(-0.01);
          expect(y).toBeLessThanOrEqual(1.68);
        }
      });
    }
  }
});
