import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Texture } from "three";

// A tapered sleeve with stacked fabric folds above the elbow and cuff.
// The seam is on the underside and follows the arm as it bends.
export function sleeve(upper: boolean, helmet: boolean, map: Texture) {
  const length = upper ? 0.31 : 0.285;
  const v: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const rings = 36,
    sides = 32;
  for (let i = 0; i <= rings; i++) {
    const f = i / rings;
    const y = -f * (length + 0.094) + 0.058;
    const cap = Math.sqrt(1 - Math.max(0, 1 - f * 6, f * 9 - 8) ** 2);
    const base = (upper ? 0.092 - 0.022 * f : 0.077 - 0.029 * f) * cap;
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * 2 * Math.PI;
      const crease = Math.sin(f * 54 + Math.sin(2 * a + f * 11) * 2.1);
      const r =
        base *
        (1 + 0.045 * Math.sin(5 * a + f * 4) + 0.053 * crease + 0.025 * Math.cos(11 * a - 13 * f));
      v.push(r * Math.sin(a), y, r * Math.cos(a));
      const u = (helmet ? 86 : 984) + Math.sin(a) * 58;
      uv.push(u / 1774, 1 - ((upper ? 248 : 479) + f * (upper ? 335 : 346)) / 887);
      if (i < rings && j < sides) {
        const k = i * (sides + 1) + j;
        indices.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(v, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new Mesh(
    geo,
    new MeshStandardMaterial({ map, roughness: 0.91, envMapIntensity: 0.52 }),
  );
  mesh.receiveShadow = true;
  return mesh;
}
