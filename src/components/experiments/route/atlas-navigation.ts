import { stops } from "./stops";
import type { RoadsideAsset } from "./artwork";

export const lastStopStorageKey = "mk.field-drive.last-stop.1";
export const lastStopIndex = (value: unknown) =>
  typeof value === "string"
    ? stops.findIndex((stop) => stop.key === value)
    : -1;

export const roadsideStops = [
  {
    name: "A junction in Chicago",
    prop: "highway-marker",
    alt: "Blank, vintage enamel highway shield on a metal post",
  },
  { name: "The moment possession turns" },
  {
    name: "Between the rows",
    prop: "windmill-tower",
    alt: "A galvanized farm windmill on a lattice tower",
  },
  {
    name: "The market network",
    prop: "water-tower",
    alt: "A weathered cylindrical water tower on braced metal supports",
  },
  {
    name: "The roadside filling station",
    prop: "desert-gas-pump",
    alt: "A weathered, red-and-cream roadside gas pump",
  },
  {
    name: "The roadside motel",
    prop: "motel-sign",
    alt: "A weathered vintage roadside motel sign",
  },
  {
    name: "Looking down from above",
    prop: "campground-sign",
    alt: "An aged timber campground sign between two wooden posts",
  },
  { name: "A coast-side skywatch" },
] as const satisfies readonly { name: string; prop?: PropName; alt?: string }[];

export type PropName =
  | "desert-gas-pump"
  | "motel-sign"
  | "weathered-suitcase"
  | "camper-concept"
  | RoadsideAsset;
