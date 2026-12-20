/** An original project atlas. Coordinates are waypoints on a stylised westbound journey, not locations of project work. */
export const stops = [
  {
    key: "city",
    region: "Illinois",
    short: "IL",
    city: "Chicago",
    project: "CityMind",
    tag: "The street grid",
    mile: 0,
    lon: -87.63,
    lat: 41.88,
    mark: "CM",
    color: "#637c60",
    story:
      "From above, a street grid looks orderly. At street level, independent decisions add up to traffic. CityMind builds the agents, pathfinding, planning and optimization algorithms from scratch.",
    detour:
      "Follow one traveller to a junction. A shorter path for that agent does not always mean less traffic for the city.",
  },
  {
    key: "ball",
    region: "Missouri",
    short: "MO",
    city: "St. Louis",
    project: "Ball Possession Tracking",
    tag: "Who has the ball?",
    mile: 298,
    lon: -90.2,
    lat: 38.63,
    mark: "BP",
    color: "#658568",
    story:
      "A possession changes hands faster than a scoreboard can describe. This team project estimates which side has the ball by combining frame-level classifications with sequence decoding.",
    detour:
      "Watch the gap between two confident frames: a defensible possession estimate depends on the sequence, not just a single instant.",
  },
  {
    key: "agri",
    region: "Kansas",
    short: "KS",
    city: "Galena",
    project: "KhetGap",
    tag: "Read between the rows",
    mile: 516,
    lon: -94.64,
    lat: 37.08,
    mark: "KG",
    color: "#8a9562",
    story:
      "On a field image, a gap matters only in the context of a row. KhetGap uses interpretable computer vision to separate vegetation, orient the rows and identify gaps in planting.",
    detour:
      "Changing the orientation of an image should not change the direction of the row in the field. Separate that geometry from the mask.",
  },
  {
    key: "market",
    region: "Oklahoma",
    short: "OK",
    city: "Tulsa",
    project: "Pakistan CPI Network Analysis",
    tag: "The market exchange",
    mile: 642,
    lon: -95.99,
    lat: 36.15,
    mark: "CPI",
    color: "#ad875c",
    story:
      "When prices rise in one Pakistani city, do they move in step elsewhere? This project studies city-level price trends as a network, looking at co-movement across categories.",
    detour:
      "A city that is close in a network need not be close on the map. Co-movement is a relationship, not a cause.",
  },
  {
    key: "work",
    region: "Texas",
    short: "TX",
    city: "Amarillo",
    project: "Ether OS",
    tag: "A place for sources",
    mile: 1005,
    lon: -101.83,
    lat: 35.22,
    mark: "EO",
    color: "#b7835c",
    story:
      "Every good field note needs a source. Ether OS is a research workspace for organizing projects, sources, claims and generated reports in one place.",
    detour:
      "Trace a statement back to its source. A useful workspace makes that return trip possible instead of hiding it behind a polished report.",
  },
  {
    key: "quorum",
    region: "New Mexico",
    short: "NM",
    city: "Albuquerque",
    project: "QuorumKV",
    tag: "A distributed outpost",
    mile: 1303,
    lon: -106.65,
    lat: 35.08,
    mark: "KV",
    color: "#ac7256",
    story:
      "A single record can live in several places. QuorumKV is a Go key-value database built around Raft consensus, with replication, snapshots and a dashboard for observing failures.",
    detour:
      "A cluster can lose a member and still agree. Watch what a majority can confirm before treating an update as durable.",
  },
  {
    key: "sky",
    region: "Arizona",
    short: "AZ",
    city: "Flagstaff",
    project: "SkySight-XAI",
    tag: "The aerial survey",
    mile: 1619,
    lon: -111.65,
    lat: 35.2,
    mark: "SX",
    color: "#a77159",
    story:
      "Aerial images hide familiar things in unfamiliar scales. SkySight-XAI compares a convolutional network and a Vision Transformer, then shows what each relied on for a prediction.",
    detour:
      "An attention map and a class-activation map do not mean the same thing. Inspect them together with the original prediction.",
  },
  {
    key: "orbit",
    region: "California",
    short: "CA",
    city: "Santa Monica",
    project: "HELIOS Orbital",
    tag: "Above the horizon",
    mile: 2448,
    lon: -118.49,
    lat: 34.02,
    mark: "HO",
    color: "#818a72",
    story:
      "At the coast the road gives way to sky. HELIOS Orbital plots satellites, orbital paths and predicted observer passes using public satellite catalogs.",
    detour:
      "An orbit circles the planet, but a pass belongs to an observer. Change where you stand and the view above the horizon changes.",
  },
] as const;
export const vehicles = ["Camper van", "Trail SUV", "Convertible"] as const;
export const PROJECT_TOTAL = stops.length;
export const introDescription =
  "A westbound journey across eight states and eight projects by Mubeen Khalid.";
export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export function projectGeo(lon: number, lat: number): [number, number] {
  const rad = Math.PI / 180,
    n = (Math.sin(29.5 * rad) + Math.sin(45.5 * rad)) / 2,
    c = Math.cos(29.5 * rad) ** 2 + 2 * n * Math.sin(29.5 * rad),
    p0 = Math.sqrt(c - 2 * n * Math.sin(38 * rad)) / n,
    a = (lon + 96) * rad * n,
    p = Math.sqrt(c - 2 * n * Math.sin(lat * rad)) / n;
  return [135 * p * Math.sin(a), 135 * (p * Math.cos(a) - p0)];
}
export const routePoints = stops.map((s) => projectGeo(s.lon, s.lat));
const waypoints: [[number, number], number][] = [];
const shape: [number, number][] = [
  [-87.63, 41.88],
  [-88.1, 41.5],
  [-88.98, 40.5],
  [-89.62, 39.78],
  [-90.2, 38.63],
  [-90.75, 38.49],
  [-91.78, 37.95],
  [-93.3, 37.21],
  [-94.64, 37.08],
  [-94.86, 36.85],
  [-95.24, 36.62],
  [-95.99, 36.15],
  [-97.52, 35.47],
  [-98.89, 35.5],
  [-99.65, 35.21],
  [-100.27, 35.21],
  [-101.83, 35.22],
  [-102.66, 35.27],
  [-103.73, 35.17],
  [-104.68, 34.94],
  [-106.65, 35.08],
  [-107.86, 35.15],
  [-108.74, 35.53],
  [-109.9, 34.9],
  [-110.7, 35.03],
  [-111.65, 35.2],
  [-112.16, 35.24],
  [-113.32, 35.53],
  [-114.06, 35.19],
  [-114.61, 34.84],
  [-116.16, 34.72],
  [-117.02, 34.9],
  [-117.32, 34.54],
  [-117.29, 34.11],
  [-118.14, 34.15],
  [-118.49, 34.02],
];
export const pathPoints = shape.map(([lon, lat]) => projectGeo(lon, lat));
let length = 0;
pathPoints.forEach((p, i) => {
  if (i)
    length += Math.hypot(
      p[0] - pathPoints[i - 1]![0],
      p[1] - pathPoints[i - 1]![1],
    );
  waypoints.push([p, length]);
});
export const chapters = routePoints.map(
  (pt) =>
    waypoints.reduce((best, v) =>
      Math.hypot(v[0][0] - pt[0], v[0][1] - pt[1]) <
      Math.hypot(best[0][0] - pt[0], best[0][1] - pt[1])
        ? v
        : best,
    )[1] / length,
);
export function pathAt(u: number) {
  let dist = clamp(u, 0, 1) * length;
  let i = 1;
  while (i < waypoints.length - 1 && waypoints[i]![1] < dist) i++;
  const [a, da] = waypoints[i - 1]!,
    [b, db] = waypoints[i]!,
    t = (dist - da) / (db - da || 1);
  return {
    x: a[0] + (b[0] - a[0]) * t,
    z: a[1] + (b[1] - a[1]) * t,
    angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
  };
}
