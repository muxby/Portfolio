import { Frustum, InstancedBufferAttribute, Matrix4 } from "three";
import { expect, it } from "vitest";
import { instanceWindow } from "./instanceWindow";

it("keeps reflected and edge instances, preserves attribute order and restores the full shadow pass", () => {
  const bounds = new Float32Array([-5, 0, 0, 0.2, 0, 0, 0, 0.2, 1.1, 0, 0, 0.2, 4, 0, 0, 0.2]);
  const roots = new InstancedBufferAttribute(bounds.slice(), 4);
  const colors = new InstancedBufferAttribute(new Float32Array([10, 20, 30, 40]), 1);
  const select = instanceWindow(bounds, roots, colors);
  const view = new Frustum().setFromProjectionMatrix(new Matrix4());
  const reflected = new Frustum().setFromProjectionMatrix(new Matrix4().makeTranslation(-4, 0, 0));
  expect(select(view)).toBe(2);
  expect([roots.getX(0), roots.getX(1)]).toEqual([0, Math.fround(1.1)]);
  expect([colors.getX(0), colors.getX(1)]).toEqual([20, 30]);
  const version = roots.version;
  expect(select(view)).toBe(2);
  expect(roots.version).toBe(version);
  expect(select(view, reflected)).toBe(3);
  expect(roots.getX(2)).toBe(4);
  expect(colors.getX(2)).toBe(40);
  expect(select(reflected)).toBe(1);
  expect(roots.getX(0)).toBe(4);
  expect(select(view)).toBe(2);
  expect(select()).toBe(4);
  expect(roots.array).toEqual(bounds);
  expect(Array.from(colors.array)).toEqual([10, 20, 30, 40]);
});
