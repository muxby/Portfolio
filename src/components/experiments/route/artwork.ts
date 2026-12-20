/** Local names for owner art actually used in the experience. */
export const guideSteps = [
  {
    title: "Drag the map",
    note: "Drag from Chicago, or pan with arrow keys. Pinch or use + / − to zoom. Full map shows the whole route.",
    prop: "guide-drag",
  },
  {
    title: "Pick a stop",
    note: "Tap a pin or open States to see a project and its roadside detours.",
    prop: "guide-pin",
  },
  {
    title: "Collect a keychain",
    note: "Open a stop’s field note and collect its keepsake. It stays in this browser.",
    prop: "guide-keychain",
  },
] as const;

export type GuideAsset = (typeof guideSteps)[number]["prop"];

import type { stops } from "./stops";
export type KeyAsset = `key-${(typeof stops)[number]["key"]}`;
export type AtlasIconName =
  | "icon-state"
  | "icon-detour"
  | "icon-collectible"
  | "icon-landmark"
  | "icon-zoom-in"
  | "icon-zoom-out"
  | "icon-center";
export type RoadsideAsset =
  "highway-marker" | "windmill-tower" | "water-tower" | "campground-sign";
