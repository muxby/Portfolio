import {
  BufferAttribute,
  MathUtils,
  Mesh,
  SphereGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  WebGLRenderer,
} from "three";
import { flock, grasses } from "./field";
import { sculpture } from "./sculpture";

export type View = {
  width: number;
  height: number;
  phase: number;
  inner: boolean;
  reduced: boolean;
};
const { clamp, lerp, smoothstep } = MathUtils;

function valley(landscape: Texture) {
  const material = new ShaderMaterial({
    uniforms: {
      landscape: { value: landscape },
      extent: { value: new Vector2() },
      origin: { value: new Vector2() },
      shadow: { value: new Vector2() },
      dusk: { value: 0 },
      aspect: { value: 1 },
      shade: { value: 1 },
    },
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=vec4(position.xy,1.,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D landscape;
      uniform vec2 extent;
      uniform vec2 origin;
      uniform vec2 shadow;
      uniform float aspect;
      uniform float shade;
      uniform float dusk;
      varying vec2 vUv;
      void main(){
        vec2 uv = origin + (vUv-.5)*extent;
        vec3 col = texture2D(landscape,uv).rgb;
        // Blend out the distant clouds into high, clear sky as the camera tilts up.
        vec3 zenith = mix(vec3(.52,.73,.913),vec3(.775,.864,.957),uv.x);
        zenith -= vec3(.29,.18,.06)*max(0.,uv.y-1.);
        col = mix(col,zenith,smoothstep(.81,1.,uv.y));
        vec3 warmth = vec3(1.,.84,.68);
        float land=smoothstep(.36,.52,uv.y);
        vec3 sunset=mix(col*vec3(.92,.61,.46),col*warmth+vec3(.26,.025,-.08),land);
        col = mix(col,sunset,dusk);
        vec2 diff=(vUv-shadow)*vec2(aspect*7.8,27.);
        col *= 1.-.52*shade*exp(-dot(diff,diff));
        gl_FragColor=vec4(col,1.);
      }
    `,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

export function createWorld(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  innerPage: boolean,
) {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true, alpha: false });
  const scene = new Scene();
  const camera = new PerspectiveCamera(41.6, 1, 0.1, 100);
  const texture = new Texture(image);
  texture.needsUpdate = true;
  const meadow = valley(texture);
  const knot = sculpture(texture);
  const sphere = new SphereGeometry(1, 48, 32);
  sphere.setAttribute(
    "visibility",
    new BufferAttribute(new Float32Array(sphere.getAttribute("position").count).fill(1), 1),
  );
  const beads = [1, 0.45, 0.73].map((ratio) => {
    const bead = new Mesh(sphere, knot.material);
    scene.add(bead);
    return { bead, ratio };
  });
  const grass = grasses(innerPage ? 0 : 2450);
  const birds = flock();
  scene.add(meadow, knot, grass, birds.group);
  let lastWidth = 0,
    lastHeight = 0;
  let elapsed = 0;
  let rotation = 0,
    tilt = 0;
  const target = new Vector2(),
    pointer = new Vector2();
  let drag = 0;
  let tiltDrag = 0;
  const projected = new Vector2();
  let radius = 0;
  const ground = meadow.material.uniforms;

  function render(view: View, delta: number) {
    const { width, height, inner, reduced } = view;
    const mobile = (width <= 700 && height > 550) || width / height <= 0.94;
    const aspect = width / height;
    if (lastWidth !== width || lastHeight !== height) {
      lastWidth = width;
      lastHeight = height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.8, Math.sqrt(3200000 / (width * height))),
      );
      renderer.setSize(width, height, false);
    }
    elapsed += delta;
    const time = reduced ? 0 : elapsed;
    const ease = reduced ? 1 : 1 - Math.exp(-6 * delta);
    pointer.lerp(target, ease);
    rotation = lerp(rotation, drag, ease);
    tilt = lerp(tilt, tiltDrag, ease);
    const p = reduced ? Math.round(view.phase) : view.phase;
    const step = Math.floor(p);
    const t = smoothstep(p - step, 0.09, 0.91);
    function path(...points: number[]) {
      const start = points[step]!;
      return lerp(start, points[step + 1] ?? start, t);
    }

    // Each stop is composed in viewport coordinates; dollying the camera
    // independently creates parallax between the field, birds and sculpture.
    const x = inner
      ? mobile
        ? 0.5
        : 0.795
      : mobile
        ? path(0.575, 0.5, 0.5, 0.5, 0.5)
        : path(0.725, 0.254, 0.759, 0.262, 0.5);
    const y = inner
      ? mobile
        ? 0.424
        : 0.312
      : mobile
        ? path(0.565, 0.223, 0.191, 0.19, 0.215)
        : path(0.433, 0.507, 0.505, 0.5, 0.281);
    const size = inner
      ? mobile
        ? 0.193
        : 0.302
      : mobile
        ? path(0.306, 0.206, 0.152, 0.15, 0.185)
        : path(0.494, 0.54, 0.486, 0.52, 0.255);
    const diameter = Math.min(size, aspect * (mobile ? 0.648 : 0.348));
    const horizon = inner
      ? mobile
        ? 0.483
        : 0.436
      : mobile
        ? path(0.705, 0.916, 0.99, 0.97, 0.719)
        : path(0.636, 0.89, 0.92, 0.91, 0.72);
    const dusk = inner ? 0 : smoothstep(p, 2, 4);
    const parallax = reduced ? 0 : 1;
    const travel = parallax * (inner ? 0 : Math.sin(p * 1.9));
    const zoom = parallax * Math.sin(p * Math.PI) ** 2;
    const depth = 10 - 1.5 * zoom;
    camera.position.set(travel * 1.8 + pointer.x * 0.28, 0.24 * pointer.y - 0.25 * zoom, depth);
    const span = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * depth;
    const bob = 0.012 * Math.sin(time * 1.07) + pointer.y * 0.009;
    const cx = x + pointer.x * 0.008;
    const cy = y + bob;

    knot.position.set(
      (cx - 0.5) * span * aspect + camera.position.x,
      (0.5 - cy) * span + camera.position.y,
      0,
    );
    knot.scale.setScalar((diameter * span) / 6.62);
    knot.rotation.set(
      -0.23 + tilt + 0.19 * Math.sin(time * 0.42) + pointer.y * 0.23 + p * 0.59 * parallax,
      -0.19 + rotation + 0.27 * Math.sin(time * 0.32) + pointer.x * 0.34 + p * 2.4 * parallax,
      0.28 + 0.14 * Math.sin(time * 0.44) + p * 1.06 * parallax,
      "YXZ",
    );
    knot.material.uniforms["dusk"]!.value = dusk;
    // Satellites follow an inclined orbit around the knot as it turns.
    beads.forEach(({ bead, ratio }, i) => {
      const a =
        [2.49, 2.735, -0.36][i]! + 0.105 * Math.sin(time * 0.38 + i) + p * Math.PI * parallax;
      const distance = [4.12, 4.52, 4.38][i]! * knot.scale.x;
      const z = Math.sin(a * 2 + time * 0.64) * knot.scale.x * 0.72;
      bead.position.set(
        knot.position.x + Math.cos(a) * distance,
        knot.position.y + Math.sin(a) * distance,
        z,
      );
      bead.scale.setScalar(0.39 * ratio * knot.scale.x);
      bead.visible = !inner && !mobile && aspect > 1.4;
    });
    projected.set(cx * width, cy * height);
    radius = diameter * height * 0.5;

    const wide = Math.max(aspect * 0.606, 1);
    const extentY = (inner ? 0.69 : 0.962) / wide - 0.025 * zoom;
    const extentX = (extentY * aspect * image.naturalHeight) / image.naturalWidth;
    ground["extent"]!.value.set(extentX, extentY);
    ground["origin"]!.value.set(
      0.5 + 0.026 * travel + pointer.x * 0.008 + (mobile ? 0.075 : 0),
      0.45 + (horizon - 0.5) * extentY + pointer.y * 0.005,
    );
    ground["aspect"]!.value = aspect;
    ground["shadow"]!.value.set(
      cx - 0.042,
      1 - horizon - (mobile ? 0.164 : 0.108) + 0.013 * travel,
    );
    ground["shade"]!.value = inner ? 0 : (1 - smoothstep(p, 0, 0.65)) * (0.88 + 10 * bob);
    ground["dusk"]!.value = dusk;

    grass.visible = !inner && horizon < 0.82;
    grass.position.set(0, -0.55 - (horizon - 0.636) * 13, -1.6);
    grass.material.uniforms["time"]!.value = time;
    birds.group.position.set(
      ((time * 0.36 + 14) % 38) - 15,
      2.02 + Math.sin(time * 0.27) * 0.58,
      -11,
    );
    birds.fly(time);

    renderer.render(scene, camera);
  }

  return {
    render,
    hover(x: number, y: number) {
      target.set((x / lastWidth) * 2 - 1, (y / lastHeight) * 2 - 1);
      return Math.hypot(projected.x - x, projected.y - y) < radius;
    },
    turn(dx: number, dy: number) {
      drag += dx * 0.009;
      tiltDrag = clamp(tiltDrag + dy * 0.006, -1.6, 1.6);
    },
    dispose() {
      const wing = birds.group.children[0]!.children[0] as Mesh;
      for (const mesh of [wing, knot, meadow, grass]) {
        mesh.geometry.dispose();
        if (!Array.isArray(mesh.material)) mesh.material.dispose();
      }
      sphere.dispose();
      texture.dispose();
      renderer.dispose();
    },
  };
}
