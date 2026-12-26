import { randomStream } from './math.js'
import {
  IcosahedronGeometry,
  TetrahedronGeometry,
  OctahedronGeometry,
  Group,
  Vector3,
  Color,
  MeshStandardMaterial,
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  Mesh,
} from 'three'
import { patchMaterial, insertShader } from './surfaces.js'
function debrisGeometry(variant, seed) {
  const random = randomStream(seed)
  let geometry =
    variant === 0
      ? new IcosahedronGeometry(1, 0)
      : variant === 1
        ? new TetrahedronGeometry(1, 0)
        : new OctahedronGeometry(1, 0)
  if (geometry.index) {
    geometry = geometry.toNonIndexed()
  }
  const positions = geometry.attributes.position
  const scaleByPoint = new Map()
  for (let t = 0; t < positions.count; t++) {
    const r = `${positions.getX(t).toFixed(3)}|${positions.getY(t).toFixed(3)}|${positions.getZ(t).toFixed(3)}`
    let o = scaleByPoint.get(r)
    if (!o) {
      o = [0.6 + random() * 0.7, 0.6 + random() * 0.7, 0.6 + random() * 0.7]
      scaleByPoint.set(r, o)
    }
    positions.setXYZ(
      t,
      positions.getX(t) * o[0],
      positions.getY(t) * o[1] * (variant === 2 ? 0.32 : 1),
      positions.getZ(t) * o[2],
    )
  }
  geometry.deleteAttribute('uv')
  geometry.computeVertexNormals()
  return geometry
}
function createDebris({ count = 9e3, box = 26, seed = 5 } = {}) {
  const random = randomStream(seed)
  const group = new Group()
  const uniforms = {
    uCamPos: {
      value: new Vector3(),
    },
    uBox: {
      value: box,
    },
    uScale: {
      value: 1,
    },
    uRepel: {
      value: 1,
    },
    uEmis: {
      value: new Color(0, 0, 0),
    },
    uHot: {
      value: new Color('#ffffff'),
    },
  }
  const material = patchMaterial(
    new MeshStandardMaterial({
      color: '#8d8a86',
      roughness: 0.55,
      metalness: 0.25,
      flatShading: true,
    }),
    {
      key: 'debris-field',
      uniforms: uniforms,
      vertex: (e) => {
        e = insertShader(
          e,
          '#include <common>',
          `
        attribute vec3 aPos; attribute vec4 aRot; attribute vec4 aProps;
        uniform vec3 uCamPos; uniform float uBox, uScale, uRepel;
        varying float vTone; varying float vInfl;
      `,
        )
        return insertShader(
          e,
          '#include <begin_vertex>',
          `
        {
          vec3 drift = vec3(uTime * 0.004, uTime * 0.007, uTime * 0.003) * aProps.z;
          vec3 local = fract(aPos + drift - uCamPos / uBox) - 0.5;
          vec3 c = uCamPos + local * uBox;
          vec3 al = abs(local) * 2.0;
          float edge = 1.0 - smoothstep(0.72, 1.0, max(al.x, max(al.y, al.z)));
          float dist, along;
          vec3 away = cursorAway(c, dist, along);
          float infl = exp(-dist * dist / (0.3 + along * 0.014)) * smoothstep(50.0, 0.0, along);
          c += away * infl * (0.45 + uCursorVel * 1.4) * uRepel;
          float nearFade = smoothstep(0.5, 2.2, distance(c, cameraPosition));
          float sc = aProps.x * edge * nearFade * uScale;
          float ang = aRot.w + uTime * aProps.y + infl * (2.6 + sin(uTime * 3.0 + aRot.w) * 0.6);
          vec3 ax = normalize(aRot.xyz);
          vec3 v = transformed * sc;
          float ca = cos(ang), sa = sin(ang);
          v = v * ca + cross(ax, v) * sa + ax * dot(ax, v) * (1.0 - ca);
          transformed = c + v;
          vTone = aProps.w;
          vInfl = infl;
        }
      `,
        )
      },
      fragment: (e) => {
        e = insertShader(
          e,
          '#include <common>',
          'varying float vTone; varying float vInfl; uniform vec3 uEmis, uHot;',
        )
        e = insertShader(
          e,
          '#include <color_fragment>',
          'diffuseColor.rgb *= mix(0.35, 1.25, vTone);',
        )
        return insertShader(
          e,
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += uEmis * (0.6 + vTone) + uHot * vInfl * 0.35;',
        )
      },
    },
  )
  const variants = [0, 1, 2]
  const perVariant = Math.ceil(count / variants.length)
  for (let e of variants) {
    const t = debrisGeometry(e, seed * 31 + e)
    const a = new InstancedBufferGeometry()
    a.setAttribute('position', t.attributes.position)
    a.setAttribute('normal', t.attributes.normal)
    const s = new Float32Array(perVariant * 3)
    const l = new Float32Array(perVariant * 4)
    const u = new Float32Array(perVariant * 4)
    for (let e = 0; e < perVariant; e++) {
      s[e * 3] = random()
      s[e * 3 + 1] = random()
      s[e * 3 + 2] = random()
      l[e * 4] = random() - 0.5
      l[e * 4 + 1] = random() - 0.5
      l[e * 4 + 2] = random() - 0.5
      l[e * 4 + 3] = random() * 6.28
      const t = random()
      u[e * 4] = 0.005 + t * t * t * 0.03 + (random() < 0.012 ? 0.025 : 0)
      u[e * 4 + 1] = (0.15 + random() * 1.1) * (random() < 0.5 ? -1 : 1)
      u[e * 4 + 2] = 0.3 + random() * 1.4
      u[e * 4 + 3] = random()
    }
    a.setAttribute('aPos', new InstancedBufferAttribute(s, 3))
    a.setAttribute('aRot', new InstancedBufferAttribute(l, 4))
    a.setAttribute('aProps', new InstancedBufferAttribute(u, 4))
    a.instanceCount = perVariant
    const d = new Mesh(a, material)
    d.frustumCulled = false
    group.add(d)
  }
  const color = new Color()
  return {
    group: group,
    uniforms: uniforms,
    update(e, t) {
      uniforms.uScale.value = t.chips ?? 1
      group.visible = uniforms.uScale.value > 0.01
      uniforms.uCamPos.value.copy(e.position)
      material.color.setRGB(0.3, 0.3, 0.3).lerp(color.copy(t.dust).multiplyScalar(0.35), 0.5)
      uniforms.uEmis.value.copy(t.dust).multiplyScalar(0.012 * t.dustAmt)
      uniforms.uHot.value.copy(t.dust).multiplyScalar(0.6)
    },
  }
}
export { createDebris }
