import { projects } from "@/lib/portfolio-data";
import type { MapPoint } from "./map-space";

/** These are fictional exhibit sites on a real geographic basemap, not work locations. */
const exhibits = [
  {
    id: "10",
    building: "Script Archive",
    at: [-11, -35],
    token: "A",
    color: "#517c83",
    idea: "Look for the uncertain lines: an honest transcription says when it needs another pair of eyes.",
  },
  {
    id: "13",
    building: "Federation Labs",
    at: [-3, -40],
    token: "B",
    color: "#897363",
    idea: "The central hall represents a shared update. The three wings represent separate clients whose raw samples stay local.",
  },
  {
    id: "07",
    building: "Service Exchange",
    at: [4, -32.5],
    token: "C",
    color: "#a46144",
    idea: "Think of the dispatch board as a request moving from a customer to a provider.",
  },
  {
    id: "17",
    building: "Civic Works",
    at: [12.5, -37.5],
    token: "D",
    color: "#65826d",
    idea: "The different levels represent separate workflows for records, equipment and approvals.",
  },
  {
    id: "18",
    building: "Clockworks Theatre",
    at: [20.5, -30],
    token: "E",
    color: "#8d624d",
    idea: "The interlocking wheels are a metaphor for tasks sharing time and coordinating access.",
  },
] as const satisfies readonly {
  id: string;
  building: string;
  at: MapPoint;
  token: string;
  color: string;
  idea: string;
}[];

export const district = exhibits.map((site) => {
  const project = projects.find((entry) => entry.id === site.id)!;
  return {
    ...site,
    project: {
      title: project.title,
      description: project.description,
      path: "/projects#project-" + project.id,
    },
  };
});
export const districtCenter: MapPoint = [4.85, -35.5];
export const districtHub: MapPoint = [7, -28.4];
export const districtPlotRadius = 1.55;
export const districtTracks: MapPoint[][] = district.map(({ at: [x, z] }) => [
  [x, z + districtPlotRadius],
  [x, z + 2.6],
  [x, -27.9 + (x - 7) * 0.085],
]);
districtTracks.push([
  [-11, -29.43],
  [7, -27.9],
  [20.5, -26.7525],
]);

/** A broad, physical northern meadow with a small graded platform in each plot. */
export function districtLift(x: number, z: number) {
  const h = 0.86 * Math.exp(-(((x - 4.5) / 22) ** 2) - ((z + 35.5) / 8.8) ** 2);
  let terraces = 0;
  for (const {
    at: [u, v],
  } of district)
    terraces += 0.36 * Math.exp(-((x - u) ** 2 + (z - v) ** 2) / 10);
  return h + terraces;
}
