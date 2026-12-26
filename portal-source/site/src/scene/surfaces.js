import { ShaderChunk, MeshStandardMaterial, Color } from 'three'
import { fogUniforms, sharedUniforms, uniformsGLSL } from './uniforms.js'
import { noiseGLSL, cursorGLSL, bumpGLSL, gradientGLSL } from './noise.js'
let materialId = 0
const shadeGLSL = (e, t) => `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if (receiveShadow && uKeyShade > 0.001) {
    float kSd = mix(1.0, gKeySh, uKeyShade * ${e.toFixed(2)});
    reflectedLight.directDiffuse *= kSd;
    reflectedLight.indirectDiffuse *= kSd;
    reflectedLight.directSpecular *= kSd;
    ${t ? 'totalEmissiveRadiance *= kSd;' : ''}
  }
#endif`
const shadowSource =
  'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;'
if (!ShaderChunk.lights_fragment_begin.includes(shadowSource)) {
  console.warn('[materials] three changed its light loop: the key shade falls back to no shadow')
}
const shadowShader = ShaderChunk.lights_fragment_begin.replace(
  shadowSource,
  `gKeySh = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		directLight.color *= gKeySh;`,
)
function patchMaterial(
  material,
  {
    uniforms = {},
    vertex: vertex,
    fragment: fragment,
    key: key,
    keyShade = 1,
    keyShadeGlow = false,
  } = {},
) {
  const programKey = key || `patch-${materialId++}`
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (e) => {
    Object.assign(e.uniforms, fogUniforms, sharedUniforms, uniforms)
    if (vertex) {
      e.vertexShader = vertex(e.vertexShader)
    }
    if (fragment) {
      e.fragmentShader = fragment(e.fragmentShader)
    }
    if (keyShade > 0 && e.fragmentShader.includes('#include <lights_fragment_end>')) {
      e.fragmentShader = e.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
float gKeySh = 1.0;`,
        )
        .replace('#include <lights_fragment_begin>', shadowShader)
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>\n${shadeGLSL(keyShade, keyShadeGlow)}`,
        )
    }
    const i = `${uniformsGLSL}\n${noiseGLSL}\n${cursorGLSL}\n`
    e.vertexShader = e.vertexShader.replace('#include <common>', `#include <common>\n${i}`)
    e.fragmentShader = e.fragmentShader.replace(
      '#include <common>',
      `#include <common>\n${i}\n${bumpGLSL}\n${gradientGLSL}`,
    )
  }
  material.customProgramCacheKey = () => programKey
  return material
}
function fadeTerrain(material, { center = [0, 0], radius: radius, rim = 0 }) {
  const onCompile = material.onBeforeCompile
  const cacheKey = material.customProgramCacheKey
    ? material.customProgramCacheKey.bind(material)
    : () => ''
  const [originX, originZ] = center.map((e) => e.toFixed(2))
  const distance = radius.toFixed(2)
  material.onBeforeCompile = (t, n) => {
    onCompile.call(material, t, n)
    t.vertexShader = insertShader(
      t.vertexShader,
      '#include <common>',
      'varying vec3 vGF; varying float vGod;',
    )
    t.vertexShader = insertShader(
      t.vertexShader,
      '#include <begin_vertex>',
      `
      vGF = position;
      vGod = smoothstep(${distance} * 1.6 + 40.0, ${distance} * 3.2 + 80.0, distance(cameraPosition, (modelMatrix * vec4(${originX}, 0.0, ${originZ}, 1.0)).xyz));`,
    )
    t.fragmentShader = insertShader(
      t.fragmentShader,
      '#include <common>',
      'varying vec3 vGF; varying float vGod;',
    )
    t.fragmentShader = insertShader(
      t.fragmentShader,
      '#include <clipping_planes_fragment>',
      `
      ${rim ? '' : 'if (vGod > 0.001)'} {
        vec2 gq = (vGF.xz - vec2(${originX}, ${originZ})) / ${distance};
        float gn = snoise(vec3(gq * 3.0, 4.0)) * 0.5 + 0.5;
        ${rim ? `float gr = ${rim.toFixed(3)} * (0.74 + gn * 0.2 + snoise(vec3(gq * 11.0, 9.0)) * 0.06);` : 'float gr = 1.6;'}
        if (length(gq) > mix(gr, 0.45 + gn * 0.4, vGod)) discard;
      }`,
    )
  }
  material.customProgramCacheKey = () => `${cacheKey()}|gf${distance}|${rim}`
  material.needsUpdate = true
  return material
}
const insertShader = (e, t, n, r = true) => e.replace(t, r ? `${t}\n${n}` : `${n}\n${t}`)
function createSurface(options = {}) {
  const material = new MeshStandardMaterial({
    color: options.color ?? '#2a2a2c',
    roughness: options.roughness ?? 0.9,
    metalness: options.metalness ?? 0,
    envMapIntensity: options.env ?? 1,
    side: options.side ?? 0,
    flatShading: options.flat ?? false,
  })
  if (options.emissive) {
    material.emissive.set(options.emissive)
    material.emissiveIntensity = options.emissiveIntensity ?? 1
  }
  const uniforms = {
    uBump: {
      value: options.bump ?? 0.03,
    },
    uBumpFreq: {
      value: options.bumpFreq ?? 2.5,
    },
    uBump2: {
      value: options.bump2 ?? 0.008,
    },
    uBumpFreq2: {
      value: options.bumpFreq2 ?? 16,
    },
    uVar: {
      value: options.variation ?? 0.3,
    },
    uVarFreq: {
      value: options.varFreq ?? 0.8,
    },
    uCracks: {
      value: options.cracks ?? 0,
    },
    uCrackFreq: {
      value: options.crackFreq ?? 1.2,
    },
    uCavity: {
      value: new Color(options.cavity ?? '#000000'),
    },
    uCavityAmt: {
      value: options.cavityAmt ?? 0,
    },
    uRim: {
      value: new Color(options.rim ?? '#000000'),
    },
    uRimPow: {
      value: options.rimPow ?? 3,
    },
  }
  const fragment = (e) => stoneShader(e)
  patchMaterial(material, {
    uniforms: uniforms,
    key: `surface-${options.key ?? 'default'}`,
    vertex: (e) => {
      e = insertShader(e, '#include <common>', 'varying vec3 vObjPos;')
      e = insertShader(
        e,
        '#include <begin_vertex>',
        `
        vObjPos = position;
        #ifdef USE_INSTANCING
          vObjPos += instanceMatrix[3].xyz * 0.37;
        #endif
      `,
      )
      return e
    },
    fragment: fragment,
  })
  material.userData.fragmentPatch = fragment
  return material
}
const stoneShader = (e) => {
  e = insertShader(
    e,
    '#include <common>',
    `
        varying vec3 vObjPos;
        uniform float uBump, uBumpFreq, uBump2, uBumpFreq2, uVar, uVarFreq, uCracks, uCrackFreq, uCavityAmt, uRimPow;
        uniform vec3 uCavity, uRim;
        float crackMask(vec3 p){
          float n = snoise(p * uCrackFreq) + 0.5 * snoise(p * uCrackFreq * 2.3 + 4.1);
          return (1.0 - smoothstep(0.0, 0.05, abs(n))) * smoothstep(-0.2, 0.4, snoise(p * 0.7 + 9.0));
        }
      `,
  )
  e = insertShader(
    e,
    '#include <color_fragment>',
    `
        float nv = fbm3(vObjPos * uVarFreq);
        float cav = smoothstep(0.1, -0.5, snoise(vObjPos * uBumpFreq * 0.9 + 2.0));
        diffuseColor.rgb *= mix(1.0 - uVar, 1.0 + uVar, nv * 0.5 + 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, uCavity, cav * uCavityAmt);
        float cracks = uCracks > 0.0 ? crackMask(vObjPos) * uCracks : 0.0;
        diffuseColor.rgb *= 1.0 - cracks * 0.85;
      `,
  )
  e = insertShader(
    e,
    '#include <normal_fragment_maps>',
    `
        // (the bump is shaded from the noise's own slope: smooth however close the lens gets)
        float nLev = noiseLevel(vObjPos);
        vec3 hgtG = fbm3dL(vObjPos * uBumpFreq, nLev, uBumpFreq).yzw * (uBump * uBumpFreq) + snoisedL(vObjPos * (uBumpFreq2 * 1.6), grainLevel(nLev, uBumpFreq2 * 1.6)).yzw * (uBump2 * uBumpFreq2 * 1.6);
        normal = perturbNormalG(-vViewPosition, normal, vObjPos, hgtG, -cracks * 0.02);
      `,
  )
  e = insertShader(
    e,
    '#include <emissivemap_fragment>',
    `
        float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), uRimPow);
        totalEmissiveRadiance += uRim * rimF;
      `,
  )
  return e
}
export { patchMaterial, insertShader, createSurface, fadeTerrain }
