import { createHash } from "node:crypto";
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
  for (let i = 0; i < start; i++) farthest = Math.max(farthest, -positions.getZ(index.getX(i)));
  expect(farthest).toBeLessThan(9);
  field.trimBehind(0);
  expect(geometry.drawRange).toEqual({ start: 0, count: index.count });
  geometry.dispose();
  field.material.dispose();
  image.dispose();
});

// The original seeded mobile and desktop fields, including the triangle order.
// A spare slot in any attribute would change its count and its uploaded bytes.
it.each([
  [8800, "e506fd1b807b6038805de4bf2dc360b1bf8146c429deff7659f356fcf242e5d1"],
  [16500, "e67c3daf3a4c67efb389c9a6553e8d6e55b922e4a8a7171aad63b88e0d906b1f"],
] as const)("preserves all seeded geometry for %i clumps", (count, expected) => {
  const image = new Texture();
  const field = grasses(count, image);
  const { geometry } = field;
  const hash = createHash("sha256");
  for (const name of ["position", "color", "root", "bend"]) {
    const attribute = geometry.getAttribute(name);
    expect(attribute.array).toBeInstanceOf(Float32Array);
    hash.update(attribute.array);
  }
  hash.update(geometry.getIndex()!.array);
  expect(hash.digest("hex")).toBe(expected);
  geometry.dispose();
  field.material.dispose();
  image.dispose();
});

it("draws a moving window of trail grass and restores it on reverse scroll", () => {
  const image = new Texture();
  const field = grasses(1200, image, true);
  const { geometry } = field;
  field.trimBehind(25);
  const first = { ...geometry.drawRange };
  expect(first.count).toBeGreaterThan(0);
  field.trimBehind(70);
  expect(geometry.drawRange.count).toBe(0);
  field.trimBehind(112);
  expect(geometry.drawRange.start).toBeGreaterThan(first.start + first.count);
  expect(geometry.drawRange.count).toBeGreaterThan(0);
  field.trimBehind(25);
  expect(geometry.drawRange).toEqual(first);
  geometry.dispose();
  field.material.dispose();
  image.dispose();
});
