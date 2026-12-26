import { describe, expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { cameraPose, distanceAt, doorAt, stream, studioFloor, trail } from "./route";
import { ground } from "./valley";
import { threshold } from "./journey";

describe("continuous portfolio camera", () => {
  it("advances over a unique trail without a cut or a backward jump", () => {
    let previous = cameraPose(0);
    let minX = Infinity,
      maxX = -Infinity;
    for (let i = 1; i <= 2000; i++) {
      const phase = i / 20;
      const next = cameraPose(phase);
      expect(next.pos.z).toBeLessThan(previous.pos.z);
      expect(next.pos.distanceTo(previous.pos)).toBeLessThan(0.22);
      expect(next.rotation.angleTo(previous.rotation)).toBeLessThan(0.19);
      if (phase > 67 && phase < 90) {
        minX = Math.min(minX, next.pos.x);
        maxX = Math.max(maxX, next.pos.x);
      }
      previous = next;
    }
    expect(maxX - minX).toBeGreaterThan(8);
  });
  it("passes between the bridge rails and through both studio openings", () => {
    for (let i = 290; i < 670; i++) {
      const { pos, distance } = cameraPose(i / 10);
      if (distance > 40 && distance < 48) expect(Math.abs(pos.x)).toBeLessThan(0.97);
      if (Math.abs(distance - 68) < 0.5 || Math.abs(distance - 84) < 0.5) {
        expect(Math.abs(pos.x - (distance < 70 ? 0 : 3.55))).toBeLessThan(0.6);
        expect(pos.y - studioFloor).toBeGreaterThan(1);
        expect(pos.y - studioFloor).toBeLessThan(3.3);
      }
    }
  });
  it("frames the water, exhibits and desk on widescreen and portrait displays", () => {
    const stops = [
      [34.8, new Vector3(4.35, -0.123, -stream(4.35))],
      [50, new Vector3(3.64, studioFloor + 1.6, -74.43)],
      [56.4, new Vector3(-4.68, studioFloor + 1.33, -74.12)],
    ] as const;
    for (const aspect of [16 / 9, 390 / 844]) {
      for (const [phase, target] of stops) {
        const pose = cameraPose(phase, aspect < 1);
        const camera = new PerspectiveCamera(pose.fov, aspect, 0.035, 120);
        camera.position.copy(pose.pos);
        camera.quaternion.copy(pose.rotation);
        camera.updateMatrixWorld();
        const point = target.clone().project(camera);
        expect(Math.abs(point.x)).toBeLessThan(1);
        expect(Math.abs(point.y)).toBeLessThan(1);
        expect(Math.abs(point.z)).toBeLessThan(1);
      }
    }
  });
  it("keeps the camera at walking height along the winding forest floor", () => {
    for (let i = 660; i <= 977; i++) {
      const { pos } = cameraPose(i / 10);
      const clearance = pos.y - ground(pos.x, -pos.z);
      expect(Math.abs(pos.x - trail(-pos.z))).toBeLessThan(0.1);
      expect(clearance).toBeGreaterThan(1.3);
      expect(clearance).toBeLessThan(1.9);
    }
  });
  it("starts closed, opens fully before entry, then turns to watch the door close", () => {
    expect(threshold(94).swing).toBe(0);
    expect(threshold(96).swing).toBeGreaterThan(0);
    expect(distanceAt(97.7)).toBe(doorAt);
    expect(threshold(97.7).veil).toBe(1);
    expect(threshold(97.7).swing).toBeGreaterThan(1.5);
    expect(threshold(98.5).swing).toBe(threshold(97.7).swing);
    expect(new Vector3(0, 0, -1).applyQuaternion(cameraPose(99).rotation).z).toBeCloseTo(1);
    expect(threshold(99.85).swing).toBe(0);
    expect(threshold(100)).toEqual({ swing: 0, light: 0, veil: 0, black: 1 });
  });
  it("retraces poses and hinge states exactly when scrolling in reverse", () => {
    const sample = (p: number) => [cameraPose(p), cameraPose(p, true), threshold(p)];
    const phases = Array.from({ length: 401 }, (_, i) => i * 0.25);
    expect(phases.map(sample)).toEqual(phases.reverse().map(sample).reverse());
  });
});
