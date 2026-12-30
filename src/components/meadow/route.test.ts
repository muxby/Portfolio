import { describe, expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { cameraPose, distanceAt, doorAt, stream, studioFloor, trail, warmupPhases } from "./route";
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
  it("starts closed, opens fully before entry, and keeps facing forward into the next scene", () => {
    expect(threshold(94).swing).toBe(0);
    expect(threshold(96).swing).toBeGreaterThan(0);
    expect(distanceAt(97.7)).toBe(doorAt);
    expect(threshold(97.7).swing).toBeGreaterThan(1.5);
    expect(threshold(98.5).swing).toBe(threshold(97.7).swing);
    expect(new Vector3(0, 0, -1).applyQuaternion(cameraPose(99).rotation).z).toBeCloseTo(-1, 2);
    expect(threshold(100)).toEqual(threshold(97.7));
  });
  it("keeps the opening visible during the swing on a portrait phone", () => {
    const camera = new PerspectiveCamera(60, 390 / 844, 0.035, 120);
    function opening(phase: number) {
      const pose = cameraPose(phase, true);
      camera.position.copy(pose.pos);
      camera.quaternion.copy(pose.rotation);
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      // Project the outer corner of the leaf and the fixed right jamb.
      const corner = new Vector3(2.176, 0, -0.114)
        .applyAxisAngle(new Vector3(0, 1, 0), -threshold(phase).swing)
        .add(new Vector3(-1.09, 3.5, -doorAt + 0.108))
        .project(camera);
      const jamb = new Vector3(1.09, 3.5, -doorAt - 0.052).project(camera);
      return (Math.min(1, jamb.x) - Math.max(-1, corner.x)) / 2;
    }
    expect(opening(95.5)).toBeGreaterThan(0.15);
    expect(opening(96)).toBeCloseTo(0.5, 1);
    expect(opening(96.3)).toBeLessThan(0.9);
    expect(opening(96.5)).toBe(1);
  });
  it("prepares the reflected water, studio, train and both door passes", () => {
    const distances = warmupPhases.map(distanceAt);
    expect(warmupPhases.some((p) => p >= 49.6 && p < 52.45)).toBe(true);
    expect(distances.some((d) => d > 30 && d < 49)).toBe(true);
    expect(distances.some((d) => d > 56 && d < 79)).toBe(true);
    expect(distances.some((d) => d >= 120 && d < 130)).toBe(true);
    const open = warmupPhases.filter((p) => threshold(p).swing > 0.001);
    expect(open.some((p) => distanceAt(p) < 151)).toBe(true);
    expect(open.some((p) => distanceAt(p) >= 151 && p < 97.7)).toBe(true);
  });
  it("retraces poses and hinge states exactly when scrolling in reverse", () => {
    const sample = (p: number) => [cameraPose(p), cameraPose(p, true), threshold(p)];
    const phases = Array.from({ length: 401 }, (_, i) => i * 0.25);
    expect(phases.map(sample)).toEqual(phases.reverse().map(sample).reverse());
  });
});

it("keeps the terrain below every edge of the studio deck", () => {
  for (let d = 65; d <= 85; d += 0.25) {
    for (let x = -9.3; x <= 9.31; x += 0.3) {
      expect(ground(x, d)).toBeLessThan(studioFloor - 0.1);
    }
  }
});
