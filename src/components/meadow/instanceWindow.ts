import { DynamicDrawUsage, Sphere, type Frustum, type InstancedBufferAttribute } from "three";

// Keep the seeded attributes intact. Only upload a new prefix when a camera
// move changes which instances can reach the screen or the water reflection.
export function instanceWindow(bounds: Float32Array, ...attributes: InstancedBufferAttribute[]) {
  const originals = attributes.map((attribute) => {
    attribute.setUsage(DynamicDrawUsage);
    return attribute.array.slice();
  });
  const count = bounds.length / 4;
  const indices = Uint32Array.from({ length: count }, (_, i) => i);
  const sphere = new Sphere();
  return (view?: Frustum, reflection?: Frustum) => {
    let visible = 0;
    let changed = false;
    for (let i = 0; i < count; i++) {
      if (view) {
        sphere.center.fromArray(bounds, 4 * i);
        sphere.radius = bounds[4 * i + 3]!;
        if (!view.intersectsSphere(sphere) && !reflection?.intersectsSphere(sphere)) continue;
      }
      if (indices[visible] !== i) {
        indices[visible] = i;
        changed = true;
        for (let k = 0; k < attributes.length; k++) {
          const { array, itemSize } = attributes[k]!;
          const source = originals[k]!;
          for (let j = 0; j < itemSize; j++)
            array[visible * itemSize + j] = source[i * itemSize + j]!;
        }
      }
      visible++;
    }
    if (changed) {
      for (const attribute of attributes) {
        attribute.addUpdateRange(0, visible * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
    return visible;
  };
}
