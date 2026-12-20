import { describe, expect, it } from "vitest";
import { makeDrivableRoad, ROAD_LANE_CENTER } from "./drivable-road";
import { districtSpur, DISTRICT_TERMINAL_U } from "./district-spur";
import { chapters, pathPoints } from "./stops";
import { fitsTurnDeck, planRoadTurnaround, planTurnaround } from "./turnaround";
import { waterfrontPark } from "./world";
import { vehicleParkingEnvelope } from "./vehicle-mesh";

describe("grounded three-point U-turns", () => {
  it("reverses through actual arcs, not a discontinuous facing flip", () => {
    const from = { x: 0, z: 0.49, angle: 0 },
      to = { x: 0, z: -0.49, angle: Math.PI };
    const p = planTurnaround(from, to, (pose) =>
      fitsTurnDeck(pose, 0.55, 0.34, (_x, z) =>
        Math.abs(z) < 1.17 ? 0.12 : undefined,
      ),
    )!;
    expect(p).not.toBeNull();
    expect(p.at(0)).toEqual(from);
    expect(p.at(1)).toEqual(to);
    expect(p.duration).toBeGreaterThan(2_000);
    let pointsMoved = 0;
    for (let i = 1; i <= 250; i++) {
      const a = p.at((i - 1) / 250),
        b = p.at(i / 250);
      const dx = b.x - a.x,
        dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.002) pointsMoved++;
      expect(d).toBeLessThan(0.065);
      expect(
        Math.abs(
          Math.atan2(Math.sin(b.angle - a.angle), Math.cos(b.angle - a.angle)),
        ),
      ).toBeLessThan(0.09);
    }
    expect(pointsMoved).toBeGreaterThan(100);
    expect(planTurnaround(from, to, () => false)).toBeNull();
  });

  it("keeps the actual van axle positions over the main and district decks", () => {
    const highway = makeDrivableRoad(pathPoints);
    highway.emit(
      () => 0,
      () => {},
    );
    districtSpur.emit(
      () => 0,
      () => {},
    );
    for (const { track, u } of [
      ...chapters.map((t) => ({
        track: highway,
        u: waterfrontPark(t, vehicleParkingEnvelope),
      })),
      { track: districtSpur, u: DISTRICT_TERMINAL_U },
    ]) {
      for (const reverse of [false, true]) {
        const from = track.vehicleAt(u, reverse),
          to = track.vehicleAt(u, !reverse);
        const fitsAt =
          (at: number) => (pose: { x: number; z: number; angle: number }) => {
            const c = Math.cos(pose.angle),
              s = Math.sin(pose.angle);
            return [-1, 1].every((i) =>
              [-1, 1].every((j) => {
                const x = (i * 0.561 + 0.031) * 0.86,
                  z = j * 0.326 * 0.86;
                return (
                  track.deckAt(
                    at,
                    pose.x + c * x - s * z,
                    pose.z + s * x + c * z,
                  ) !== undefined
                );
              }),
            );
          };
        const plan = planRoadTurnaround(
          track,
          u,
          from,
          to,
          !reverse,
          ROAD_LANE_CENTER,
          fitsAt,
        );
        expect(plan, "paved turn at " + u.toFixed(3)).not.toBeNull();
        for (let k = 0; k <= 350; k++)
          expect(fitsAt(u)(plan!.at(k / 350))).toBe(true);
        expect(plan!.at(0)).toEqual(from);
        expect(plan!.at(1)).toEqual(to);
      }
    }
  });
});
