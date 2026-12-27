import { expect, it } from "vitest";
import { Texture } from "three";
import { grasses } from "./field";

it("culls only passed grass bands and restores the full field on reverse", () => {
  const image = new Texture();
  const field = grasses(320, image);
  const { geometry } = field;
  const index = geometry.getIndex()!;
  const positions = geometry.getAttribute("position");
  field.trimBehind(0);
  expect(geometry.drawRange).toEqual({ start: 0, count: index.count });
  field.trimBehind(9);
  const { start, count } = geometry.drawRange;
  expect(start).toBeGreaterThan(0);
  expect(count).toBeGreaterThan(0);
  expect(start + count).toBe(index.count);
  let farthest = 0;
  for (let i = 0; i < start; i++)
    farthest = Math.max(farthest, -positions.getZ(index.getX(i)));
  expect(farthest).toBeLessThan(9);
  field.trimBehind(0);
  expect(geometry.drawRange).toEqual({ start: 0, count: index.count });
  geometry.dispose();
  field.material.dispose();
  image.dispose();
});
