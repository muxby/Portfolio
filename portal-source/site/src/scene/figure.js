import { retryAsset, retryUrl } from '../../../../src/components/meadow/assetRetry'
import {
  CanvasTexture,
  SRGBColorSpace,
  Group,
  Color,
  Vector2,
  Quaternion,
  Vector3,
  Matrix4,
  SpriteMaterial,
  Sprite,
  Euler,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { patchMaterial, insertShader } from './surfaces.js'
import { smoothstep, clamp, damp, lerp } from './math.js'
const radians = Math.PI / 180
const sleepPose = {
  spine: [16, 0, 2],
  spine1: [16, 0, 1],
  chest: [11, 2, 0],
  neck: [15, 0, 0],
  head: [16, 5, -3],
  shoulderL: [0, -10, 3],
  shoulderR: [0, 10, -3],
  upper_armL: [-52, -12, 8],
  upper_armR: [-46, 10, -10],
  forearmL: [-80, -22, 0],
  forearmR: [-86, 24, 0],
  handL: [12, 0, 6],
  handR: [10, 0, -6],
  thighL: [-100, -4, 5],
  thighR: [-92, 4, -4],
  shinL: [116, 0, 0],
  shinR: [108, 0, 0],
  footL: [30, 0, 2],
  footR: [26, 0, -2],
}
const openPose = {
  spine: [-4, 0, 0],
  spine1: [-5, 0, 0],
  chest: [-7, 0, 0],
  neck: [-1, 0, 0],
  head: [-3, 0, 0],
  shoulderL: [0, 6, 8],
  shoulderR: [0, -6, -8],
  upper_armL: [10, 0, 24],
  upper_armR: [10, 0, -24],
  forearmL: [-62, 8, 0],
  forearmR: [-62, -8, 0],
  handL: [-12, 0, 0],
  handR: [-12, 0, 0],
  thighL: [-14, 0, 11],
  thighR: [-14, 0, -11],
  shinL: [26, 0, 0],
  shinR: [26, 0, 0],
  footL: [14, 0, -6],
  footR: [14, 0, 6],
}
const flightPose = {
  spine: [-6, 0, 0],
  spine1: [-7, 0, 0],
  chest: [-8, 0, 0],
  neck: [-28, 0, 0],
  head: [-26, 0, 0],
  shoulderL: [0, 8, 6],
  shoulderR: [0, -8, -6],
  upper_armL: [30, 0, 14],
  upper_armR: [30, 0, -14],
  forearmL: [-16, 0, 0],
  forearmR: [-16, 0, 0],
  handL: [-4, 0, 0],
  handR: [-4, 0, 0],
  thighL: [6, 0, 6],
  thighR: [3, 0, -6],
  shinL: [22, 0, 0],
  shinR: [12, 0, 0],
  footL: [44, 0, 0],
  footR: [40, 0, 0],
}
const jointNames = Object.keys(sleepPose)
function haloTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.18, 'rgba(255,245,190,0.85)')
  gradient.addColorStop(0.45, 'rgba(255,210,60,0.25)')
  gradient.addColorStop(1, 'rgba(255,190,20,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
function createFigure({ url = '/portal/models/figure.v4.glb', scale = 2 } = {}) {
  const group = new Group()
  const rig = new Group()
  group.add(rig)
  const uniforms = {
    uRim: {
      value: 0,
    },
    uRimCol: {
      value: new Color('#b9b2ff'),
    },
    uPortrait: { value: 0 },
    uShade: {
      value: 1,
    },
    uSpec: {
      value: 0.12,
    },
    uCharge: {
      value: 0,
    },
    uChargeT: {
      value: 0,
    },
    uYRange: {
      value: new Vector2(0, 1),
    },
    uSSS: {
      value: 1,
    },
  }
  const state = {
    ready: false,
    charge: 0,
    model: null,
    bones: {},
    rest: {},
    head: null,
    eyes: [],
    halos: [],
    ctrl: {
      reachL: 0,
      reachR: 0,
      kick: 0,
      open: 0,
      lookW: 0,
    },
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const ready = retryAsset(attempt => loader.loadAsync(retryUrl(url, attempt)))
    .then(loadModel)
    .catch(error => console.warn('[figure]', error))
  let hip
  let chest
  function loadModel(e) {
    const n = e.scene
    let skin
    n.traverse((mesh) => {
      if (!mesh.isSkinnedMesh) return
      // The hairline and ear fade move with the head, outside their rest bounds.
      mesh.frustumCulled = false
      if (!mesh.material.transparent) skin = mesh
    })
    if (!skin) return
    n.updateMatrixWorld(true)
    const o = {}
    for (let e of skin.skeleton.bones) o[e.name] = e
    const u = new Quaternion()
    for (let e of jointNames) {
      const t = o[e]
      if (t) {
        t.getWorldQuaternion(u)
        state.rest[e] = {
          L0: t.quaternion.clone(),
          W0: u.clone(),
          W0inv: u.clone().invert(),
          pos: t.getWorldPosition(new Vector3()),
        }
      }
    }
    const d = (e, t) => t.clone().applyQuaternion(state.rest[e].W0inv).normalize()
    state.rest.head.fLocal = d('head', new Vector3(0, 0, 1))
    state.rest.neck.fLocal = d('neck', new Vector3(0, 0, 1))
    for (let e of ['L', 'R']) {
      const t = state.rest[`upper_arm${e}`]
      const n = state.rest[`forearm${e}`]
      t.fLocal = d(`upper_arm${e}`, n.pos.clone().sub(t.pos))
    }
    state.bones = o
    const f = o.head
    const p = new Matrix4().copy(f.matrixWorld).invert()
    const m = haloTexture()
    hip = new SpriteMaterial({
      map: m,
      color: new Color(0, 0, 0),
      blending: 2,
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
    chest = new SpriteMaterial({
      map: m,
      color: new Color(0, 0, 0),
      blending: 2,
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
    // Pupil positions in the HiTem3D model's rest pose.
    for (const x of [-0.041, 0.04]) {
      const t = new Vector3(x, 0.801, 0.115).applyMatrix4(p)
      const n = new Sprite(hip)
      n.position.copy(t)
      n.scale.setScalar(0.05)
      n.renderOrder = 31
      f.add(n)
      state.eyes.push(n)
      const r = new Sprite(chest)
      r.position.copy(t)
      r.renderOrder = 30
      f.add(r)
      state.halos.push(r)
    }
    state.head = f
    const h = skin.material
    h.side = 2
    h.metalness = 0
    h.roughness = 1
    if ('specularIntensity' in h) {
      h.specularIntensity = 0.1
    }
    if ('clearcoat' in h) {
      h.clearcoat = 0
    }
    if ('sheen' in h) {
      h.sheen = 0
    }
    h.envMapIntensity = 0.35
    h.color.setScalar(0.72)
    skin.geometry.computeBoundingBox()
    uniforms.uYRange.value.set(skin.geometry.boundingBox.min.y, skin.geometry.boundingBox.max.y)
    patchMaterial(h, {
      key: 'figure-skin',
      uniforms: uniforms,
      keyShade: 0.5,
      vertex: (e) => {
        e = insertShader(e, '#include <common>', 'varying vec3 vObjP;')
        return insertShader(e, '#include <begin_vertex>', 'vObjP = position;')
      },
      fragment: (e) => {
        e = insertShader(
          e,
          '#include <common>',
          'uniform float uRim, uPortrait, uShade, uSpec, uCharge, uChargeT, uSSS; uniform vec3 uRimCol; uniform vec2 uYRange; varying vec3 vObjP; float gSkin = 0.0;',
        )
        e = insertShader(
          e,
          '#include <color_fragment>',
          `
          diffuseColor.rgb *= uShade;
          {
            vec3 al = diffuseColor.rgb;
            float mx = max(al.r, max(al.g, al.b)), mn = min(al.r, min(al.g, al.b));
            float sat = (mx - mn) / max(mx, 1e-4);
            gSkin = smoothstep(-0.005, 0.02, al.r - al.g) * smoothstep(-0.005, 0.01, al.g - al.b)
                  * smoothstep(0.22, 0.42, sat) * smoothstep(0.004 * uShade, 0.03 * uShade, mx);
          }
        `,
        )
        e = insertShader(
          e,
          '#include <lights_physical_pars_fragment>',
          `
          void RE_Direct_Skin( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
            RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
            if ( gSkin * uSSS > 0.001 ) {
              float nl = dot( geometryNormal, directLight.direction );
              vec3 w = vec3( 0.55, 0.28, 0.2 );
              vec3 wrapD = max( ( vec3( nl ) + w ) / ( 1.0 + w ) - vec3( saturate( nl ) ), vec3( 0.0 ) );
              float tr = pow( saturate( dot( geometryViewDir, -normalize( directLight.direction + geometryNormal * 0.4 ) ) ), 3.0 );
              vec3 sss = ( wrapD + tr * vec3( 0.55, 0.16, 0.08 ) ) * directLight.color;
              reflectedLight.directDiffuse += sss * BRDF_Lambert( material.diffuseColor ) * gSkin * uSSS;
            }
          }
          #undef RE_Direct
          #define RE_Direct RE_Direct_Skin
        `,
        )
        e = insertShader(
          e,
          '#include <emissivemap_fragment>',
          `
          float rim = pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 3.0);
          totalEmissiveRadiance += uRimCol * rim * uRim;
          if (uCharge > 0.001) {
            // a surge of light climbs him, feet to crown, over and over (faster as the
            // charge builds); veins of it flicker where the surge is, the silhouette holds
            // a faint edge of it, and the rest of him stays dark
            float hy = clamp((vObjP.y - uYRange.x) / max(1e-3, uYRange.y - uYRange.x), 0.0, 1.0);
            float wob = fbm3(vObjP * 6.0 + vec3(0.0, -uChargeT * 0.6, 0.0)) * 0.06;
            float front = fract(uChargeT * 0.12) * 1.2 - 0.1;
            float dh = hy + wob - front;
            float surge = exp(-dh * dh / 0.003);
            float trail = smoothstep(0.0, -0.08, dh) * smoothstep(-0.45, -0.08, dh) * 0.05;
            float veins = pow(1.0 - abs(fbm3(vObjP * 8.0 + vec3(0.0, -uChargeT * 0.9, 0.0))), 24.0);
            float fr = pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 3.0);
            vec3 ec = mix(vec3(0.55, 0.42, 1.0), vec3(1.0, 0.86, 0.6), smoothstep(0.5, 1.0, uCharge));
            totalEmissiveRadiance += ec * uCharge * (fr * 0.45 + surge * (0.35 + veins * 1.8) + trail) * 1.1;
          }
        `,
        )
        return insertShader(
          e,
          '#include <lights_fragment_end>',
          `
          // Soft fill on the face when the camera comes around in the finale.
          float heightRatio = (vObjP.y - uYRange.x) / max(1e-3, uYRange.y - uYRange.x);
          float fill = smoothstep(0.83, 0.91, heightRatio) * uPortrait;
          reflectedLight.indirectDiffuse += diffuseColor.rgb * fill * 0.32;
          reflectedLight.directSpecular *= uSpec;
          reflectedLight.indirectSpecular *= uSpec;
          reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.14, 0.95, 0.9), gSkin * uSSS);
        `,
        )
      },
    })
    skin.castShadow = skin.receiveShadow = true
    n.scale.setScalar(scale)
    rig.add(n)
    state.model = n
    state.ready = true
  }
  const angles = new Euler()
  const rotation = new Quaternion()
  const delta = new Quaternion()
  const pose = {}
  function applyPose() {
    for (let e of jointNames) {
      const t = state.bones[e]
      const n = state.rest[e]
      if (!t || !n) continue
      const r = pose[e]
      angles.set(r[0] * radians, r[1] * radians, r[2] * radians, 'YXZ')
      rotation.setFromEuler(angles)
      delta.copy(n.W0inv).multiply(rotation).multiply(n.W0)
      t.quaternion.copy(n.L0).multiply(delta)
    }
  }
  const jointPosition = new Vector3()
  const jointRotation = new Quaternion()
  const parentRotation = new Quaternion()
  const direction = new Vector3()
  const target = new Vector3()
  const aim = new Quaternion()
  const identity = new Quaternion()
  function aimJoint(e, t, n, r) {
    const i = state.bones[e]
    const o = state.rest[e]
    if (!i || !o || !o.fLocal || n <= 0.001) return
    i.updateWorldMatrix(true, false)
    i.getWorldPosition(jointPosition)
    i.getWorldQuaternion(jointRotation)
    direction.copy(o.fLocal).applyQuaternion(jointRotation)
    target.copy(t).sub(jointPosition).normalize()
    const s = direction.angleTo(target)
    if (s < 1e-4) return
    aim.setFromUnitVectors(direction, target)
    const c = Math.min(n, r / s)
    // Interpolate in place. slerpQuaternions would overwrite its own target.
    aim.slerp(identity, 1 - c)
    i.parent.getWorldQuaternion(parentRotation)
    i.quaternion.copy(parentRotation.invert().multiply(aim).multiply(jointRotation))
  }
  const origin = new Vector3()
  const eye = new Vector3()
  const lift = new Vector3()
  const reachL = new Vector3()
  const reachR = new Vector3()
  let elapsed = 0
  function update({
    t: e,
    dt: t,
    raycaster: n,
    input: i,
    camera: o,
    awake: l = 0,
    fly: u = 0,
    stir: d = 1,
  }) {
    if (!state.ready || !Number.isFinite(o.position.x + n.ray.direction.x)) return
    const f = state.ctrl
    for (let e in f) {
      if (!Number.isFinite(f[e])) {
        f[e] = 0
      }
    }
    if (!Number.isFinite(state.charge)) {
      state.charge = 0
    }
    const p = smoothstep(0, 1, l)
    const g = smoothstep(0, 1, u)
    const v = (1 - p) * d
    state.head.getWorldPosition(eye)
    const y = n.ray
    const b = Math.max(0, eye.clone().sub(y.origin).dot(y.direction))
    origin.copy(y.origin).addScaledVector(y.direction, b)
    lift.copy(origin)
    rig.worldToLocal(lift)
    const x = state.model.scale.x
    lift.divideScalar(x)
    const S = clamp(1 - origin.distanceTo(eye) / (4 * x), 0, 1)
    const A = S * S * (0.3 + i.energy * 0.9) * v
    f.reachL = damp(f.reachL, smoothstep(0.05, 0.5, lift.x) * A, 3, t)
    f.reachR = damp(f.reachR, smoothstep(-0.05, -0.5, lift.x) * A, 3, t)
    f.kick = damp(f.kick, (smoothstep(-0.1, -0.9, lift.y) + i.energy * 0.35) * v, 3, t)
    f.open = damp(f.open, (S * 0.6 + i.energy * 0.25) * v, 2, t)
    f.lookW = damp(f.lookW, (0.1 + S * S * 0.6) * v, 2, t)
    elapsed += t * (1.25 + p * 0.5)
    const j = Math.sin(elapsed) * (2.2 + p * 1.2 * (1 - g))
    const M = Math.sin(e * 2.6) * i.energy * 5 * v
    for (let e of jointNames) {
      const t = sleepPose[e]
      const n = openPose[e]
      const r = flightPose[e]
      pose[e] = [0, 1, 2].map((e) => lerp(lerp(t[e], n[e], p), r[e], g))
    }
    for (let e of ['spine', 'spine1', 'chest']) pose[e][0] *= 1 - f.open * 0.3
    pose.chest[0] += j
    pose.forearmL[0] += f.reachL * 50
    pose.forearmL[1] += f.reachL * 45
    pose.upper_armL[0] -= f.reachL * 26
    pose.upper_armL[1] += f.reachL * 22
    pose.forearmR[0] += f.reachR * 50
    pose.forearmR[1] -= f.reachR * 45
    pose.upper_armR[0] -= f.reachR * 26
    pose.upper_armR[1] -= f.reachR * 22
    pose.thighL[0] += f.kick * 20 + M
    pose.thighR[0] += f.kick * 14 - M
    pose.shinL[0] -= f.kick * 34
    pose.shinR[0] -= f.kick * 26
    pose.thighL[0] += Math.sin(e * 2.3) * 4 * g
    pose.thighR[0] += Math.sin(e * 2.3 + 2.2) * 4 * g
    pose.footL[0] += Math.sin(e * 1.7) * 6
    pose.footR[0] += Math.sin(e * 1.9 + 1) * 6
    const N = 0.18 * v + 0.35 * p * (1 - g) + g
    const ee = (t, n) => {
      const r = (t, r, i = 0.9) => Math.sin(e * i + n - t) * r * N
      pose['shoulder' + t][2] += r(0, 3)
      pose['upper_arm' + t][0] += r(0.5, 9)
      pose['upper_arm' + t][2] += r(0.9, 6, 0.7) * (t === 'L' ? 1 : -1)
      pose['forearm' + t][0] += r(1.3, 12)
      pose['forearm' + t][1] += r(1.7, 6, 0.7)
      pose['hand' + t][0] += r(2.2, 16)
      pose['hand' + t][2] += r(2.6, 8, 1.1)
    }
    ee('L', 0)
    ee('R', 1.9)
    applyPose()
    rig.updateMatrixWorld(true)
    if (v > 0.01) {
      aimJoint('neck', origin, f.lookW * 0.4, 40 * radians)
      aimJoint('head', origin, f.lookW * 0.85, 60 * radians)
      aimJoint('upper_armL', origin, f.reachL * 0.45, 50 * radians)
      aimJoint('upper_armR', origin, f.reachR * 0.45, 50 * radians)
    }
    const P = smoothstep(0.35, 0.8, l) * (1 - g)
    if (P > 0.01) {
      aimJoint('neck', o.position, P * 0.4, 30 * radians)
      aimJoint('head', o.position, P * 0.9, 50 * radians)
    }
    state.charge = damp(state.charge, smoothstep(0.45, 1, l), 3, t)
    const te = smoothstep(0.3, 0.85, l) * (1 - g)
    state.head.getWorldPosition(eye)
    reachL.copy(o.position).sub(eye).normalize()
    reachR
      .copy(state.rest.head.fLocal)
      .applyQuaternion(state.head.getWorldQuaternion(jointRotation))
    const ne = smoothstep(-0.05, 0.35, reachR.dot(reachL))
    const re = te * (1 + state.charge * 0.5) * ne
    hip.color.setRGB(4.6 * re, 3.8 * re, 0.8 * re)
    chest.color.setRGB(1.4 * re, 1 * re, 0.12 * re)
    for (let e of state.eyes) e.scale.setScalar((0.012 + te * 0.014 + 0) / x)
    for (let e of state.halos) e.scale.setScalar((0.025 + te * 0.04 + state.charge * 0.015 + 0) / x)
  }
  return {
    group: group,
    root: rig,
    uniforms: uniforms,
    ready: ready,
    state: state,
    update: update,
    poses: {
      EMBRYO: sleepPose,
      POWER: openPose,
      FLY: flightPose,
    },
    // Apply after the chase camera moves, including on a direct jump to the end.
    turnToCamera(camera, weight) {
      uniforms.uPortrait.value = weight
      if (!state.ready || weight <= 0) return
      aimJoint('neck', camera.position, weight * 0.12, 7 * radians)
      aimJoint('head', camera.position, weight * 0.29, 16 * radians)
    },
    eyesWorld(e = new Vector3()) {
      return state.ready
        ? e
            .copy(state.eyes[0].getWorldPosition(new Vector3()))
            .add(state.eyes[1].getWorldPosition(new Vector3()))
            .multiplyScalar(0.5)
        : e.copy(group.position)
    },
    bonePoints(e) {
      const t = []
      if (!state.ready) return t
      e.updateWorldMatrix(true, true)
      for (let n of jointNames) {
        if (state.bones[n]) {
          t.push(e.worldToLocal(state.bones[n].getWorldPosition(new Vector3())))
        }
      }
      return t
    },
  }
}
export { createFigure }

