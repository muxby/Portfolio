import {
  districtSpur,
  DISTRICT_JUNCTION_U,
  DISTRICT_TERMINAL_U,
} from "./district-spur";
import { distanceAt, driveSeconds, WORLD_SCALE } from "./map-space";

export type DistrictDirection = "out" | "back";
export type DistrictTravel =
  "highway" | "approaching" | "entering" | "departing" | "spur" | "district";
export type DistrictTrack = "highway" | "spur";
export type DistrictPosition = { track: DistrictTrack; u: number };
type TripLeg = {
  track: DistrictTrack;
  from: number;
  to: number;
  length: number;
};
type TripTurn = {
  at: number;
  before: number;
  duration: number;
  lengthBefore: number;
};
export type DistrictTrip = {
  direction: DistrictDirection;
  legs: TripLeg[];
  total: number;
  duration: number;
  start: DistrictPosition;
  end: DistrictPosition;
  /** Cars eastbound from the western stops turn around on the Illinois highway before merging. */
  turn?: TripTurn;
};

export const DISTRICT_GATE_U = 0.852;

/** The ordinary eight-stop route remains separate from this optional continuous drive. */
export function planDistrictTrip(
  direction: DistrictDirection,
  origin: DistrictPosition,
  chicago: number,
  highwayLength: number,
  turnDuration = 2500,
): DistrictTrip {
  const start = origin;
  const end: DistrictPosition =
    direction === "out"
      ? { track: "spur", u: DISTRICT_TERMINAL_U }
      : { track: "highway", u: chicago };
  const legs: TripLeg[] = [];
  let turn: TripTurn | undefined;
  function add(track: DistrictTrack, from: number, to: number) {
    const length =
      Math.abs(to - from) *
      (track === "highway" ? highwayLength : districtSpur.length * WORLD_SCALE);
    if (length > 0.0001) legs.push({ track, from, to, length });
    return length;
  }
  if (start.track === end.track) add(start.track, start.u, end.u);
  else if (direction === "out") {
    if (start.u > DISTRICT_JUNCTION_U) {
      // Enter the northbound ramp in its correct westbound approach direction.
      // This is an actual return on the highway, not a relocation to Chicago.
      const lengthBefore = add("highway", start.u, chicago);
      turn = {
        at: chicago,
        before: driveSeconds(lengthBefore, 1) * 1000,
        duration: turnDuration,
        lengthBefore,
      };
      add("highway", chicago, DISTRICT_JUNCTION_U);
    } else {
      add("highway", start.u, DISTRICT_JUNCTION_U);
    }
    add("spur", 0, end.u);
  } else {
    add("spur", start.u, 0);
    add("highway", DISTRICT_JUNCTION_U, end.u);
  }
  const total = legs.reduce((acc, leg) => acc + leg.length, 0);
  const duration = turn
    ? turn.before +
      turn.duration +
      driveSeconds(total - turn.lengthBefore, 1) * 1000
    : driveSeconds(total, 1) * 1000;
  return {
    direction,
    legs,
    start,
    end,
    total,
    duration,
    ...(turn ? { turn } : {}),
  };
}

type DriveSample = DistrictPosition & {
  reverse: boolean;
  distance: number;
  turnProgress?: number;
};

/** One speed ramp into and out of the marked turnaround, no position discontinuity. */
export function districtPositionAt(
  trip: DistrictTrip,
  elapsed: number,
): DriveSample {
  const { turn } = trip;
  let distance: number;
  if (turn) {
    const after = turn.before + turn.duration;
    if (elapsed < turn.before)
      distance = turn.lengthBefore * distanceAt(elapsed / turn.before);
    else if (elapsed < after)
      return {
        track: "highway",
        u: turn.at,
        reverse: false,
        distance: turn.lengthBefore,
        turnProgress: (elapsed - turn.before) / turn.duration,
      };
    else
      distance =
        turn.lengthBefore +
        (trip.total - turn.lengthBefore) *
          distanceAt((elapsed - after) / (trip.duration - after));
  } else
    distance =
      trip.total * distanceAt(trip.duration ? elapsed / trip.duration : 1);

  let left = distance;
  for (const [i, leg] of trip.legs.entries()) {
    if (left < leg.length || i === trip.legs.length - 1)
      return {
        track: leg.track,
        u: leg.from + (leg.to - leg.from) * Math.min(1, left / leg.length),
        reverse: leg.to < leg.from,
        distance,
      };
    left -= leg.length;
  }
  return { ...trip.end, reverse: trip.direction === "back", distance };
}
