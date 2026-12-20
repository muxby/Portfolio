import { expect, it } from "vitest";
import { pathPoints, routePoints } from "./stops";
import {
  constrainMap,
  driveSeconds,
  distanceAt,
  mapGroundAt,
  mapProject,
  firstLegCamera,
  fullMapCamera,
  routeWorldLength,
  UV_BOARD,
  WORLD_SCALE,
} from "./map-space";
it("expands each route leg and travels physically instead of using one short animation", () => {
  const one = routeWorldLength(pathPoints) / WORLD_SCALE;
  expect(routeWorldLength(pathPoints) / one).toBe(4);
  expect(driveSeconds(routeWorldLength(pathPoints), 1)).toBeGreaterThan(28);
  expect(driveSeconds(routeWorldLength(pathPoints), 0.3)).toBeCloseTo(
    driveSeconds(routeWorldLength(pathPoints), 0.1) * 3,
  );
  expect(distanceAt(0)).toBe(0);
  expect(distanceAt(0.5)).toBe(0.5);
  expect(distanceAt(1)).toBe(1);
});
it("does not expose the physical rectangular boundary on extreme viewports, at every pan corner", () => {
  for (const [width, height] of [
    [390, 844],
    [360, 1000],
    [1440, 900],
    [2560, 720],
    [900, 390],
  ] as const) {
    const factor =
      Math.min(
        width / (width < 650 ? 30 : 96),
        height / (width < 650 ? 42 : 49),
      ) / WORLD_SCALE;
    const f = { width, height, factor };
    for (const depthCoefficient of [0, 0.0072])
      for (const pitch of [0.59, 0.78, 1.05])
        for (const yaw of [-0.26, 0, 0.43])
          for (const sign of [
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ]) {
            const c = constrainMap(
              { x: 1e7 * sign[0]!, z: 1e7 * sign[1]!, scale: 0.75, pitch, yaw },
              { ...f, depthCoefficient },
            );
            for (const [x, y] of [
              [0, 0],
              [width, 0],
              [0, height],
              [width, height],
            ]) {
              const [a, b] = mapGroundAt(c, { ...f, depthCoefficient }, x!, y!);
              expect(Math.abs(a / WORLD_SCALE)).toBeLessThan(
                UV_BOARD.halfX - 0.9,
              );
              expect(Math.abs(b / WORLD_SCALE)).toBeLessThan(
                UV_BOARD.halfZ - 0.9,
              );
              const [px, py] = mapProject(
                c,
                { ...f, depthCoefficient },
                a / WORLD_SCALE,
                UV_BOARD.y,
                b / WORLD_SCALE,
              );
              expect(px).toBeCloseTo(x!, 4);
              expect(py).toBeCloseTo(y!, 4);
            }
          }
  }
});

it("shows both northeast stops on the closer arrival without an exposed edge", () => {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    const factor =
      Math.min(
        width / (width < 650 ? 30 : 96),
        height / (width < 650 ? 42 : 49),
      ) / WORLD_SCALE;
    const f = { width, height, factor };
    const c = firstLegCamera(routePoints[0]!, f);
    expect(c.scale).toBeGreaterThan(1.45);
    expect(c.scale).toBeLessThan(1.72);
    for (const [x, z] of routePoints.slice(0, 2)) {
      const [px, py] = mapProject(c, f, x, 0.9, z);
      expect(px).toBeGreaterThan(24);
      expect(px).toBeLessThan(width - 24);
      expect(py).toBeGreaterThan(80);
      expect(py).toBeLessThan(height - 210);
    }
  }
});

it("fits all eight state anchors and the continuous route in portrait and wide overviews", () => {
  for (const [width, height] of [
    [320, 568],
    [360, 760],
    [390, 844],
    [414, 896],
    [650, 360],
    [1440, 900],
    [2200, 690],
  ] as const)
    for (const depthCoefficient of [0, 0.0072]) {
      const factor =
        Math.min(
          width / (width < 650 ? 30 : 96),
          height / (width < 650 ? 42 : 49),
        ) / WORLD_SCALE;
      const f = { width, height, factor, depthCoefficient };
      const c = fullMapCamera(pathPoints, f);
      if (width < 650 && height > width * 1.12)
        expect(Math.abs(c.yaw)).toBeGreaterThan(0.72);
      for (const [x, z] of [...pathPoints, ...routePoints]) {
        const [a, b] = mapProject(c, f, x, 1.12, z);
        expect(
          a,
          JSON.stringify({ width, height, depthCoefficient, c }),
        ).toBeGreaterThan(23);
        expect(a).toBeLessThan(width - 23);
        expect(b).toBeGreaterThan(72);
        expect(b).toBeLessThan(height - 68);
      }
      for (const [x, y] of [
        [0, 0],
        [width, 0],
        [0, height],
        [width, height],
      ]) {
        const [a, b] = mapGroundAt(c, f, x!, y!);
        expect(Math.abs(a / WORLD_SCALE)).toBeLessThan(UV_BOARD.halfX - 0.9);
        expect(Math.abs(b / WORLD_SCALE)).toBeLessThan(UV_BOARD.halfZ - 0.9);
      }
    }
});
