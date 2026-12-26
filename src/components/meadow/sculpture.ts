import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector3,
  CatmullRomCurve3,
  TubeGeometry,
  EquirectangularReflectionMapping,
  CanvasTexture,
  SRGBColorSpace,
} from "three";

// Map the mountain photograph onto a sphere. The reflected horizon stays in
// world space while the feathers pivot independently around their shared keel.
export function skyProbe(image: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(image, 0, 0, 256, 256);
  ctx.translate(512, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(image, 0, 0, 256, 256);
  const tex = new CanvasTexture(c);
  tex.mapping = EquirectangularReflectionMapping;
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function sculpture() {
  const body = new Group();
  const silver = new MeshStandardMaterial({
    metalness: 1,
    roughness: 0.095,
    color: 0xe1eaf0,
    envMapIntensity: 1.3,
    side: DoubleSide,
  });
  const pearl = new MeshStandardMaterial({
    metalness: 0.93,
    roughness: 0.16,
    color: 0xfff4de,
    envMapIntensity: 1.25,
    side: DoubleSide,
  });
  const rim = new MeshStandardMaterial({
    metalness: 0.93,
    roughness: 0.19,
    color: 0xffdeaa,
    envMapIntensity: 1.75,
  });
  const glass = new MeshPhysicalMaterial({
    metalness: 0.24,
    roughness: 0.08,
    color: 0xabdcf2,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    clearcoat: 1,
    ior: 1.52,
    envMapIntensity: 1.56,
    side: DoubleSide,
  });
  const sails: Group[] = [];
  for (const side of [-1, 1]) {
    const fan = new Group();
    body.add(fan);
    sails.push(fan);
    for (let i = 0; i < 6; i++) {
      const vertices: number[] = [],
        index: number[] = [],
        edge: Vector3[] = [];
      const reach = side === 1 ? 1 : 0.84;
      const h = 3.8 * reach - i * 0.52;
      const w = (1.53 + i * 0.55 - 0.066 * i * i) * (side === 1 ? 1 : 1.07);
      for (let j = 0; j <= 52; j++) {
        const t = j / 52,
          s = Math.sin(t * Math.PI);
        for (let k = 0; k <= 12; k++) {
          const u = k / 12 - 0.5;
          const band = (0.035 + 0.98 * Math.pow(s, 0.84)) * (1 - 0.22 * t);
          // A swept, cambered foil with a crease along the leading edge.
          const x = side * (w * t - 0.31 * s + band * (u * 0.91 - 0.09 * Math.cos(u * 5)));
          const y = -1.61 + h * t + s * (0.2 - i * 0.135) - u * band * (0.2 + i * 0.055);
          const z =
            (side * 0.48 + 0.26 * i - 0.71) * t +
            band * (0.32 * Math.sin(u * 4 + t * 2.8) + u * (0.7 - t * 1.5));
          vertices.push(x, y, z);
          if (k === 0) edge.push(new Vector3(x, y, z));
          const a = j * 13 + k;
          if (j && k) index.push(a - 14, a - 13, a, a - 14, a, a - 1);
        }
      }
      const geo = new BufferGeometry();
      geo.setAttribute("position", new Float32BufferAttribute(vertices, 3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      fan.add(new Mesh(geo, i === 1 || i === 4 ? glass : i === 3 ? pearl : silver));
      fan.add(
        new Mesh(
          new TubeGeometry(new CatmullRomCurve3(edge), 52, 0.012, 5, false),
          i === 1 || i === 4 ? rim : silver,
        ),
      );
    }
  }
  function open(t: number, lift: number) {
    sails.forEach((fan, i) => {
      const sign = i ? 1 : -1;
      fan.rotation.z = -sign * (0.04 + lift * 0.23 + Math.sin(t * 0.88 + i * 0.15) * 0.066);
      fan.rotation.y = sign * (0.29 - lift * 0.26 + Math.sin(t * 0.69) * 0.115);
    });
  }
  return { body, open };
}
