import { describe, expect, it } from "vitest";
import {
  makeDrivableRoad,
  ROAD_EDGE,
  ROAD_LANE_CENTER,
  ROAD_SURFACE_LIFT,
  ROAD_VEHICLE_MAX_SCALE,
  ROAD_WHEEL_CONTACT,
  wheelPlane,
} from "./drivable-road";
import { pathAt, pathPoints } from "./stops";
import { waterfrontPark } from "./world";
import { vehicleParkingEnvelope } from "./vehicle-mesh";

describe("Field Drive paved highway", () => {
  const road = makeDrivableRoad(pathPoints);
  it("preserves existing route mileage and never moves the center more than a tire radius", () => {
    for (let i = 0; i <= 240; i++) {
      const t = i / 240,
        prev = pathAt(t),
        same = road.vehicleAt(t, false, 0);
      expect(Math.hypot(same.x - prev.x, same.z - prev.z)).toBeLessThan(0.081);
    }
  });
  it("is continuous through every bend, with both markings and widths represented", () => {
    let quads = 0,
      white = 0,
      yellow = 0;
    const signed = (a: number[], b: number[], c: number[]) =>
      (b[0]! - a[0]!) * (c[2]! - a[2]!) - (b[2]! - a[2]!) * (c[0]! - a[0]!);
    road.emit(
      () => 0,
      (a, b, c, d, hex) => {
        quads++;
        // The miter does not fold onto itself even at the sharpest turn.
        expect(signed(a, b, c)).toBeLessThan(-1e-10);
        expect(signed(a, c, d)).toBeLessThan(-1e-10);
        if (hex === "dfdac4") white++;
        if (hex === "d6b666") yellow++;
      },
    );
    expect(white).toBe((road.rows.length - 1) * 2);
    expect(yellow).toBeGreaterThan(50);
    expect(yellow).toBeLessThan(road.rows.length * 0.67);
    expect(quads).toBeLessThan(9000);
  });
  it("puts both headings on their own right lane with a margin for vehicle width", () => {
    const halfVehicle = 0.53 * ROAD_VEHICLE_MAX_SCALE;
    expect(ROAD_LANE_CENTER - halfVehicle).toBeGreaterThan(0.016);
    expect(ROAD_EDGE - ROAD_LANE_CENTER - halfVehicle).toBeGreaterThan(0.045);
    for (let i = 1; i < 300; i++) {
      const u = i / 300,
        center = road.vehicleAt(u, false, 0);
      for (const reverse of [false, true]) {
        const v = road.vehicleAt(u, reverse);
        const normal =
          -(v.x - center.x) * Math.sin(v.angle) +
          (v.z - center.z) * Math.cos(v.angle);
        expect(normal).toBeGreaterThan(0.366);
      }
    }
  });
  it("keeps widening within existing roadside obstacle reserves", () => {
    const nodes = pathPoints;
    const gap = (x: number, z: number) =>
      Math.min(
        ...nodes.slice(1).map(([bx, bz], i) => {
          const [ax, az] = nodes[i]!,
            dx = bx - ax,
            dz = bz - az;
          const t = Math.max(
            0,
            Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)),
          );
          return Math.hypot(x - ax - t * dx, z - az - t * dz);
        }),
      );
    let outer = 0;
    road.emit(
      () => 0,
      (...p) => {
        for (const v of p.slice(0, 4))
          if (typeof v !== "string") outer = Math.max(outer, gap(v[0], v[2]));
      },
    );
    expect(outer).toBeGreaterThan(1.1);
    expect(outer).toBeLessThan(1.55);
  });
  it("parks both travel headings with all four camper tires on asphalt at both termini", () => {
    road.emit(
      () => 0,
      () => undefined,
    );
    for (const terminal of [0, 1]) {
      const u = waterfrontPark(terminal, vehicleParkingEnvelope);
      expect(u).toBeGreaterThan(0);
      expect(u).toBeLessThan(1);
      for (const reverse of [false, true]) {
        const { x, z, angle } = road.vehicleAt(u, reverse),
          c = Math.cos(angle),
          s = Math.sin(angle);
        for (const f of [-0.57, 0.57])
          for (const l of [-0.34, 0.34]) {
            const ax = x + (f * c - l * s) * ROAD_VEHICLE_MAX_SCALE,
              az = z + (f * s + l * c) * ROAD_VEHICLE_MAX_SCALE;
            expect(road.deckAt(u, ax, az)).toBeCloseTo(ROAD_SURFACE_LIFT, 7);
          }
      }
    }
  });
  it("samples the rendered deck and fits the four-point wheel plane on inclines", () => {
    const grade = (x: number, z: number) => x * 0.18 + z * 0.07;
    road.emit(grade, () => undefined);
    for (const u of [0.03, 0.25, 0.46, 0.65, 0.84, 0.96]) {
      for (const reverse of [false, true]) {
        const v = road.vehicleAt(u, reverse);
        const floor = (x: number, z: number) => road.deckAt(u, x, z)!;
        expect(floor(v.x, v.z)).toBeCloseTo(
          grade(v.x, v.z) + ROAD_SURFACE_LIFT,
          6,
        );
        const c = Math.cos(v.angle),
          s = Math.sin(v.angle);
        const f = wheelPlane(
          v.x,
          v.z,
          v.angle,
          ROAD_VEHICLE_MAX_SCALE,
          floor,
          0,
        );
        expect(f.y).toBeCloseTo(
          grade(v.x, v.z) + ROAD_SURFACE_LIFT + ROAD_WHEEL_CONTACT,
          6,
        );
        expect(Math.tan(f.pitch)).toBeCloseTo(c * 0.18 + s * 0.07, 6);
        expect(Math.tan(f.roll)).toBeCloseTo(-s * 0.18 + c * 0.07, 6);
      }
    }
  });
});
