import {
  BufferGeometry,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  Object3D,
  PlaneGeometry,
  Vector3,
  type Material,
} from "three";

type Joint = [x: number, y: number, distance: number, radius: number];
const up = new Vector3(0, 1, 0);

// Cluster curved trunks and roots into one indexed mesh per section. Parallel
// transport keeps the bark aligned along a bend even on near-horizontal roots.
export class Timber {
  private points: number[] = [];
  private colors: number[] = [];
  private uv: number[] = [];
  private faces: number[] = [];
  limb(joints: Joint[], sides = 9, brightness = 1, moss = 0, grain = 1) {
    const spine = joints.map(([x, y, d]) => new Vector3(x, y, -d));
    const xAxis = new Vector3(1, 0, 0),
      yAxis = new Vector3();
    let len = 0;
    const start = this.points.length / 3;
    const turns = Math.max(1, Math.round(joints[0]![3] * Math.PI * grain));
    for (let i = 0; i < joints.length; i++) {
      const center = spine[i]!;
      const tangent = spine[Math.min(i + 1, spine.length - 1)]!.clone()
        .sub(spine[Math.max(i - 1, 0)]!)
        .normalize();
      if (Math.abs(xAxis.dot(tangent)) > 0.985) xAxis.copy(up);
      yAxis.crossVectors(tangent, xAxis).normalize();
      xAxis.crossVectors(yAxis, tangent).normalize();
      if (i) len += center.distanceTo(spine[i - 1]!);
      for (let j = 0; j <= sides; j++) {
        const a = (j * Math.PI * 2) / sides;
        const ripple =
          1 +
          0.061 * Math.cos(5 * a + start) +
          0.045 * Math.sin(3 * a + len * 0.45) +
          0.029 * Math.sin(13 * a + len * 0.19);
        const radius = joints[i]![3] * ripple;
        const offset = xAxis
          .clone()
          .multiplyScalar(Math.cos(a))
          .addScaledVector(yAxis, Math.sin(a));
        const p = center.clone().addScaledVector(offset, radius);
        this.points.push(p.x, p.y, p.z);
        this.uv.push((j / sides) * turns, len * 0.34 * grain);
        const covered =
          moss * Math.min(1, Math.max(0, offset.y + 0.38 + 0.32 * Math.cos(a * 3 + len)));
        const light = brightness * (ripple - 0.12) * (i === 0 ? 0.74 : 1);
        this.colors.push(
          light * (1 - 0.28 * covered),
          light * (1 + covered * 0.78),
          light * (1 - covered * 0.46),
        );
        if (i && j) {
          const b = this.points.length / 3 - 1;
          this.faces.push(b - sides - 2, b - sides - 1, b, b - sides - 2, b, b - 1);
        }
      }
    }
  }
  mesh(mat: Material) {
    const geo = new BufferGeometry();
    geo.setIndex(this.faces);
    geo.setAttribute("position", new Float32BufferAttribute(this.points, 3));
    geo.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geo.computeVertexNormals();
    return new Mesh(geo, mat);
  }
}

export class Leaves {
  private transforms: Matrix4[] = [];
  private tiles: number[] = [];
  private tmp = new Object3D();
  constructor(private rand: () => number) {}
  add(
    tile: number,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    angle: number,
    tilt = 0,
    roll = 0,
  ) {
    const o = this.tmp;
    o.position.set(x, y, -d);
    o.rotation.set(tilt, angle, roll, "YXZ");
    o.scale.set(w, h, 1);
    o.updateMatrix();
    this.transforms.push(o.matrix.clone());
    const left = tile % 2 === 0;
    this.tiles.push(
      left ? 0.009 : 0.512,
      tile < 2 ? 0.532 : 0.009,
      left ? 0.478 : 0.48,
      tile < 2 ? 0.467 : 0.51,
    );
  }
  spray(
    tile: number,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    count = 3,
    tilt = -0.2,
  ) {
    const r = this.rand,
      angle = r() * Math.PI;
    for (let i = 0; i < count; i++) {
      this.add(
        tile,
        x,
        y,
        d,
        w,
        h * (0.75 + r() * 0.35),
        angle + (i * Math.PI) / count,
        tilt - r() * 0.39,
        (r() - 0.5) * 0.45,
      );
    }
  }
  mesh(mat: Material) {
    const geo = new PlaneGeometry(1, 1, 1, 1);
    geo.translate(0, 0.5, 0);
    geo.setAttribute("atlas", new InstancedBufferAttribute(new Float32Array(this.tiles), 4));
    geo.setAttribute(
      "color",
      new Float32BufferAttribute(
        [1.04, 1, 0.94, 1.1, 1.08, 0.95, 0.35, 0.42, 0.32, 0.32, 0.39, 0.31],
        3,
      ),
    );
    const plants = new InstancedMesh(geo, mat, this.transforms.length);
    this.transforms.forEach((m, i) => plants.setMatrixAt(i, m));
    return plants;
  }
}
