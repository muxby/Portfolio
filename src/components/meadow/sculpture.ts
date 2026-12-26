import {
  BufferAttribute,
  Curve,
  Mesh,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
  type Texture,
} from "three";

const tau = 2 * Math.PI;

// A continuous trefoil. Broader bends and an asymmetric cross section give the
// metal a soft, poured shape, including when viewed from the side.
class Knot extends Curve<Vector3> {
  constructor() {
    super();
  }
  override getPoint(t: number, point = new Vector3()) {
    const a = t * tau;
    return point.set(
      Math.sin(a) + 2 * Math.sin(2 * a),
      Math.cos(a) - 2 * Math.cos(2 * a),
      -1.13 * Math.sin(3 * a),
    );
  }
}

function castKnot() {
  const path = new Knot();
  const rings = 300;
  const sides = 64;
  const geometry = new TubeGeometry(path, rings, 1, sides, true);
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  const p = new Vector3();
  const n = new Vector3();
  const offset = new Vector3();
  const occlusion = new Float32Array(positions.count);
  const samples = Array.from({ length: 60 }, (_, i) => path.getPointAt(i / 60));
  for (let i = 0; i <= rings; i++) {
    const center = path.getPointAt(i / rings);
    const t = (tau * i) / rings;
    for (let j = 0; j <= sides; j++) {
      const index = i * (sides + 1) + j;
      const a = (tau * j) / sides;
      const radius =
        0.696 +
        0.087 * Math.cos(t * 3 + 0.7) +
        0.055 * Math.sin(2 * t) +
        0.046 * Math.sin(2 * a - 3 * t) +
        0.018 * Math.cos(a * 3 + 2 * t);
      n.fromBufferAttribute(normals, index);
      p.copy(center).addScaledVector(n, radius);
      positions.setXYZ(index, p.x, p.y, p.z);
      // Integrate the solid angle blocked by nearby sections of the tube.
      let shade = 0;
      for (const sample of samples) {
        offset.subVectors(sample, p);
        const d2 = offset.lengthSq();
        shade += Math.max(0, offset.dot(n)) / (d2 * d2);
      }
      occlusion[index] = Math.exp(-shade * 0.52);
    }
  }
  geometry.computeVertexNormals();
  // Weld normals across the two duplicated UV boundaries of TubeGeometry.
  function join(a: number, b: number) {
    n.fromBufferAttribute(normals, a).add(p.fromBufferAttribute(normals, b)).normalize();
    normals.setXYZ(a, n.x, n.y, n.z);
    normals.setXYZ(b, n.x, n.y, n.z);
  }
  for (let i = 0; i <= rings; i++) join(i * (sides + 1), i * (sides + 1) + sides);
  for (let j = 0; j <= sides; j++) join(j, rings * (sides + 1) + j);
  geometry.setAttribute("visibility", new BufferAttribute(occlusion, 1));
  geometry.center();
  return geometry;
}

export function sculpture(landscape: Texture) {
  const material = new ShaderMaterial({
    uniforms: { landscape: { value: landscape }, dusk: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float visibility;
      varying float vLight;
      varying vec3 vNormal;
      varying vec3 vIncident;
      void main() {
        vec4 point = modelViewMatrix * vec4(position, 1.);
        vNormal = normalMatrix * normal;
        vIncident = point.xyz;
        vLight = visibility;
        gl_Position = projectionMatrix * point;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLight;
      varying vec3 vNormal;
      varying vec3 vIncident;
      uniform sampler2D landscape;
      uniform float dusk;

      // Project the same field that surrounds the viewer onto the metal.
      // The horizon is sharp, with rougher, cooler reflections at the poles.
      vec3 environment(vec3 r) {
        float u = .5 + .49 * r.x;
        float v = .453 + .55 * r.y;
        float blur = .65 + 3. * smoothstep(.06, .85, abs(r.y));
        vec3 field = textureLod(landscape, vec2(u,v),blur).rgb;
        float y = dot(field,vec3(.26,.57,.17));
        vec3 chrome = mix(vec3(y),field,.55);
        vec3 sky = mix(vec3(.96, .98, 1.),vec3(.27,.47,.69),smoothstep(.05,.85,r.y));
        sky += vec3(.19,.165,.125) * smoothstep(-.5,.94,r.x);
        chrome = mix(chrome, sky, smoothstep(.08,.7,r.y));
        chrome *= .48+.57*smoothstep(-.66,-.05,r.y);
        chrome = mix(chrome,vec3(.045,.068,.085),.65*smoothstep(.5,.98,-r.y));

        // Sun disk and the broad soft bloom from the sky around it.
        float sun = max(0.,dot(r,normalize(vec3(.84,.54,.27))));
        chrome += vec3(1.,.915,.78)*(pow(sun,12.)*.43+pow(sun,390.)*2.8);
        float bounce = max(0.,dot(r,normalize(vec3(-.96,.27,-.45))));
        chrome += vec3(.81,.92,1.) * .53*pow(bounce,9.);
        return chrome;
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 I = normalize(vIncident);
        vec3 R = reflect(I,N);
        float rim = pow(1.-max(0.,dot(N,-I)),4.);
        vec3 metal = environment(R);
        metal = metal * (vLight * 1.16 - .13);
        metal += vec3(.22,.235,.24)*rim;
        metal = mix(metal,metal*vec3(.77,.73,.78)+vec3(.14,.043,.015),dusk);
        gl_FragColor = vec4(metal,1.);
      }
    `,
  });
  return new Mesh(castKnot(), material);
}
