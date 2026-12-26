import { describe, expect, it } from "vitest";
import { mill } from "./joinery";

describe("milled timber", () => {
  it("keeps the specified bevel on a wide, thin board", () => {
    const radius = 0.008;
    const board = mill(3.2, 0.042, 0.21, radius, "oak", 17);
    const p = board.getAttribute("position");
    const n = board.getAttribute("normal");
    let edges = 0;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getX(i)) < 0.05 || Math.abs(n.getY(i)) < 0.05) continue;
      edges++;
      expect(Math.abs(p.getX(i) - radius * n.getX(i))).toBeCloseTo(1.6 - radius, 5);
      expect(Math.abs(p.getY(i) - radius * n.getY(i))).toBeCloseTo(0.021 - radius, 5);
    }
    expect(edges).toBeGreaterThan(0);
    board.dispose();
  });
  it("runs the grain lengthwise across planks, uprights and joists at a constant scale", () => {
    for (const axis of [0, 1, 2]) {
      const size: [number, number, number] = [0.12, 0.12, 0.12];
      size[axis] = 2.45;
      const beam = mill(...size, 0.006, "oak", 237);
      const p = beam.getAttribute("position");
      const uv = beam.getAttribute("uv");
      let offset: number | undefined;
      for (let i = 0; i < p.count; i++) {
        if (Math.floor((i * 3) / p.count) === axis) continue;
        const v = uv.getY(i) - p.getComponent(i, axis) / 2.45;
        offset ??= v;
        expect(v).toBeCloseTo(offset, 5);
      }
      beam.dispose();
    }
  });
  it("varies individual cuts while producing the same timber after a reload", () => {
    const plank = (seed: number) => mill(2.4, 0.133, 0.185, 0.007, "aged", seed);
    const a = plank(171),
      b = plank(171),
      c = plank(172);
    for (const attr of ["uv", "color", "position"]) {
      expect(a.getAttribute(attr).array).toEqual(b.getAttribute(attr).array);
      expect(a.getAttribute(attr).array).not.toEqual(c.getAttribute(attr).array);
    }
    for (const g of [a, b, c]) g.dispose();
  });
});
