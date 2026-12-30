import { expect, it, vi } from "vitest";
import { Group, SkinnedMesh, Texture, TextureLoader, Vector3 } from "three";
import { checkpoint } from "./checkpoint";
import { patrol } from "./patrolMotion";
import { ground } from "./valley";
import { trail } from "./route";

it("keeps each patrol on its side of the trail and follows the terrain", () => {
  const loader = vi.spyOn(TextureLoader.prototype, "load").mockImplementation(() => new Texture());
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect() {},
    fillText() {},
  } as unknown as CanvasRenderingContext2D);
  try {
    const camp = checkpoint();
    const turn = [new Set<number>(), new Set<number>()];
    const depths = [new Set<number>(), new Set<number>()];
    for (let i = 0; i < 120; i++) {
      camp.update(i / 10);
      depths.forEach((seen, index) => {
        const base = camp.children[index]!;
        const { x, y, z } = base.position;
        const pelvis = base.getObjectByName("pelvis")!;
        const left = base.getObjectByName("left hip")!.position;
        const right = base.getObjectByName("right hip")!.position;
        const axis = new Vector3(0.186, 0, 0).applyQuaternion(pelvis.quaternion);
        expect(left.clone().add(axis).distanceTo(right)).toBeLessThan(1e-6);
        if (Math.abs(axis.z) > 0.015) turn[index]!.add(Math.sign(axis.z));
        const offset = (x - trail(-z)) * (index === 0 ? -1 : 1);
        expect(offset).toBeGreaterThan(0.59);
        expect(offset).toBeLessThan(index === 0 ? 1.58 : 1.17);
        expect(y).toBeCloseTo(ground(x, -z));
        seen.add(Math.floor(-z));
      });
    }
    for (const directions of turn) expect(directions.size).toBe(2);
    const panels: SkinnedMesh[] = [];
    camp.traverse((node) => {
      if (node instanceof SkinnedMesh) panels.push(node);
    });
    expect(panels).toHaveLength(4);
    for (const panel of panels) {
      const weights = panel.geometry.getAttribute("skinWeight");
      const blend = Array.from({ length: weights.count }, (_, i) => weights.getY(i));
      expect(blend).toContain(0);
      expect(blend).toContain(1);
      expect(blend.some((w) => w > 0.25 && w < 0.75)).toBe(true);
    }
    for (const seen of depths) expect(seen.size).toBeGreaterThan(2);
  } finally {
    canvas.mockRestore();
    loader.mockRestore();
  }
});

it.each([-1, 1])("plants each boot through turns and lifts it between steps on side %i", (side) => {
  const base = new Group();
  const sample = patrol(side, base);
  const previous: (Vector3 | undefined)[] = [];
  const clearance = [0, 0];
  let drift = 0;
  let planted = 0;
  for (let frame = 0; frame < 720; frame++) {
    const pose = sample(frame / 60);
    pose.feet.forEach((foot, i) => {
      const point = foot.point.clone();
      point.x *= -side;
      point.applyQuaternion(base.quaternion).add(base.position);
      const phase = pose.stride / (2 * Math.PI) - i * 0.5;
      const above = point.y - 0.12 - ground(point.x, -point.z);
      if (phase - Math.floor(phase) < 0.57) {
        const last = previous[i];
        if (last) drift = Math.max(drift, point.distanceTo(last));
        drift = Math.max(drift, Math.abs(above));
        previous[i] = point;
        planted++;
      } else {
        previous[i] = undefined;
        clearance[i] = Math.max(clearance[i]!, above);
      }
    });
  }
  expect(planted).toBeGreaterThan(600);
  expect(drift).toBeLessThan(1e-6);
  for (const lift of clearance) expect(lift).toBeGreaterThan(0.08);
});
