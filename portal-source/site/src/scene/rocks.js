import {
  IcosahedronGeometry,
  Vector3,
  Group,
  Matrix4,
  Quaternion,
  Euler,
  InstancedMesh,
  InstancedBufferAttribute,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { perlinNoise, randomStream, fractalNoise } from './math.js'
import { patchMaterial, insertShader } from './surfaces.js'
function rockGeometry({
  seed = 1,
  detail = 5,
  amp: amplitude = 0.22,
  freq: frequency = 1.3,
  ridged = 0.12,
  cuts = 7,
  cutDepth = 0.62,
  cutJitter = 0.25,
  scale = [1, 1, 1],
  micro = 0.025,
  flat = 0.93,
} = {}) {
  let geometry = new IcosahedronGeometry(1, detail)
  geometry.deleteAttribute('normal')
  geometry.deleteAttribute('uv')
  geometry = mergeVertices(geometry)
  const noise = perlinNoise(seed)
  const random = randomStream(seed * 31 + 7)
  const planes = []
  for (let e = 0; e < cuts; e++) {
    const e = new Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize()
    planes.push({
      n: e,
      d: cutDepth + random() * cutJitter,
    })
  }
  const positions = geometry.attributes.position
  const point = new Vector3()
  const normal = new Vector3()
  for (let e = 0; e < positions.count; e++) {
    normal.fromBufferAttribute(positions, e).normalize()
    let t =
      1 +
      fractalNoise(
        noise,
        normal.x * frequency + 3.1,
        normal.y * frequency,
        normal.z * frequency,
        4,
      ) *
        amplitude
    t +=
      ridged *
      (0.5 -
        Math.abs(
          noise(
            normal.x * frequency * 2.2 + 9,
            normal.y * frequency * 2.2,
            normal.z * frequency * 2.2,
          ),
        ))
    point.copy(normal).multiplyScalar(t)
    for (let e of planes) {
      const t = point.dot(e.n)
      if (t > e.d) {
        point.addScaledVector(e.n, -(t - e.d) * flat)
      }
    }
    point.addScaledVector(normal, noise(point.x * 6 + 1, point.y * 6, point.z * 6) * micro)
    point.set(point.x * scale[0], point.y * scale[1], point.z * scale[2])
    positions.setXYZ(e, point.x, point.y, point.z)
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}
function createRocks({
  count = 200,
  seed = 5,
  bounds: bounds,
  sizeMin = 0.3,
  sizeMax = 2.2,
  material: material,
  variants = 4,
  detail = 3,
  placer: placer,
  spin = 0.08,
  push = 1,
  rock = {},
  orbit = null,
} = {}) {
  const random = randomStream(seed)
  const group = new Group()
  const perVariant = Math.ceil(count / variants)
  const uniforms = {
    uSpin: {
      value: spin,
    },
    uPush: {
      value: push,
    },
    uOrbitC: {
      value: new Vector3(...(orbit ? orbit.center : [0, 0, 0])),
    },
    uOrbit: {
      value: orbit ? orbit.speed : 0,
    },
  }
  const surface = material.clone()
  const shared = material.userData.uniforms || {}
  const orbitShader = orbit
    ? `
        vec3 c0 = instanceMatrix[3].xyz;
        vec2 rel = c0.xz - uOrbitC.xz;
        float rr = length(rel);
        float oa = uTime * uOrbit * (0.45 + aSpin.w * 0.9) / (1.0 + rr * 0.05) + aSpin.z * 0.3;
        float oc = cos(oa), os = sin(oa);
        vec3 shift = vec3(rel.x * oc - rel.y * os - rel.x, sin(uTime * 0.23 + aSpin.x * 40.0) * (0.25 + aSpin.y * 0.6), rel.x * os + rel.y * oc - rel.y);`
    : `
        vec3 shift = vec3(0.0);`
  patchMaterial(surface, {
    uniforms: {
      ...shared,
      ...uniforms,
    },
    key: orbit ? 'debris-orbit' : 'debris',
    vertex: (e) => {
      e = insertShader(
        e,
        '#include <common>',
        `
        varying vec3 vObjPos;
        attribute vec4 aSpin;
        uniform float uSpin;
        uniform float uPush;
        uniform vec3 uOrbitC;
        uniform float uOrbit;
        mat3 rotAxis(vec3 a, float t){ float c = cos(t), s = sin(t), k = 1.0 - c;
          return mat3(c + a.x*a.x*k, a.y*a.x*k + a.z*s, a.z*a.x*k - a.y*s,
                      a.x*a.y*k - a.z*s, c + a.y*a.y*k, a.z*a.y*k + a.x*s,
                      a.x*a.z*k + a.y*s, a.y*a.z*k - a.x*s, c + a.z*a.z*k); }
      `,
      )
      e = insertShader(
        e,
        '#include <beginnormal_vertex>',
        `
        mat3 R = rotAxis(normalize(aSpin.xyz - 0.5), uTime * uSpin * (0.3 + aSpin.w));
        objectNormal = R * objectNormal;
      `,
      )
      e = insertShader(
        e,
        '#include <begin_vertex>',
        `
        vObjPos = position + instanceMatrix[3].xyz * 0.37;
        transformed = R * transformed;
      `,
      )
      e = e.replace(
        '#include <project_vertex>',
        `${orbitShader}
        vec4 ic = modelMatrix * vec4(instanceMatrix[3].xyz + shift, 1.0);
        float dist, along;
        vec3 away = cursorAway(ic.xyz, dist, along);
        float sc = length(instanceMatrix[0].xyz);
        float push = exp(-dist * dist / (2.0 + sc * sc * 4.0 + along * 0.05)) * (0.8 + uCursorVel * 2.0) * (1.5 + sc) * uPush;
        vec3 bob = vec3(sin(uTime * 0.21 + aSpin.x * 30.0), sin(uTime * 0.17 + aSpin.y * 30.0), sin(uTime * 0.19 + aSpin.z * 30.0)) * 0.25;
        vec4 mvPosition = vec4(transformed, 1.0);
        mvPosition = instanceMatrix * mvPosition;
        mvPosition.xyz += shift;
        mvPosition = modelMatrix * mvPosition;
        mvPosition.xyz += away * push + bob;
        mvPosition = viewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
      `,
      )
      e = e.replace(
        '#include <worldpos_vertex>',
        `
        #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
          vec4 worldPosition = inverse(viewMatrix) * mvPosition;
        #endif
      `,
      )
      return e
    },
    fragment: material.userData.fragmentPatch,
  })
  const matrix = new Matrix4()
  const rotation = new Quaternion()
  const angles = new Euler()
  const position = new Vector3()
  const scale = new Vector3()
  const meshes = []
  for (let e = 0; e < variants; e++) {
    const a = rockGeometry({
      seed: seed * 13 + e * 7,
      detail: detail,
      amp: 0.25,
      cuts: 6 + (e % 3),
      scale: [1, 0.8 + random() * 0.3, 0.9 + random() * 0.2],
      ...rock,
    })
    const o = new InstancedMesh(a, surface, perVariant)
    const l = new Float32Array(perVariant * 4)
    for (let e = 0; e < perVariant; e++) {
      if (placer) {
        placer(position, random)
      } else {
        position.set(
          (random() - 0.5) * bounds.x,
          (random() - 0.5) * bounds.y,
          (random() - 0.5) * bounds.z,
        )
      }
      angles.set(random() * 6.28, random() * 6.28, random() * 6.28)
      rotation.setFromEuler(angles)
      const t = sizeMin + random() ** 2.2 * (sizeMax - sizeMin)
      scale.set(t, t * (0.7 + random() * 0.5), t * (0.8 + random() * 0.4))
      matrix.compose(position, rotation, scale)
      o.setMatrixAt(e, matrix)
      l[e * 4] = random()
      l[e * 4 + 1] = random()
      l[e * 4 + 2] = random()
      l[e * 4 + 3] = random()
    }
    a.setAttribute('aSpin', new InstancedBufferAttribute(l, 4))
    o.frustumCulled = false
    o.castShadow = false
    o.receiveShadow = false
    group.add(o)
    meshes.push(o)
  }
  return {
    group: group,
    meshes: meshes,
    material: surface,
    uniforms: uniforms,
  }
}
export { rockGeometry, createRocks }
