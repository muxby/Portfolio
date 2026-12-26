import {
  Color,
  ShaderMaterial,
  Mesh,
  SphereGeometry,
  BufferGeometry,
  BufferAttribute,
  Points,
  Group,
} from 'three'
import { fogUniforms, sharedUniforms, uniformsGLSL, fogGLSL } from './uniforms.js'
import { noiseGLSL } from './noise.js'
import { randomStream } from './math.js'
function createSky() {
  const uniforms = {
    uSkyTop: {
      value: new Color(),
    },
    uSkyHorizon: {
      value: new Color(),
    },
    uSkyBottom: {
      value: new Color(),
    },
    uNebA: {
      value: new Color(),
    },
    uNebB: {
      value: new Color(),
    },
    uNebAmt: {
      value: 0.5,
    },
    uSkyFog: {
      value: 0.3,
    },
    uHorizonY: {
      value: 0,
    },
    uSkyK: {
      value: 3,
    },
    ...fogUniforms,
    ...sharedUniforms,
  }
  const material = new ShaderMaterial({
    uniforms: uniforms,
    side: 1,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      void main(){
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uSkyTop, uSkyHorizon, uSkyBottom, uNebA, uNebB;
      uniform float uNebAmt, uSkyFog, uHorizonY, uSkyK;
      ${uniformsGLSL}
      ${noiseGLSL}
      ${fogGLSL}
      void main(){
        vec3 d = normalize(vDir);
        float y = d.y - uHorizonY;
        vec3 col = y > 0.0
          ? mix(uSkyHorizon, uSkyTop, 1.0 - exp(-y * uSkyK))
          : mix(uSkyHorizon, uSkyBottom, 1.0 - exp(y * uSkyK * 1.6));
        if (uNebAmt > 0.001) {
          vec3 q = d * 1.65;
          float cd = max(dot(d, uRayD), 0.0);
          q -= uRayD * pow(cd, 10.0) * 0.28 * (0.4 + uCursorVel);
          q += vec3(uTime * 0.0035, uTime * 0.001, uTime * 0.002);
          vec3 w = vec3(fbm3(q + 1.7), fbm3(q + 9.2), fbm3(q + 4.4));
          float n = fbm5(q * 1.25 + w * 1.7);
          float neb = smoothstep(-0.15, 0.8, n);
          neb = neb * neb * (0.55 + 0.45 * smoothstep(-0.2, 0.5, w.y));
          vec3 nc = mix(uNebA, uNebB, smoothstep(-0.25, 0.45, w.x));
          float fil = pow(max(1.0 - abs(fbm3(q * 3.1 + w * 2.2)), 0.0), 7.0);
          col += nc * (neb * 1.4 + fil * 0.5) * uNebAmt;
          col *= 1.0 - smoothstep(0.15, 0.7, fbm3(q * 2.3 - w * 1.3)) * 0.6 * uNebAmt;
        }
        col = mix(col, uFogColor, uSkyFog * (1.0 - smoothstep(0.0, 0.55, abs(y))));
        vec3 far = cameraPosition + d * 1800.0;
        col += fogScatter(cameraPosition, far, uGlowPos, uGlowColor);
        col += fogScatter(cameraPosition, far, uGlowPos2, uGlowColor2);
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
  const sky = new Mesh(new SphereGeometry(10, 48, 24), material)
  sky.frustumCulled = false
  sky.renderOrder = 1e4
  const count = 5200
  const random = randomStream(7)
  const positions = new Float32Array(count * 3)
  const parameters = new Float32Array(count * 2)
  for (let e = 0; e < count; e++) {
    const t = random() * 2 - 1
    const n = random() * Math.PI * 2
    const r = Math.sqrt(1 - t * t)
    positions[e * 3] = Math.cos(n) * r
    positions[e * 3 + 1] = t
    positions[e * 3 + 2] = Math.sin(n) * r
    parameters[e * 2] = random()
    parameters[e * 2 + 1] = random() ** 6
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('aSeed', new BufferAttribute(parameters, 2))
  const starUniforms = {
    uStars: {
      value: 1,
    },
    uHorizonY: uniforms.uHorizonY,
    ...sharedUniforms,
  }
  const stars = new Points(
    geometry,
    new ShaderMaterial({
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: 2,
      vertexShader: `
      attribute vec2 aSeed;
      varying float vA;
      varying vec3 vCol;
      uniform float uStars, uHorizonY;
      ${uniformsGLSL}
      void main(){
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position * 10.0, 1.0);
        gl_Position = p.xyww;
        float tw = 0.65 + 0.35 * sin(uTime * (1.0 + aSeed.x * 3.0) + aSeed.x * 40.0);
        float big = aSeed.y;
        gl_PointSize = (1.0 + big * 3.2) * uPixelRatio;
        vA = uStars * tw * (0.35 + big * 2.2) * smoothstep(-0.08, 0.12, position.y - uHorizonY * 0.5);
        vCol = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.85, 0.7), aSeed.x);
      }`,
      fragmentShader: `
      varying float vA;
      varying vec3 vCol;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        gl_FragColor = vec4(vCol * vA * a * 3.0, 1.0);
      }`,
    }),
  )
  stars.frustumCulled = false
  stars.renderOrder = -999
  const group = new Group()
  group.add(sky, stars)
  return {
    group: group,
    update(t, n) {
      group.position.copy(t.position)
      uniforms.uSkyTop.value.copy(n.skyTop)
      uniforms.uSkyHorizon.value.copy(n.skyHorizon)
      uniforms.uSkyBottom.value.copy(n.skyBottom)
      uniforms.uNebA.value.copy(n.nebA)
      uniforms.uNebB.value.copy(n.nebB)
      uniforms.uNebAmt.value = n.nebAmt
      uniforms.uSkyFog.value = n.skyFog
      uniforms.uHorizonY.value = n.horizonY
      uniforms.uSkyK.value = n.skyK
      starUniforms.uStars.value = n.stars
      stars.visible = n.stars > 0.01
    },
  }
}
export { createSky }
