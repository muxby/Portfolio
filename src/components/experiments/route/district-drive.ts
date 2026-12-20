import {
  districtSpur,
  DISTRICT_JUNCTION_U,
  DISTRICT_TERMINAL_U,
} from "./district-spur";
import { distanceAt, driveSeconds, WORLD_SCALE } from "./map-space";

export type DistrictDirection = "out" | "back";
export type DistrictTravel =
  "highway" | "approaching" | "departing" | "district";
export type DistrictTrack = "highway" | "spur";
export type DistrictPosition = { track: DistrictTrack; u: number };
type TripLeg = {
  track: DistrictTrack;
  from: number;
  to: number;
  length: number;
};
export type DistrictTrip = {
  direction: DistrictDirection;
  legs: TripLeg[];
  total: number;
  duration: number;
  start: DistrictPosition;
  end: DistrictPosition;
};

/** The normal tour remains separate. Only an explicit district drive uses these legs. */
export function planDistrictTrip(
  direction: DistrictDirection,
  origin: DistrictPosition,
  chicago: number,
  highwayLength: number,
): DistrictTrip {
  const start =
    direction === "out" &&
    origin.track === "highway" &&
    origin.u > DISTRICT_JUNCTION_U
      ? { track: "highway" as const, u: chicago }
      : origin;
  const end: DistrictPosition =
    direction === "out"
      ? { track: "spur", u: DISTRICT_TERMINAL_U }
      : { track: "highway", u: chicago };
  const legs: TripLeg[] = [];
  function add(track: DistrictTrack, from: number, to: number) {
    const length =
      Math.abs(to - from) *
      (track === "highway" ? highwayLength : districtSpur.length * WORLD_SCALE);
    if (length > 0.0001) legs.push({ track, from, to, length });
  }
  if (start.track === end.track) add(start.track, start.u, end.u);
  else if (direction === "out") {
    add("highway", start.u, DISTRICT_JUNCTION_U);
    add("spur", 0, end.u);
  } else {
    add("spur", start.u, 0);
    add("highway", DISTRICT_JUNCTION_U, end.u);
  }
  const total = legs.reduce((acc, leg) => acc + leg.length, 0);
  return {
    direction,
    legs,
    start,
    end,
    total,
    duration: driveSeconds(total, 1) * 1000,
  };
}

/** Follow physical chainage at constant speed in the middle of the excursion. */
export function districtPositionAt(trip: DistrictTrip, elapsed: number) {
  const distance =
    trip.total * distanceAt(trip.duration ? elapsed / trip.duration : 1);
  let left = distance;
  for (const [i, leg] of trip.legs.entries()) {
    if (left <= leg.length || i === trip.legs.length - 1) {
      return {
        track: leg.track,
        u: leg.from + (leg.to - leg.from) * Math.min(1, left / leg.length),
        reverse: leg.to < leg.from,
        distance,
      };
    }
    left -= leg.length;
  }
  return { ...trip.end, reverse: trip.direction === "back", distance };
}
