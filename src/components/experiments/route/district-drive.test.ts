import { describe, expect, it } from "vitest";
import { makeDrivableRoad, ROAD_LANE_CENTER } from "./drivable-road";
import { districtPositionAt, planDistrictTrip } from "./district-drive";
import {
  districtSpur,
  DISTRICT_JUNCTION_U,
  DISTRICT_TERMINAL_U,
} from "./district-spur";
import { routeWorldLength, WORLD_SCALE } from "./map-space";
import { pathPoints } from "./stops";

const LENGTH = routeWorldLength(pathPoints);
const CHICAGO = 0.016;
const highway = makeDrivableRoad(pathPoints);

describe("connected northern district excursion", () => {
  it("records the separate drivable approach by distance, preserving the existing highway", () => {
    const trip = planDistrictTrip(
      "out",
      { track: "highway", u: CHICAGO },
      CHICAGO,
      LENGTH,
    );
    expect(trip.legs.map((leg) => leg.track)).toEqual(["highway", "spur"]);
    expect(trip.total).toBeCloseTo(
      (DISTRICT_JUNCTION_U - CHICAGO) * LENGTH +
        DISTRICT_TERMINAL_U * districtSpur.length * WORLD_SCALE,
    );
    expect(trip.duration).toBeGreaterThan(9000);
    expect(districtPositionAt(trip, 0)).toMatchObject(trip.start);
    expect(districtPositionAt(trip, trip.duration)).toMatchObject(trip.end);
    const points = Array.from({ length: 51 }, (_, i) =>
      districtPositionAt(trip, (i * trip.duration) / 50),
    );
    expect(points.findIndex((p) => p.track === "spur")).toBeGreaterThan(1);
    expect(
      points.every((p, i) => i === 0 || p.distance >= points[i - 1]!.distance),
    ).toBe(true);
  });

  it("joins the actual right-hand lane near Chicago without a position or facing jump", () => {
    for (const reverse of [false, true]) {
      const a = highway.vehicleAt(
        DISTRICT_JUNCTION_U,
        reverse,
        ROAD_LANE_CENTER,
      );
      const b = districtSpur.vehicleAt(0, reverse, ROAD_LANE_CENTER);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.12);
      expect(
        Math.abs(
          Math.atan2(Math.sin(a.angle - b.angle), Math.cos(a.angle - b.angle)),
        ),
      ).toBeLessThan(0.22);
    }
  });

  it("drives back from the actual location on the spur and stops on the main road", () => {
    const trip = planDistrictTrip(
      "back",
      { track: "spur", u: DISTRICT_TERMINAL_U },
      CHICAGO,
      LENGTH,
    );
    expect(trip.start.track).toBe("spur");
    expect(trip.legs.map((leg) => leg.track)).toEqual(["spur", "highway"]);
    expect(districtPositionAt(trip, trip.duration * 0.5).reverse).toBe(true);
    expect(districtPositionAt(trip, trip.duration)).toMatchObject({
      track: "highway",
      u: CHICAGO,
      reverse: true,
    });
    expect(trip.end.track).toBe("highway");
  });

  it("uses the clearly indicated Chicago departure when the rider opts in farther west", () => {
    const trip = planDistrictTrip(
      "out",
      { track: "highway", u: 0.63 },
      CHICAGO,
      LENGTH,
    );
    expect(trip.start).toEqual({ track: "highway", u: CHICAGO });
    const resumed = planDistrictTrip(
      "out",
      { track: "spur", u: 0.42 },
      CHICAGO,
      LENGTH,
    );
    expect(resumed.legs).toHaveLength(1);
    expect(resumed.start.u).toBe(0.42);
  });
});
