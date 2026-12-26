import { randomStream } from './math.js'
import {
  PlaneGeometry,
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  Color,
  Vector3,
  Mesh,
  ShaderMaterial,
} from 'three'
import { sharedUniforms, fogUniforms, uniformsGLSL, fogGLSL } from './uniforms.js'
import { cursorGLSL, noiseGLSL } from './noise.js'
function createClouds(options = {}) {
  const count = options.count ?? 16
  const random = randomStream(options.seed ?? 3)
  const quad = new PlaneGeometry(1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.index = quad.index
  geometry.setAttribute('position', quad.attributes.position)
  geometry.setAttribute('uv', quad.attributes.uv)
  const positions = new Float32Array(count * 3)
  const parameters = new Float32Array(count * 4)
  const spread = options.spread ?? [10, 3, 10]
  const center = options.center ?? [0, 0, 0]
  for (let r = 0; r < count; r++) {
    positions[r * 3] = center[0] + (random() - 0.5) * 2 * spread[0]
    positions[r * 3 + 1] = center[1] + (random() - 0.5) * 2 * spread[1]
    positions[r * 3 + 2] = center[2] + (random() - 0.5) * 2 * spread[2]
    const t = options.sizeMin ?? 6
    const i = options.sizeMax ?? 14
    parameters[r * 4] = t + random() * (i - t)
    parameters[r * 4 + 1] = random() * 100
    parameters[r * 4 + 2] = random() * Math.PI * 2
    parameters[r * 4 + 3] = (random() - 0.5) * 0.08
  }
  geometry.setAttribute('aOffset', new InstancedBufferAttribute(positions, 3))
  geometry.setAttribute('aData', new InstancedBufferAttribute(parameters, 4))
  geometry.instanceCount = count
  const uniforms = {
    uLit: {
      value: new Color(options.lit ?? '#8aa3ad').multiplyScalar(options.litMul ?? 1),
    },
    uShadow: {
      value: new Color(options.shadow ?? '#0c1418'),
    },
    uOpacity: {
      value: options.opacity ?? 0.6,
    },
    uDensity: {
      value: options.density ?? 0.5,
    },
    uLightDir: {
      value: new Vector3(...(options.lightDir ?? [0, 1, 0])).normalize(),
    },
    uGlow: {
      value: new Color(options.glow ?? '#000000'),
    },
    ...sharedUniforms,
    ...fogUniforms,
  }
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
      blending: 5,
      blendSrc: 201,
      blendDst: 205,
      vertexShader: `
      attribute vec3 aOffset;
      attribute vec4 aData;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vSeed;
      varying float vStir;
      varying float vNear;
      ${uniformsGLSL}
      ${cursorGLSL}
      void main(){
        vec3 c = (modelMatrix * vec4(aOffset, 1.0)).xyz;
        c.y += sin(uTime * 0.05 + aData.y) * 0.4;
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        float a = aData.z + uTime * aData.w;
        vec2 p = position.xy;
        p = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a));
        vec3 wp = c + (right * p.x + up * p.y) * aData.x;
        float dist, along;
        cursorAway(c, dist, along);
        vStir = exp(-dist * dist / (aData.x * aData.x * 0.35)) * (0.35 + uCursorVel);
        vUv = uv;
        vWorld = wp;
        vSeed = aData.y;
        vec4 mv = viewMatrix * vec4(wp, 1.0);
        vNear = smoothstep(0.5, aData.x * 0.6, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
      fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vSeed;
      varying float vStir;
      varying float vNear;
      uniform vec3 uLit, uShadow, uGlow, uLightDir;
      uniform float uOpacity, uDensity;
      ${uniformsGLSL}
      ${noiseGLSL}
      ${fogGLSL}
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        // (nothing to draw outside the puff, or where it has faded at the lens — and those
        // near ones cover the most screen)
        if (r > 1.0 || vNear * uOpacity < 0.004) discard;
        vec3 q = vec3(vUv * 1.9 + vSeed, uTime * 0.022 + vSeed);
        vec2 sw = vec2(snoise(q * 1.2 + 7.0), snoise(q * 1.2 + 3.0)) * (0.3 + vStir * 1.1);
        float n = fbm5(q + vec3(sw, 0.0)) * 0.5 + 0.5;
        float d = n * 1.25 - r * r * 0.95 - (1.0 - uDensity) * 0.55;
        float dens = smoothstep(0.02, 0.5, d) * smoothstep(1.0, 0.7, r);
        float n2 = fbm3(q + vec3(0.0, 0.14, 0.0) + vec3(sw, 0.0)) * 0.5 + 0.5;
        float lit = clamp(0.45 + (n - n2) * 3.5 + p.y * 0.3, 0.0, 1.0);
        vec3 col = mix(uShadow, uLit, lit) + uGlow * vStir * 0.5;
        float T = fogTransmittance(cameraPosition, vWorld);
        col = mix(uFogColor, col, T);
        col += fogScatter(cameraPosition, vWorld, uGlowPos, uGlowColor) * 0.6;
        float alpha = dens * uOpacity * vNear;
        gl_FragColor = vec4(col * alpha, alpha);
      }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = options.renderOrder ?? 5
  return {
    mesh: mesh,
    uniforms: uniforms,
  }
}
export { createClouds }
