import {
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
  CatmullRomCurve3,
  SphereGeometry,
  CylinderGeometry,
  BoxGeometry,
  Matrix4,
} from 'three'
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { smoothstep, lerp, perlinNoise } from './math.js'
function sweptTube(curve, { segments = 64, radial = 8, radius = () => 0.05, closed = false } = {}) {
  const frames = curve.computeFrenetFrames(segments, closed)
  const vertices = []
  const normals = []
  const coords = []
  const indices = []
  const center = new Vector3()
  const normal = new Vector3()
  for (let i = 0; i <= segments; i++) {
    const l = i / segments
    curve.getPointAt(l, center)
    const f = radius(l)
    const p = frames.normals[i]
    const m = frames.binormals[i]
    for (let e = 0; e <= radial; e++) {
      const t = (e / radial) * Math.PI * 2
      const r = Math.sin(t)
      const i = -Math.cos(t)
      normal.set(i * p.x + r * m.x, i * p.y + r * m.y, i * p.z + r * m.z).normalize()
      vertices.push(center.x + f * normal.x, center.y + f * normal.y, center.z + f * normal.z)
      normals.push(normal.x, normal.y, normal.z)
      coords.push(l, e / radial)
    }
  }
  for (let e = 1; e <= segments; e++)
    for (let t = 1; t <= radial; t++) {
      const r = (radial + 1) * (e - 1) + (t - 1)
      const i = (radial + 1) * e + (t - 1)
      const a = (radial + 1) * e + t
      const o = (radial + 1) * (e - 1) + t
      indices.push(r, i, o, i, a, o)
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(coords, 2))
  geometry.setIndex(indices)
  return geometry
}
function hairCurl({
  r0: radius = 0.065,
  turns = 1.7,
  tube: width = 0.02,
  segments = 56,
  radial = 6,
} = {}) {
  const points = []
  for (let n = 0; n <= 40; n++) {
    const r = n / 40
    const i = r * turns * Math.PI * 2
    const o = radius * (1 - r * 0.92)
    points.push(new Vector3(Math.cos(i) * o, Math.sin(i) * o, r * radius * 0.55))
  }
  return sweptTube(new CatmullRomCurve3(points), {
    segments: segments,
    radial: radial,
    radius: (e) => width * (1 - e * 0.55),
  })
}
function retainAttributes(geometry, attributes = ['position', 'normal']) {
  for (let n of Object.keys(geometry.attributes)) {
    if (!attributes.includes(n)) {
      geometry.deleteAttribute(n)
    }
  }
  return geometry
}
const gaussian = (e, t, n, r) => Math.exp(-(e * e) / (n * n) - (t * t) / (r * r))
function skullGeometry(noise) {
  let geometry = new SphereGeometry(1, 200, 150)
  retainAttributes(geometry, ['position'])
  geometry = mergeVertices(geometry)
  const positions = geometry.attributes.position
  const point = new Vector3()
  for (let t = 0; t < positions.count; t++) {
    point.fromBufferAttribute(positions, t)
    const { x: i, y: a, z: o } = point
    const s = smoothstep(0.05, 0.5, o)
    let c = i * 0.64
    const l = a * 0.9
    let u = o * 0.72
    if (o < 0) {
      u *= 0.9
    }
    if (a < -0.2) {
      c *= 1 - 0.2 * smoothstep(-0.2, -0.95, a)
    }
    if (a > 0.5) {
      c *= 1 - 0.06 * smoothstep(0.5, 1, a)
    }
    let d = 0
    for (let e of [-1, 1]) {
      const t = i - e * 0.34
      d -= 0.16 * gaussian(t, a - 0.13, 0.17, 0.1)
      d += 0.1 * gaussian(t, a - 0.125, 0.125, 0.05)
      d -= 0.035 * gaussian(t - e * 0.015, a - 0.128, 0.032, 0.032)
      d += 0.05 * gaussian(t, a - 0.195, 0.15, 0.024)
      d += 0.028 * gaussian(t, a - 0.065, 0.13, 0.02)
      d += 0.07 * gaussian(i - e * 0.42, a + 0.05, 0.16, 0.15)
      d += 0.09 * gaussian(i - e * 0.095, a + 0.12, 0.055, 0.04)
      d -= 0.04 * gaussian(i - e * 0.075, a + 0.145, 0.026, 0.02)
    }
    d += 0.1 * Math.exp(-((a - 0.29) ** 2) / 0.0056) * (1 - smoothstep(0.36, 0.64, Math.abs(i)))
    d -= 0.02 * gaussian(i, a - 0.3, 0.05, 0.05)
    const f = 0.31 * smoothstep(0.32, -0.08, a) * (1 - smoothstep(-0.1, -0.17, a))
    const p = 0.05 + 0.085 * smoothstep(0.32, -0.12, a)
    d += f * Math.exp(-(i * i) / (p * p))
    d += 0.035 * gaussian(i, a + 0.27, 0.17, 0.03)
    d += 0.04 * gaussian(i, a + 0.345, 0.14, 0.035)
    d -= 0.02 * gaussian(i, a + 0.305, 0.16, 0.012)
    u += d * s
    const m = noise(i * 3.1, a * 3.1, o * 3.1) * 0.01
    positions.setXYZ(t, c + i * m, l + a * m, u + o * m)
  }
  geometry.computeVertexNormals()
  return geometry
}
function headDetails(noise) {
  const height = 0.9
  const radius = 0.46
  let geometry = new CylinderGeometry(0.75, 0.67, height, 140, 40, false)
  retainAttributes(geometry, ['position'])
  geometry = mergeVertices(geometry)
  const positions = geometry.attributes.position
  const point = new Vector3()
  const profile = (e, t, n) => Math.exp(-((e - t) ** 2) / (n * n))
  for (let r = 0; r < positions.count; r++) {
    point.fromBufferAttribute(positions, r)
    const s = point.y
    const c = Math.hypot(point.x, point.z)
    const l = Math.atan2(point.z, point.x)
    let u = c
    if (c > 0.3) {
      u +=
        0.03 * profile(s, -0.38, 0.04) +
        0.035 * profile(s, height / 2 - 0.14, 0.05) +
        0.012 * profile(s, height / 2 - 0.26, 0.02)
      u += noise(point.x * 4, s * 4, point.z * 4) * 0.01
    }
    let d = s
    const f = Math.atan2(Math.sin(l - 0.9), Math.cos(l - 0.9))
    const p = smoothstep(0.55, 0, Math.abs(f)) * smoothstep(height / 2 - 0.45, height / 2, s)
    d -= p * (0.28 + noise(l * 5, s * 6, 1) * 0.12)
    const m = c > 1e-4 ? u / c : 1
    positions.setXYZ(r, point.x * m, d + radius + height / 2, point.z * m - 0.08)
  }
  geometry.computeVertexNormals()
  const parts = [geometry]
  for (let e = 0; e < 3; e++) {
    const t = 0.62 + e * 0.22
    for (let e of [-1, 1]) {
      const r = []
      for (let i = 0; i <= 16; i++) {
        const a = i / 16
        const o = Math.PI / 2 + e * lerp(2.35, 0.06, a)
        const s = 0.69 + (t - radius) * 0.09 + 0.035
        r.push(
          new Vector3(
            Math.cos(o) * s,
            t + 0.1 * smoothstep(0.7, 1, a) - 0.03 * a,
            Math.sin(o) * s - 0.08,
          ),
        )
      }
      const i = new CatmullRomCurve3(r)
      parts.push(
        sweptTube(i, {
          segments: 48,
          radial: 8,
          radius: (e) => lerp(0.02, 0.048, e) * (1 - smoothstep(0.96, 1, e) * 0.6),
        }),
      )
    }
  }
  for (let e = 0; e < 40; e++) {
    const t = (e / 40) * Math.PI * 2
    const n = Math.atan2(Math.sin(t - 0.9), Math.cos(t - 0.9))
    if (Math.abs(n) < 0.5) continue
    const r = new BoxGeometry(0.07, 0.17, 0.035, 1, 3, 1)
    retainAttributes(r)
    const i = new Matrix4().makeRotationY(-t + Math.PI / 2)
    i.setPosition(Math.cos(t) * 0.76, 1.31, Math.sin(t) * 0.76 - 0.08)
    r.applyMatrix4(i)
    parts.push(r)
  }
  return parts
}
function faceGeometry(noise) {
  let geometry = new BoxGeometry(1, 1, 1, 56, 72, 10)
  retainAttributes(geometry, ['position'])
  geometry = mergeVertices(geometry)
  const positions = geometry.attributes.position
  const point = new Vector3()
  for (let t = 0; t < positions.count; t++) {
    point.fromBufferAttribute(positions, t)
    const i = point.x
    const a = point.y + 0.5
    const o = point.z
    const s = i * lerp(1, 1.3, a ** 0.7)
    const c = -0.3 + 0.34 * smoothstep(0.28, 0.62, Math.abs(s))
    const l = lerp(-1.6 + noise(s * 3, 0.5, 2) * 0.09 + Math.abs(s) * 0.12, c, a)
    const u = lerp(0.44, 0.66, a)
    let d = lerp(0.26, 0.1, a) + o * u
    if (o > 0.2) {
      const e = smoothstep(0.2, 0.5, o)
      d += 0.1 * (1 - Math.min(1, (2 * i) ** 2)) * e
      const t = ((l + 0.4) / 0.35) % 1
      const n =
        0.013 *
        Math.sin(s * 62 + Math.sin(l * 9) * 0.6) *
        smoothstep(0.1, 0.35, Math.abs(((t + 1) % 1) - 0.5))
      d += n * e
    }
    positions.setXYZ(t, s, l, d)
  }
  geometry.computeVertexNormals()
  return geometry
}
function bustGeometry(noise) {
  let geometry = new BoxGeometry(1, 1, 1, 40, 50, 8)
  retainAttributes(geometry, ['position'])
  geometry = mergeVertices(geometry)
  const positions = geometry.attributes.position
  const point = new Vector3()
  for (let t = 0; t < positions.count; t++) {
    point.fromBufferAttribute(positions, t)
    const i = point.x
    const a = point.y + 0.5
    const o = point.z
    const s = i * lerp(1.42, 1.2, a)
    const c = lerp(-1.3 + noise(i * 4, 3, 1) * 0.08, 0.35, a)
    const l = lerp(-0.62, -0.3, o + 0.5) - 0.12 * (1 - (2 * i) ** 2) * (o < 0) - 0.08 * a
    const u = 0.012 * Math.sin(s * 55) * (o < 0 ? 1 : 0.3)
    positions.setXYZ(t, s, c, l + u)
  }
  geometry.computeVertexNormals()
  return geometry
}
function features() {
  const parts = []
  for (let t of [-1, 1]) {
    const n = [
      new Vector3(t * 0.01, -0.2, 0.76),
      new Vector3(t * 0.16, -0.22, 0.74),
      new Vector3(t * 0.3, -0.29, 0.66),
      new Vector3(t * 0.4, -0.39, 0.55),
      new Vector3(t * 0.43, -0.47, 0.5),
    ]
    parts.push(
      sweptTube(new CatmullRomCurve3(n), {
        segments: 40,
        radial: 10,
        radius: (e) => lerp(0.05, 0.028, e),
      }),
    )
  }
  return parts
}
function sculptureGeometry(seed = 3) {
  const noise = perlinNoise(seed)
  const parts = [
    skullGeometry(noise),
    ...headDetails(noise),
    faceGeometry(noise),
    bustGeometry(noise),
    ...features(),
  ]
  const detail = new SphereGeometry(0.09, 16, 12)
  retainAttributes(detail)
  detail.translate(0, 1.42, -0.08)
  parts.push(detail)
  const geometry = mergeGeometries(
    parts.map((e) => retainAttributes((e.index, e), ['position', 'normal'])),
    false,
  )
  geometry.computeBoundingSphere()
  const curls = []
  ;[-0.56, -0.9, -1.24, -1.52].forEach((e, t) => {
    const n = (e + 1.6) / 1.3
    const r = lerp(1, 1.3, Math.max(0, n) ** 0.7) - 0.14
    const i = Math.round(r / 0.15)
    for (let o = 0; o < i; o++) {
      const s = (o + 0.5) / i - 0.5 + (t % 2 ? 0.5 / i : 0) * 0.6
      const c = s * r
      const l = lerp(0.44, 0.66, n)
      const u =
        lerp(0.26, 0.1, n) + l * 0.5 + 0.1 * (1 - Math.min(1, ((2 * s) / (r / 1.2)) ** 2)) + 0.02
      curls.push({
        p: new Vector3(c, e, u),
        n: new Vector3(c * 0.5, -0.1, 1).normalize(),
        s: 1 + (t === 0 ? -0.1 : 0),
        spin: o * 1.7 + t,
      })
    }
  })
  for (let e = 0; e < 10; e++) {
    const t = (e + 0.5) / 10 - 0.5
    curls.push({
      p: new Vector3(t * 1.25, -1.24, -0.72 + Math.abs(t) * 0.2),
      n: new Vector3(t * 0.4, -0.2, -1).normalize(),
      s: 1.05,
      spin: e * 2.1,
    })
  }
  for (let e of [-1, 1]) {
    for (let t = 0; t < 4; t++)
      curls.push({
        p: new Vector3(e * 0.66, 0.05 - t * 0.2, 0.05 - t * 0.02),
        n: new Vector3(e, 0, 0.35).normalize(),
        s: 0.9,
        spin: t,
      })
    curls.push({
      p: new Vector3(e * 0.45, -0.5, 0.5),
      n: new Vector3(e * 0.5, -0.2, 1).normalize(),
      s: 0.75,
      spin: 0.3,
    })
  }
  return {
    geometry: geometry,
    curls: curls,
    curlGeometry: hairCurl({
      r0: 0.078,
      tube: 0.027,
    }),
  }
}
function columnGeometry(seed = 1, { r: radius = 0.34, h: height = 1.3 } = {}) {
  const noise = perlinNoise(seed)
  let geometry = new CylinderGeometry(radius, radius, height, 96, 24, false)
  retainAttributes(geometry, ['position'])
  geometry = mergeVertices(geometry)
  const positions = geometry.attributes.position
  const point = new Vector3()
  for (let e = 0; e < positions.count; e++) {
    point.fromBufferAttribute(positions, e)
    const i = Math.hypot(point.x, point.z)
    const s = Math.atan2(point.z, point.x)
    let c = i
    if (i > radius * 0.5) {
      const e = Math.cos(s * 20)
      c = i - 0.028 * Math.max(0, e) ** 0.6
    }
    let l = point.y
    if (Math.abs(l) > height / 2 - 0.02) {
      l += noise(point.x * 5, point.z * 5, l) * 0.16 * Math.sign(l) - (l > 0 ? 0.08 : 0)
    }
    const u = i > 1e-4 ? c / i : 1
    positions.setXYZ(e, point.x * u + noise(point.x * 3, l * 3, point.z * 3) * 0.01, l, point.z * u)
  }
  geometry.computeVertexNormals()
  return geometry
}
function friezeGeometry(seed = 2) {
  const noise = perlinNoise(seed)
  let geometry = new BoxGeometry(1.9, 1, 0.22, 90, 50, 2)
  retainAttributes(geometry, ['position'])
  geometry = mergeVertices(geometry)
  const positions = geometry.attributes.position
  const point = new Vector3()
  for (let e = 0; e < positions.count; e++) {
    point.fromBufferAttribute(positions, e)
    if (point.z > 0.05) {
      const e = Math.floor((point.y + 0.5) / 0.25)
      const t = ((point.y + 0.5) / 0.25) % 1
      const n = point.x * 7 + e * 0.5
      const r = Math.abs(Math.sin(n * Math.PI)) ** 0.35 * smoothstep(0, 0.6, t)
      point.z += r * 0.05 - 0.02
    }
    point.x += noise(point.x, point.y, 3) * 0.05
    const n = noise(point.x * 2.5, point.y * 2.5, 7)
    if (point.x > 0.6) {
      point.x -= Math.max(0, n) * 0.35
    }
    positions.setXYZ(e, point.x, point.y, point.z)
  }
  geometry.computeVertexNormals()
  return geometry
}
export { columnGeometry, friezeGeometry, sculptureGeometry, sweptTube }
