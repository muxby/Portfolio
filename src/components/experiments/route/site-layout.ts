export type XZ = [number, number];
export type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number };
export type Footprint = { at: XZ; limits: Bounds };

export const overlaps = (a: Bounds, b: Bounds, margin = 0) =>
  a.minX < b.maxX + margin &&
  a.maxX > b.minX - margin &&
  a.minZ < b.maxZ + margin &&
  a.maxZ > b.minZ - margin;

export function translated(b: Bounds, at: XZ): Bounds {
  return {
    minX: b.minX + at[0],
    maxX: b.maxX + at[0],
    minZ: b.minZ + at[1],
    maxZ: b.maxZ + at[1],
  };
}

export function inRect(x: number, z: number, b: Bounds, margin = 0) {
  return (
    x >= b.minX - margin &&
    x <= b.maxX + margin &&
    z >= b.minZ - margin &&
    z <= b.maxZ + margin
  );
}

/** Slab intersection, including tangent contacts and end-cap allowances. */
export function roadTouches(bounds: Bounds, road: XZ[], clearance: number) {
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1]!,
      b = road[i]!;
    let from = 0,
      until = 1;
    const xs = [
      [a[0], b[0] - a[0], bounds.minX - clearance, bounds.maxX + clearance],
      [a[1], b[1] - a[1], bounds.minZ - clearance, bounds.maxZ + clearance],
    ] as const;
    for (const [o, d, min, max] of xs) {
      if (Math.abs(d) < 1e-9) {
        if (o < min || o > max) {
          from = 1;
          until = 0;
        }
        continue;
      }
      const x = (min - o) / d,
        y = (max - o) / d;
      from = Math.max(from, Math.min(x, y));
      until = Math.min(until, Math.max(x, y));
    }
    if (from <= until) return true;
  }
  return false;
}

export function placementFor(
  models: Bounds[],
  anchors: XZ[],
  road: XZ[],
  preferences: XZ[],
  dry: (x: number, z: number) => boolean,
  roadClearance: number,
  options: {
    occupied?: Footprint[];
    minRadius?: number;
    maxRadius?: number;
    margin?: number;
  } = {},
): Footprint[] {
  const assigned: Footprint[] = [];
  // Put the coastal endpoints down first. They have fewer valid choices than inland locations.
  const order = [
    0,
    anchors.length - 1,
    ...anchors.slice(1, -1).map((_, i) => i + 1),
  ];
  for (const i of order) {
    const anchor = anchors[i]!,
      preference = preferences[i]!,
      model = models[i]!;
    const needle = Math.atan2(preference[1], preference[0]);
    let winner: Footprint | undefined,
      score = Infinity;
    for (
      let radius = options.minRadius ?? 3.2;
      radius <= (options.maxRadius ?? 9.2);
      radius += 0.37
    ) {
      if (radius * 1.08 > score) break;
      for (let j = 0; j < 24; j++) {
        const rotation = ((j % 2 ? -1 : 1) * Math.ceil(j / 2) * Math.PI) / 12;
        const a = needle + rotation;
        const at: XZ = [
          anchor[0] + Math.cos(a) * radius,
          anchor[1] + Math.sin(a) * radius,
        ];
        const limits = translated(model, at);
        const cost = radius * 1.08 + Math.abs(rotation) * 0.98;
        if (
          cost >= score ||
          roadTouches(limits, road, roadClearance) ||
          assigned.some(
            (p) => p && overlaps(p.limits, limits, options.margin ?? 0.68),
          ) ||
          options.occupied?.some((p) =>
            overlaps(p.limits, limits, options.margin ?? 0.68),
          )
        )
          continue;
        if (
          !dry(at[0], at[1]) ||
          !dry(limits.minX, limits.minZ) ||
          !dry(limits.minX, limits.maxZ) ||
          !dry(limits.maxX, limits.minZ) ||
          !dry(limits.maxX, limits.maxZ)
        )
          continue;
        score = cost;
        winner = { at, limits };
      }
    }
    if (!winner) throw new Error("No dry roadside placement for stop " + i);
    assigned[i] = winner;
  }
  return assigned;
}

export type Marker = {
  x: number;
  y: number;
  hidden: boolean;
  labelLeft?: true;
};

export function arrangeMarkers(
  anchors: XZ[],
  obstacles: Bounds[],
  selected: number,
  width: number,
  height: number,
  closeUp: boolean,
  labelWidths?: readonly number[],
): Marker[] {
  const seen: Bounds[] = [];
  const output: Marker[] = anchors.map(([x, y]) => ({ x, y, hidden: true }));
  const dims = width < 650 ? 16 : 18;
  const first =
    selected >= 0
      ? [selected, ...anchors.keys()].filter((v, i, a) => a.indexOf(v) === i)
      : [...anchors.keys()];
  for (const i of first) {
    const [x, y] = anchors[i]!;
    if (
      x < -14 ||
      x > width + 14 ||
      y < 63 ||
      y > height + 15 ||
      (closeUp && i !== selected)
    )
      continue;
    // Prefer the near edge of the route. If a car or another pin is there, find a nearby empty pocket.
    const pockets = [
      [0, 35],
      [-32, 30],
      [33, 30],
      [-48, 18],
      [48, 18],
      [0, -18],
      [-29, -20],
      [29, -20],
      [-50, -13],
      [50, -13],
      [-62, 43],
      [62, 43],
      [0, 64],
      [-37, 65],
      [38, 65],
    ] as const;
    const labelWidth = labelWidths?.[i];
    const positions = labelWidth
      ? [...pockets, [-54, -55], [54, -55], [-58, 70], [58, 70], [0, -68]]
      : pockets;
    search: for (const [dx, dy] of positions) {
      const tx = x + dx!,
        ty = y + dy!;
      for (const labelLeft of labelWidth ? [false, true] : [false]) {
        const b = {
          minX: tx - dims - (labelLeft ? labelWidth! : 0),
          maxX:
            tx +
            dims +
            (labelLeft ? 0 : (labelWidth ?? (i === selected ? 33 : 0))),
          minZ: ty - dims * 2.3,
          maxZ: ty + 3,
        };
        if (
          b.minX <= 3 ||
          b.maxX >= width - 3 ||
          b.minZ < 65 ||
          b.maxZ > height - 8
        )
          continue;
        if (
          obstacles.some((k) => overlaps(k, b, 4)) ||
          seen.some((k) => overlaps(k, b, 4))
        )
          continue;
        output[i] = {
          x: tx,
          y: ty,
          hidden: false,
          ...(labelLeft ? { labelLeft: true as const } : {}),
        };
        seen.push(b);
        break search;
      }
    }
  }
  return output;
}
