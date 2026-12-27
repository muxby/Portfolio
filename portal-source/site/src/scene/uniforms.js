import { Vector3, Vector2, Color, ShaderChunk } from 'three'
const sharedUniforms = {
  uTime: {
    value: 0,
  },
  uRayO: {
    value: new Vector3(),
  },
  uRayD: {
    value: new Vector3(0, 0, -1),
  },
  uCursor: {
    value: new Vector2(),
  },
  uCursorVel: {
    value: 0,
  },
  uFocus: {
    value: 10,
  },
  uBokeh: {
    value: 1,
  },
  uPixelRatio: {
    value: 1,
  },
  uViewH: {
    value: 1e3,
  },
  uProjScale: {
    value: 1e3,
  },
  uKeyShade: {
    value: 0,
  },
}
const fogUniforms = {
  uFogColor: {
    value: new Color(0),
  },
  uFogDensity: {
    value: 0.01,
  },
  uFogBase: {
    value: 0,
  },
  uFogFalloff: {
    value: 0.02,
  },
  uFogNoise: {
    value: 0.5,
  },
  uGlowPos: {
    value: new Vector3(),
  },
  uGlowColor: {
    value: new Color(0),
  },
  uGlowPos2: {
    value: new Vector3(),
  },
  uGlowColor2: {
    value: new Color(0),
  },
  uFogTime: sharedUniforms.uTime,
  tNoise: {
    value: null,
  },
}
const uniformsGLSL = `
uniform float uTime;
uniform vec3 uRayO;
uniform vec3 uRayD;
uniform vec2 uCursor;
uniform float uCursorVel;
uniform float uFocus;
uniform float uBokeh;
uniform float uPixelRatio;
uniform float uViewH;
uniform float uProjScale;
uniform float uKeyShade;
`
const fogGLSL = `
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uFogBase;
uniform float uFogFalloff;
uniform float uFogNoise;
uniform vec3 uGlowPos;
uniform vec3 uGlowColor;
uniform vec3 uGlowPos2;
uniform vec3 uGlowColor2;
uniform float uFogTime;

#ifndef T_NOISE
#define T_NOISE
uniform highp sampler3D tNoise;
#endif
// drifting density, 0..1 round a half: one lookup into the baked noise (core/noisetex.js)
float fogNoise(vec3 x){ return 0.5 + (texture(tNoise, x * 0.045).r - 0.5) * 1.4; }

float fogTransmittance(vec3 ro, vec3 p){
  vec3 rd = p - ro;
  float dist = length(rd);
  rd /= max(dist, 1e-4);
  float b = max(uFogFalloff, 1e-4);
  float e0 = exp(clamp(-(ro.y - uFogBase) * b, -30.0, 5.0));
  float k = rd.y * b;
  float kd = clamp(dist * k, -12.0, 60.0);
  float integral = abs(k) > 1e-5 ? e0 * (1.0 - exp(-kd)) / k : e0 * dist;
  float n = 1.0;
  if (uFogNoise > 0.0) {
    vec3 q = p * 0.05 + vec3(uFogTime * 0.013, -uFogTime * 0.021, uFogTime * 0.017);
    float nn = fogNoise(q) * 0.65 + fogNoise(q * 2.63 + 3.1) * 0.35;
    n = mix(1.0, 0.25 + nn * 1.5, uFogNoise * smoothstep(420.0, 40.0, dist));
  }
  return exp(-uFogDensity * max(integral, 0.0) * n);
}

vec3 fogScatter(vec3 ro, vec3 p, vec3 L, vec3 col){
  vec3 rd = p - ro;
  float dist = length(rd);
  rd /= max(dist, 1e-4);
  vec3 q = ro - L;
  float bq = dot(rd, q);
  float h2 = max(dot(q, q) - bq * bq, 0.04);
  float s = inversesqrt(h2);
  return col * (s * (atan((dist + bq) * s) - atan(bq * s))) * exp(-sqrt(h2) * 0.045);
}

vec3 applyFog(vec3 col, vec3 p){
  float T = fogTransmittance(cameraPosition, p);
  vec3 c = mix(uFogColor, col, T);
  c += fogScatter(cameraPosition, p, uGlowPos, uGlowColor);
  c += fogScatter(cameraPosition, p, uGlowPos2, uGlowColor2);
  return c;
}
`
// Both WebGL contexts share one Three.js module. Never change ShaderChunk or
// Material.prototype here: the meadow still compiles new materials on scroll.
const directLightCall =
  'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
export const lightsFragment = ShaderChunk.lights_fragment_begin.replaceAll(
  directLightCall,
  `if ( directLight.visible ) { ${directLightCall} }`,
)
const fog_pars_vertex = `
#ifdef USE_FOG
  varying vec3 vFogWorldPos;
#endif
`
const fog_vertex = `
#ifdef USE_FOG
  vFogWorldPos = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);
#endif
`
const fog_pars_fragment = `
#ifdef USE_FOG
  varying vec3 vFogWorldPos;
  ${fogGLSL}
#endif
`
const fog_fragment = `
#ifdef USE_FOG
  gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vFogWorldPos);
#endif
`

// Apply the study's fog after any terrain, shell or surface-specific patch.
// Preserve the original program key so distinct shaders cannot share a program.
export function configureStudyMaterials(scene) {
  const materials = new Set()
  scene.traverse(object => {
    if (object.material) {
      for (const material of [object.material].flat()) materials.add(material)
    }
  })
  for (const material of materials) {
    const compile = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => 'one-thread:' + key
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      Object.assign(shader.uniforms, fogUniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <fog_pars_vertex>', fog_pars_vertex)
        .replace('#include <fog_vertex>', fog_vertex)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <lights_fragment_begin>', lightsFragment)
        .replace('#include <fog_pars_fragment>', fog_pars_fragment)
        .replace('#include <fog_fragment>', fog_fragment)
    }
  }
}
export { sharedUniforms, fogUniforms, uniformsGLSL, fogGLSL }
