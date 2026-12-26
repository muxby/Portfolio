import { CatmullRomCurve3, TubeGeometry, Color, Mesh, ShaderMaterial, Vector3 } from 'three'
import { sharedUniforms, fogUniforms, uniformsGLSL, fogGLSL } from './uniforms.js'
import { cursorGLSL } from './noise.js'
function createThread(points, { closed = true } = {}) {
  const curve = new CatmullRomCurve3(points, closed, 'centripetal', 0.5)
  const length = curve.getLength()
  const geometry = new TubeGeometry(curve, Math.min(9e3, Math.floor(length * 3)), 1, 6, closed)
  const uniforms = {
    uColor: {
      value: new Color('#ff2a1a').multiplyScalar(3.2),
    },
    uRadius: {
      value: 0.022,
    },
    uMinPx: {
      value: 9e-4,
    },
    uLength: {
      value: length,
    },
    uHead: {
      value: 0,
    },
    uHeadAmt: {
      value: 1,
    },
    uPluck: {
      value: 1,
    },
    uGain: {
      value: 1,
    },
    ...sharedUniforms,
    ...fogUniforms,
  }
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: uniforms,
      vertexShader: `
      uniform float uRadius, uMinPx, uLength, uPluck;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying vec3 vN;
      ${uniformsGLSL}
      ${cursorGLSL}
      void main(){
        vec3 center = position - normal;
        float dist = distance(center, cameraPosition);
        float r = max(uRadius, dist * uMinPx);
        float d, along;
        vec3 away = cursorAway(center, d, along);
        float infl = exp(-d * d / (0.5 + along * 0.01)) * smoothstep(140.0, 0.0, along);
        float L = uv.x * uLength;
        // A resting cursor only nudges the thread aside; the string rings when the cursor moves.
        float wob = sin(uTime * 34.0 - L * 1.7) * uCursorVel;
        center += away * infl * (0.12 + 0.5 * uCursorVel + wob * 0.25) * uPluck;
        vec3 wp = center + normal * r;
        vUv = uv;
        vWorld = wp;
        vN = normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
      fragmentShader: `
      uniform vec3 uColor;
      uniform float uLength, uHead, uHeadAmt, uGain;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying vec3 vN;
      ${uniformsGLSL}
      ${fogGLSL}
      void main(){
        vec3 V = normalize(cameraPosition - vWorld);
        float facing = abs(dot(normalize(vN), V));
        float L = vUv.x * uLength;
        float train = pow(0.5 + 0.5 * sin(L * 0.21 - uTime * 4.2), 36.0);
        float fine = pow(0.5 + 0.5 * sin(L * 1.9 - uTime * 11.0), 12.0) * 0.35;
        float hd = (L - uHead) / 7.0;
        float head = exp(-hd * hd) * uHeadAmt;
        float core = pow(facing, 1.6);
        float near = mix(0.35, 1.0, smoothstep(0.6, 5.0, distance(cameraPosition, vWorld)));
        vec3 col = uColor * uGain * near * (0.45 + 1.3 * core) * (1.0 + train * 2.4 + fine + head * 5.0);
        col += vec3(1.0, 0.82, 0.76) * (train * 0.9 + head * 2.5) * core * uGain * near;
        col = applyFog(col, vWorld);
        gl_FragColor = vec4(col, 1.0);
      }`,
    }),
  )
  mesh.frustumCulled = false
  const steps = 2400
  const samples = curve.getSpacedPoints(steps)
  let last = 0
  const point = new Vector3()
  return {
    mesh: mesh,
    curve: curve,
    length: length,
    uniforms: uniforms,
    nearestL(e) {
      let n = 1 / 0
      let i = last
      for (let r = -260; r <= 260; r++) {
        let a = last + r
        if (closed) a = (a + steps) % steps
        else if (a < 0 || a > steps) continue
        const o = point.copy(samples[a]).sub(e).lengthSq()
        if (o < n) {
          n = o
          i = a
        }
      }
      if (n > 900)
        for (let t = 0; t < steps; t += 4) {
          const r = point.copy(samples[t]).sub(e).lengthSq()
          if (r < n) {
            n = r
            i = t
          }
        }
      last = i
      return (i / steps) * length
    },
  }
}
export { createThread }
