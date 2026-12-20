import { stops } from "./stops";

export const lastStopStorageKey = "mk.field-drive.last-stop.1";
export const lastStopIndex = (value: unknown) =>
  typeof value === "string"
    ? stops.findIndex((stop) => stop.key === value)
    : -1;

export const roadsideStops = [
  { name: "A junction in Chicago" },
  { name: "The moment possession turns" },
  { name: "Between the rows" },
  { name: "The market network" },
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
  { name: "Looking down from above" },
  { name: "A coast-side skywatch" },
] as const satisfies readonly { name: string; prop?: PropName; alt?: string }[];

export type PropName =
  "desert-gas-pump" | "motel-sign" | "weathered-suitcase" | "camper-concept";
