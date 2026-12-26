import { noiseGLSL } from './noise.js'
import { ShaderMaterial, Color, Group, TorusGeometry, Mesh, RingGeometry } from 'three'
const arcShader = {
  vertex: `
    varying vec2 vUv; varying vec3 vW;
    void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragment: `
    uniform vec3 uCol; uniform float uAmt, uT, uSeed;
    varying vec2 vUv; varying vec3 vW;
    ${noiseGLSL}
    void main(){
      // energy, not a hoop: it runs round the ring in broken, flickering arcs
      float a = vUv.x * 6.2831853;
      float n = snoise(vec3(cos(a) * 2.2, sin(a) * 2.2, uT * 1.7 + uSeed)) * 0.5 + 0.5;
      float arcs = smoothstep(0.45, 0.82, n);
      float core = 1.0 - abs(vUv.y - 0.5) * 2.0;
      // never a bright bar across the lens when the camera is right up against him
      float near = smoothstep(0.3, 1.1, distance(vW, cameraPosition));
      gl_FragColor = vec4(uCol * uAmt * (0.06 + arcs * 1.5) * core * near, 1.0);
    }`,
}
function arcMaterial(seed) {
  return new ShaderMaterial({
    uniforms: {
      uCol: {
        value: new Color('#d9c8ff').multiplyScalar(3),
      },
      uAmt: {
        value: 0,
      },
      uT: {
        value: 0,
      },
      uSeed: {
        value: seed,
      },
    },
    vertexShader: arcShader.vertex,
    fragmentShader: arcShader.fragment,
    transparent: true,
    blending: 2,
    depthWrite: false,
    side: 2,
    toneMapped: false,
  })
}
function createCharge() {
  const group = new Group()
  group.name = 'charge'
  const tube = new TorusGeometry(1, 0.012, 6, 160)
  tube.rotateX(Math.PI / 2)
  const rings = [0, 1, 2].map((n) => {
    const r = new Mesh(tube, arcMaterial(n * 7.3))
    r.renderOrder = 40
    r.frustumCulled = false
    group.add(r)
    return r
  })
  const ringGeometry = new RingGeometry(0.96, 1, 160, 1)
  ringGeometry.rotateX(-Math.PI / 2)
  const shock = new Mesh(ringGeometry, arcMaterial(31))
  shock.material.uniforms.uCol.value.set('#fff0c8').multiplyScalar(4)
  shock.renderOrder = 41
  shock.frustumCulled = false
  group.add(shock)
  const color = new Color()
  const cool = new Color('#b9a0ff')
  const warm = new Color('#fff0c4')
  const shockRadius = (e) => 0.3 + 12 * (1 - (1 - e) ** 2.2)
  return {
    group: group,
    shockRadius: shockRadius,
    set({
      charge: t = 0,
      lead: r = 0,
      shock: l = 0,
      foot: u = 0,
      head: d = 2,
      x: f = 0,
      z: p = 0,
      r: m = 0.5,
      t: h = 0,
    }) {
      group.visible = t > 0.002 || (l > 0 && l < 1)
      if (!group.visible) return
      const g = d - u
      color.copy(cool).lerp(warm, Math.min(1, t))
      rings.forEach((e, n) => {
        const i = e.material.uniforms
        i.uT.value = h
        let o
        let s
        if (n === 0) {
          o = Math.min(1, r)
          s = 0.35 * (1 - o) + 0.65 * Math.sin(Math.PI * o)
        } else {
          o = (h * 0.5 + n / 2) % 1
          s = Math.sin(Math.PI * o)
        }
        e.position.set(f, u + o * g, p)
        e.scale.setScalar(m * (1.15 - 0.35 * (Math.abs(o - 0.45) * 2) ** 2))
        i.uAmt.value = s * t * (n === 0 ? 1.2 : 0.7)
        i.uCol.value.copy(color).multiplyScalar(2)
      })
      shock.visible = l > 0 && l < 1
      if (shock.visible) {
        shock.position.set(f, u + g * 0.42, p)
        shock.scale.setScalar(shockRadius(l))
        shock.material.uniforms.uAmt.value = (1 - l) ** 1.5 * 1.8
        shock.material.uniforms.uT.value = h
      }
    },
  }
}
export { createCharge }
