import { describe, it, expect } from "vitest";
import {
  arrangeMarkers,
  inRect,
  overlaps,
  roadTouches,
  translated,
} from "./site-layout";
import {
  landmarkMeshBounds,
  measureSites,
  measureSatelliteSites,
  previousLandmarkOffsets,
} from "./world";
import { pathPoints, routePoints } from "./stops";

describe("Field Drive scene clearances", () => {
  it("fits all eight landmarks on land outside of the reserved road and vehicle corridor", () => {
    const sites = measureSites();
    expect(sites).toHaveLength(8);
    for (const [i, s] of sites.entries()) {
      expect(inRect(s.at[0], s.at[1], s.limits)).toBe(true);
      expect(roadTouches(s.limits, pathPoints, 1.75), "stop " + (i + 1)).toBe(
        false,
      );
      for (const other of sites.slice(0, i))
        expect(overlaps(s.limits, other.limits, 0.68)).toBe(false);
      const [x, z] = routePoints[i]!;
      expect(Math.hypot(x - s.at[0], z - s.at[1])).toBeLessThan(9.3);
    }
  });
  it("holds all 24 enlarged map sites apart, with independent roadside coordinates", () => {
    const primary = measureSites(),
      satellites = measureSatelliteSites(primary),
      all = [...primary, ...satellites];
    expect(satellites).toHaveLength(16);
    for (const [i, site] of all.entries()) {
      expect(
        roadTouches(site.limits, pathPoints, 1.75),
        "site " + (i + 1),
      ).toBe(false);
      for (const other of all.slice(0, i))
        expect(overlaps(site.limits, other.limits, 0.6)).toBe(false);
    }
    for (const [i, site] of primary.entries()) {
      const a = satellites[i * 2]!,
        b = satellites[i * 2 + 1]!;
      for (const q of [a, b])
        expect(
          Math.hypot(q.at[0] - site.at[0], q.at[1] - site.at[1]) * 4,
        ).toBeGreaterThanOrEqual(10.7);
      expect(
        Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) * 4,
      ).toBeGreaterThan(5);
    }
  });
  it("exposes which old landmark envelopes entered the road corridor", () => {
    const touched = landmarkMeshBounds().flatMap((b, i) => {
      const anchor = routePoints[i]!,
        off = previousLandmarkOffsets[i]!;
      const prev = translated(b, [anchor[0] + off[0], anchor[1] + off[1]]);
      return roadTouches(prev, pathPoints, 1.75) ? [i] : [];
    });
    console.log(
      "Baseline surveyed stop indices in the car clearance:",
      touched.join(", "),
    );
    expect(touched.length).toBeGreaterThan(0);
  });
  it("handles segment end caps, diagonal traffic, and near misses", () => {
    const b = { minX: -1, maxX: 1, minZ: -1, maxZ: 1 };
    expect(
      roadTouches(
        b,
        [
          [-3, -3],
          [3, 3],
        ],
        0.1,
      ),
    ).toBe(true);
    expect(
      roadTouches(
        b,
        [
          [-3, 2],
          [3, 2],
        ],
        1,
      ),
    ).toBe(true);
    expect(
      roadTouches(
        b,
        [
          [-3, 2],
          [3, 2],
        ],
        0.99,
      ),
    ).toBe(false);
    expect(
      roadTouches(
        translated(b, [10, 0]),
        [
          [-3, -3],
          [3, 3],
        ],
        1,
      ),
    ).toBe(false);
  });
  it("moves a district state label clear of an open guide, including its text", () => {
    const anchor: [number, number] = [145, 250];
    const guide = { minX: 195, maxX: 240, minZ: 256, maxZ: 295 };
    const plain = arrangeMarkers([anchor], [guide], -1, 390, 844, false)[0]!;
    const wide = arrangeMarkers([anchor], [guide], -1, 390, 844, false, [
      73,
    ])[0]!;
    expect(plain.hidden).toBe(false);
    expect(wide.hidden).toBe(false);
    const labelBox = (pin: typeof wide) => ({
      minX: pin.x - 16 - (pin.labelLeft ? 73 : 0),
      maxX: pin.x + 16 + (pin.labelLeft ? 0 : 73),
      minZ: pin.y - 16 * 2.3,
      maxZ: pin.y + 3,
    });
    expect(overlaps(labelBox(plain), guide, 4)).toBe(true);
    expect(overlaps(labelBox(wide), guide, 4)).toBe(false);
  });
  it("separates the nearby labels from the vehicle and each other, and quiets inspect clutter", () => {
    const a: [[number, number], [number, number]] = [
      [190, 250],
      [201, 250],
    ];
    const silhouette = { minX: 155, maxX: 225, minZ: 222, maxZ: 265 };
    const m = arrangeMarkers(a, [silhouette], 0, 390, 844, false);
    expect(m.every((p) => !p.hidden)).toBe(true);
    const pinBounds = (p: (typeof m)[number], i: number) => ({
      minX: p.x - 16,
      maxX: p.x + 16 + (i === 0 ? 33 : 0),
      minZ: p.y - 36.8,
      maxZ: p.y + 3,
    });
    expect(overlaps(pinBounds(m[0]!, 0), pinBounds(m[1]!, 1), 4)).toBe(false);
    expect(m.some((p, i) => overlaps(pinBounds(p, i), silhouette, 4))).toBe(
      false,
    );
    expect(arrangeMarkers(a, [silhouette], 0, 390, 844, true)[1]?.hidden).toBe(
      true,
    );
  });
});

import { mill, rotorTowerClearance } from "./windmill-layout";
it("keeps the full windmill blade sweep forward of the tapered tower and attached to the shaft", () => {
  expect(rotorTowerClearance()).toBeGreaterThan(0.15);
  expect(mill.shaftStart).toBeLessThan(mill.towerRadius);
  expect(mill.rotorOffset - mill.rotorHalfThickness).toBeGreaterThan(
    mill.shaftStart,
  );
  expect(mill.rotorOffset + mill.rotorHalfThickness).toBeLessThan(
    mill.shaftEnd,
  );
  for (let i = 0; i < 360; i++) {
    const theta = (i * Math.PI) / 180;
    // The sweep rotates in XY about Z; test a tip and the two thickness extremes.
    const xy = [
      Math.cos(theta) * mill.sweepRadius,
      Math.sin(theta) * mill.sweepRadius,
    ];
    for (const dz of [-mill.rotorHalfThickness, mill.rotorHalfThickness]) {
      const pz = mill.z + mill.rotorOffset + dz;
      expect(Math.hypot(xy[0]!, pz - mill.z)).toBeGreaterThan(mill.towerRadius);
    }
  }
});
