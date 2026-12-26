import {
  CanvasTexture,
  SRGBColorSpace,
  ShaderMaterial,
  Color,
  Mesh,
  PlaneGeometry,
  BufferGeometry,
  BufferAttribute,
  Vector3,
} from 'three'
import { sharedUniforms, fogUniforms, uniformsGLSL, fogGLSL } from './uniforms.js'
import { noiseGLSL } from './noise.js'
function labelTexture(
  lines,
  {
    width = 512,
    height = 128,
    font = '500 30px "Geist", sans-serif',
    color = '#ffffff',
    align = 'left',
    lineHeight = 1.25,
    pad: padding = 12,
    bg: background = null,
  } = {},
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  let last = lines
  const draw = (e) => {
    last = e
    ctx.clearRect(0, 0, width, height)
    if (background) {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, width, height)
    }
    ctx.font = font
    ctx.fillStyle = color
    ctx.textBaseline = 'top'
    ctx.textAlign = align
    const l = parseFloat(font.match(/(\d+)px/)[1])
    const p = align === 'left' ? padding : align === 'right' ? width - padding : width / 2
    e.forEach((e, t) => ctx.fillText(e, p, padding + t * l * lineHeight))
    texture.needsUpdate = true
  }
  draw(lines)
  if (document.fonts && !document.fonts.check(font)) {
    document.fonts.load(font).then(
      () => {
        if (last.length) {
          draw(last)
        }
      },
      () => {},
    )
  }
  return {
    texture: texture,
    canvas: canvas,
    ctx: ctx,
    draw: draw,
  }
}
function labelMaterial(texture, color = '#ffffff', intensity = 1, { flicker = 0.1 } = {}) {
  return new ShaderMaterial({
    uniforms: {
      map: {
        value: texture,
      },
      uColor: {
        value: new Color(color).multiplyScalar(intensity),
      },
      uOpacity: {
        value: 1,
      },
      uFlicker: {
        value: flicker,
      },
      ...sharedUniforms,
      ...fogUniforms,
    },
    transparent: true,
    depthWrite: false,
    blending: 2,
    side: 2,
    vertexShader: `
      varying vec2 vUv; varying vec3 vWorld;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 uColor; uniform float uOpacity, uFlicker;
      varying vec2 vUv; varying vec3 vWorld;
      ${uniformsGLSL}
      ${noiseGLSL}
      ${fogGLSL}
      void main(){
        vec4 t = texture2D(map, vUv);
        float fl = 1.0 - uFlicker * step(0.93, hash12(vec2(floor(uTime * 24.0), vWorld.x)));
        float scan = 0.85 + 0.15 * sin(vUv.y * 140.0 + uTime * 6.0);
        vec3 col = uColor * t.rgb * t.a * uOpacity * fl * scan;
        gl_FragColor = vec4(col * fogTransmittance(cameraPosition, vWorld), 1.0);
      }`,
  })
}
function createLabel(
  lines,
  { w: width = 2.4, h: height = 0.6, color = '#ff3322', intensity = 2.2, ...settings } = {},
) {
  const label = labelTexture(lines, settings)
  const material = labelMaterial(label.texture, color, intensity)
  const mesh = new Mesh(new PlaneGeometry(width, height), material)
  mesh.renderOrder = 20
  mesh.userData.draw = label.draw
  return mesh
}
function createBeam(
  start,
  end,
  {
    width = 0.32,
    color = '#ff2a18',
    intensity = 5,
    gaps = [],
    centerGap = 0,
    segments = 96,
    spark = 1,
  } = {},
) {
  const positions = new Float32Array((segments + 1) * 2 * 3)
  const coords = new Float32Array((segments + 1) * 2)
  const sides = new Float32Array((segments + 1) * 2)
  const indices = []
  for (let e = 0; e <= segments; e++) {
    for (let t = 0; t < 2; t++) {
      coords[e * 2 + t] = e / segments
      sides[e * 2 + t] = t === 0 ? -1 : 1
    }
    if (e < segments) {
      const t = e * 2
      indices.push(t, t + 1, t + 2, t + 1, t + 3, t + 2)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('aT', new BufferAttribute(coords, 1))
  geometry.setAttribute('aSide', new BufferAttribute(sides, 1))
  geometry.setIndex(indices)
  const gapSizes = new Float32Array(8)
  gaps.slice(0, 8).forEach((e, t) => (gapSizes[t] = e))
  const uniforms = {
    uA: {
      value: new Vector3(...start),
    },
    uB: {
      value: new Vector3(...end),
    },
    uWidth: {
      value: width,
    },
    uColor: {
      value: new Color(color).multiplyScalar(intensity),
    },
    uGaps: {
      value: gapSizes,
    },
    uGapCount: {
      value: Math.min(8, gaps.length),
    },
    uCenterGap: {
      value: centerGap,
    },
    uOpacity: {
      value: 1,
    },
    uSpark: {
      value: spark,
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
      blending: 2,
      side: 2,
      vertexShader: `
      attribute float aT; attribute float aSide;
      uniform vec3 uA, uB; uniform float uWidth;
      varying float vX; varying float vT; varying float vLen; varying vec3 vWorld;
      void main(){
        vec3 A = (modelMatrix * vec4(uA, 1.0)).xyz;
        vec3 B = (modelMatrix * vec4(uB, 1.0)).xyz;
        vec3 P = mix(A, B, aT);
        vec3 dir = normalize(B - A);
        vec3 view = normalize(cameraPosition - P);
        vec3 side = normalize(cross(dir, view));
        float w = uWidth * (1.0 + distance(P, cameraPosition) * 0.004);
        P += side * aSide * w;
        vX = aSide; vT = aT; vLen = length(B - A); vWorld = P;
        gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
      }`,
      fragmentShader: `
      uniform vec3 uColor; uniform float uGaps[8]; uniform int uGapCount; uniform float uCenterGap, uOpacity, uSpark;
      varying float vX; varying float vT; varying float vLen; varying vec3 vWorld;
      ${uniformsGLSL}
      ${noiseGLSL}
      ${fogGLSL}
      void main(){
        float x = vX;
        float core = exp(-x * x * 420.0);
        float mid = exp(-x * x * 40.0) * 0.35;
        float glow = exp(-x * x * 5.0) * 0.12;
        float s = (vT - 0.5) * vLen;
        float mask = smoothstep(uCenterGap, uCenterGap + 0.04, abs(s));
        for (int i = 0; i < 8; i++) {
          if (i >= uGapCount) break;
          mask *= smoothstep(0.05, 0.1, abs(abs(s) - uGaps[i]));
        }
        float endFade = smoothstep(0.0, 0.06, vT) * smoothstep(1.0, 0.94, vT);
        float fl = 0.92 + 0.08 * sin(uTime * 53.0 + vT * 9.0) - 0.25 * step(0.97, hash12(vec2(floor(uTime * 30.0), 3.0)));
        float sq = (fract(vT - uTime * 0.23) - 0.5) * vLen * 1.2;
        float sp = exp(-sq * sq) * uSpark;
        vec3 col = uColor * ((core * 3.0 + mid) * mask + glow * (0.6 + 0.4 * mask)) * endFade * fl;
        col += uColor * sp * (core * 6.0 + mid * 2.0) * endFade;
        col *= uOpacity * fogTransmittance(cameraPosition, vWorld);
        gl_FragColor = vec4(col, 1.0);
      }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 21
  return {
    mesh: mesh,
    uniforms: uniforms,
  }
}
export { createBeam, createLabel, labelTexture }
