import { describe, expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import {
  cameraPose,
  carriage,
  distanceAt,
  doorAt,
  halt,
  platformDistance,
  railFrame,
  railStart,
  railEnd,
  frontAxle,
  trackEnd,
  railLength,
  railDistance,
  altitude,
  trail,
} from "./route";
import { onRay, sourceAspect } from "./alpine";
import { railJourney } from "./journey";
import { contactAt } from "./soundscape";
import { ground } from "./valley";

describe("meadow projection", () => {
  it("reprojects the surveyed field and mountains through the opening camera", () => {
    const pose = cameraPose(0);
    const camera = new PerspectiveCamera(pose.fov, sourceAspect, 0.035, 120);
    camera.position.copy(pose.pos);
    camera.quaternion.copy(pose.rotation);
    camera.updateMatrixWorld();
    for (const [u, v, d] of [
      [0, 0.56, 85],
      [0.35, 0.7, 29],
      [0.65, 0.67, 18],
      [1, 0.3, 92],
    ] as const) {
      const projected = new Vector3(...onRay(u, v, d)).project(camera);
      expect((1 + projected.x) * 0.5).toBeCloseTo(u, 5);
      expect((1 - projected.y) * 0.5).toBeCloseTo(v, 5);
    }
  });
  it("keeps the eye clear of the first hill on the walk downhill", () => {
    for (let i = 0; i <= 120; i++) {
      const { pos } = cameraPose(i / 10);
      expect(pos.y - ground(pos.x, -pos.z)).toBeGreaterThan(1);
    }
  });
});
describe("forest railway", () => {
  it("leaves clearance between the curved track and the station platform", () => {
    for (let i = -35; i <= 35; i++) {
      const { x, d, yaw } = railFrame(halt.d + i / 10);
      const rail = platformDistance(
        x + 0.47 * Math.cos(yaw),
        d + 0.47 * Math.sin(yaw),
      );
      expect(rail).toBeGreaterThan(0.16);
    }
  });
  it("rides about half of the entire winding walk from the studio to the tree", () => {
    let walk = 0;
    for (let i = 851; i <= doorAt * 10; i++) {
      const d = i * 0.1;
      walk += Math.hypot(
        0.1,
        trail(d) - trail(d - 0.1),
        altitude(d) - altitude(d - 0.1),
      );
    }
    const proportion = carriage(doorAt).metres / walk;
    expect(proportion).toBeGreaterThan(0.46);
    expect(proportion).toBeLessThan(0.54);
  });
  it("waits for boarding and opens the gate before the camera crosses the front of the deck", () => {
    expect(carriage(85)).toEqual({
      centre: railStart,
      ride: 0,
      metres: 0,
      gate: 0,
    });
    expect(carriage(railStart).ride).toBe(1);
    expect(carriage(railEnd - 1).gate).toBe(0);
    expect(carriage(railEnd + 1.1).gate).toBe(1);
    expect(carriage(doorAt).centre).toBe(railEnd);
    expect(carriage(doorAt).ride).toBe(0);
    expect(carriage(railEnd).metres).toBe(carriage(doorAt).metres);
  });
  it("parks the leading wheel on the last stretch of rail before unlatching", () => {
    const stop = carriage(distanceAt(railJourney.stop));
    const clearance =
      railLength(trackEnd) - railLength(stop.centre) - frontAxle;
    expect(clearance).toBeGreaterThan(0);
    expect(clearance).toBeLessThan(0.2);
    expect(stop.gate).toBe(0);
    expect(carriage(stop.centre + 0.9).gate).toBe(1);
    expect(carriage(doorAt).centre).toBe(stop.centre);
  });
  it("keeps both the cart and its sound on the same reversible route", () => {
    const poses = [];
    for (let i = 0; i <= 100; i++) {
      const p =
        railJourney.board + ((railJourney.stop - railJourney.board) * i) / 100;
      const d = distanceAt(p);
      const car = carriage(d);
      expect(railDistance(railLength(d))).toBeCloseTo(d, 3);
      expect(car.centre).toBeCloseTo(d, 5);
      expect(car.ride).toBeCloseTo(1, 5);
      poses.push({ p, car });
    }
    for (const { p, car } of poses.reverse())
      expect(carriage(distanceAt(p))).toEqual(car);
    for (const [p, surface] of [
      [68, "leaves"],
      [73, "rail"],
      [84, "rail"],
      [87, "leaves"],
    ] as const) {
      expect(contactAt(p, p + 0.6)?.material).toBe(surface);
      expect(contactAt(p + 0.6, p)).toEqual(contactAt(p, p + 0.6));
    }
  });
});

describe("shelter clearance", () => {
  it("keeps rock footprints away from the wooden gallery on both sides", async () => {
    const { galleryClearance } = await import("./route");
    const f = railFrame(118);
    for (const sign of [-1, 1]) {
      expect(
        galleryClearance(
          f.x + 1.48 * sign * Math.cos(f.yaw),
          f.d + 1.48 * sign * Math.sin(f.yaw),
          0.35,
        ),
      ).toBe(false);
      expect(
        galleryClearance(
          f.x + 5 * sign * Math.cos(f.yaw),
          f.d + 5 * sign * Math.sin(f.yaw),
          0.35,
        ),
      ).toBe(true);
    }
  });
});
