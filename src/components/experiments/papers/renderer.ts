import * as THREE from "three";
import {
  PAPER_COUNT,
  PAPER_HEIGHT,
  PAPER_WIDTH,
  paperExhibits,
  paperPose,
  advancePaperProgress,
} from "./motion";

const palette = [
  ["#ffffff", "#1d1d1f", "#ff4d00"],
  ["#1d1d1f", "#f5f5f7", "#ff4d00"],
  ["#eae8e3", "#1d1d1f", "#1d1d1f"],
  ["#ffffff", "#1d1d1f", "#2563eb"],
  ["#161618", "#ffffff", "#ff8539"],
  ["#f0ede6", "#1d1d1f", "#ff4d00"],
  ["#f7f4ef", "#1d1d1f", "#10b981"],
  ["#1d1d1f", "#f5f5f7", "#38bdf8"],
] as const;
const vertexShader = `
uniform float uTime, uCurl, uWarp, uHover;
varying vec2 vUv;
varying float vShade;
void main() {
  vUv = uv; vec3 pos = position;
  float edgeFactor = (uv.y - 0.5) * 2.0;
  float wave = sin(uv.x * 3.14159 + uTime * 1.4) * 0.12 * uCurl;
  float bend = (pos.x * pos.x + pos.y * pos.y) * 0.14 * uCurl;
  float scrollWarp = sin(uv.y * 3.14159) * uWarp * 0.24;
  float hoverRipple = sin(uv.x * 6.0 + uTime * 3.0) * 0.04 * uHover;
  pos.z += wave - bend + scrollWarp + hoverRipple;
  pos.x += edgeFactor * 0.05 * uCurl;
  vShade = 0.92 + pos.z * 0.18;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`;
const fragmentShader = `
uniform sampler2D uMap;
uniform float uOpacity;
varying vec2 vUv;
varying float vShade;
void main() {
  vec4 tex = texture2D(uMap, gl_FrontFacing ? vUv : vec2(1.0-vUv.x,vUv.y));
  gl_FragColor = vec4(tex.rgb * clamp(vShade, 0.78, 1.08), tex.a * uOpacity);
  #include <colorspace_fragment>
}`;

function paperTexture(i: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const c = canvas.getContext("2d")!;
  const item = paperExhibits[i];
  const [bg, fg, accent] = palette[i % palette.length]!;
  c.fillStyle = bg;
  c.fillRect(0, 0, 512, 640);
  c.strokeStyle = fg;
  c.globalAlpha = 0.16;
  c.lineWidth = 3;
  c.strokeRect(3, 3, 506, 634);
  c.globalAlpha = 1;
  c.fillStyle = fg;
  c.font = "500 20px monospace";
  c.fillText(`SHEET ${String(i + 1).padStart(2, "0")}`, 36, 55);
  c.textAlign = "right";
  c.fillText(item ? `EXPERIMENT ${item.number}` : "MOTION STUDY", 476, 55);
  c.textAlign = "left";
  c.save();
  c.translate(256, 285);
  c.fillStyle = accent;
  if (i % 3 === 0) {
    c.beginPath();
    c.arc(0, 0, 119, 0, Math.PI * 2);
    c.fill();
  } else if (i % 3 === 1) {
    c.fillRect(-140, -120, 280, 240);
  } else {
    c.beginPath();
    c.moveTo(0, -140);
    c.lineTo(144, 120);
    c.lineTo(-144, 120);
    c.closePath();
    c.fill();
  }
  if (item) {
    c.fillStyle = i % 3 === 1 && bg === "#1d1d1f" ? "#1d1d1f" : "#fff";
    c.font = "700 82px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(item.number, 0, 12);
    c.textBaseline = "alphabetic";
    c.textAlign = "left";
  }
  c.restore();
  c.fillStyle = fg;
  c.font = "600 39px Arial";
  c.fillText(item?.title ?? "Motion study", 36, 526, 440);
  c.globalAlpha = 0.68;
  c.font = "400 22px Arial";
  c.fillText(item?.medium ?? "Paper / Spatial study", 36, 565, 440);
  c.globalAlpha = 1;
  if (item) {
    c.font = "600 20px monospace";
    c.fillText("OPEN EXPERIMENT ↗", 36, 610, 440);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

type Controls = { curl: number; speed: number; wireframe: boolean; reset: number };
export function createPaperRenderer(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  journey: HTMLElement,
  links: Map<number, HTMLAnchorElement>,
  current: () => Controls,
  onReady: () => void,
  onLost: () => void,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.z = 7.2;
  const geometry = new THREE.PlaneGeometry(PAPER_WIDTH, PAPER_HEIGHT, 24, 24);
  const cards = Array.from({ length: PAPER_COUNT }, (_, i) => {
    const texture = paperTexture(i);
    const uniforms = {
      uMap: { value: texture },
      uTime: { value: i * 0.7 },
      uCurl: { value: 0.45 },
      uWarp: { value: 0 },
      uHover: { value: 0 },
      uOpacity: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.frustumCulled = false;
    // Linked sheets remain visually in front of decoration, so projected hit areas
    // never turn a decorative sheet covering an experiment into an invisible link.
    mesh.renderOrder = paperExhibits[i] ? 1 : 0;
    scene.add(mesh);
    return { mesh, mat, texture, uniforms, ready: false };
  });
  let width = 1,
    height = 1,
    frame = 0,
    last = 0,
    lastY = window.scrollY,
    velocity = 0,
    time = 0,
    progress = 0,
    previousReset = current().reset,
    active = true,
    visible = true,
    ready = false;
  let pointerX = 0,
    pointerY = 0;
  const observer = new ResizeObserver(() => {
    width = Math.max(1, stage.clientWidth);
    height = Math.max(1, stage.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
  });
  observer.observe(stage);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
  });
  intersection.observe(journey);
  const pointer = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / Math.max(r.width, 1)) * 2 - 1;
    pointerY = 1 - ((e.clientY - r.top) / Math.max(r.height, 1)) * 2;
  };
  function leave() {
    pointerX = pointerY = 0;
  }
  stage.addEventListener("pointermove", pointer);
  stage.addEventListener("pointerleave", leave);
  const vec = new THREE.Vector3();
  const edges = Array.from({ length: 4 }, (_, side) =>
    Array.from({ length: 7 }, (_, j): [number, number] => {
      const t = j / 7;
      return side === 0 ? [t, 1] : side === 1 ? [1, 1 - t] : side === 2 ? [1 - t, 0] : [0, t];
    }),
  ).flat();
  // Project the same curved sheet outline as the vertex shader to align native
  // link hit regions with the paper, not an unrelated rectangular hit box.
  function projectLink(i: number) {
    const link = links.get(i);
    if (!link) return;
    const { mesh, uniforms: u } = cards[i]!;
    const points = edges.map(([x, y]): [number, number] => {
      const px = (x - 0.5) * PAPER_WIDTH,
        py = (y - 0.5) * PAPER_HEIGHT;
      const z =
        Math.sin(x * Math.PI + u.uTime.value * 1.4) * 0.12 * u.uCurl.value -
        (px * px + py * py) * 0.14 * u.uCurl.value +
        Math.sin(y * Math.PI) * u.uWarp.value * 0.24 +
        Math.sin(x * 6 + u.uTime.value * 3) * 0.04 * u.uHover.value;
      vec
        .set(px + (y - 0.5) * 0.1 * u.uCurl.value, py, z)
        .applyMatrix4(mesh.matrixWorld)
        .project(camera);
      return [(vec.x * 0.5 + 0.5) * width, (0.5 - vec.y * 0.5) * height];
    });
    const minX = Math.min(...points.map((p) => p[0])),
      maxX = Math.max(...points.map((p) => p[0]));
    const minY = Math.min(...points.map((p) => p[1])),
      maxY = Math.max(...points.map((p) => p[1]));
    const w = Math.max(1, maxX - minX),
      h = Math.max(1, maxY - minY);
    Object.assign(link.style, {
      left: `${minX}px`,
      top: `${minY}px`,
      width: `${w}px`,
      height: `${h}px`,
      clipPath: `polygon(${points.map(([x, y]) => `${((x - minX) / w) * 100}% ${((y - minY) / h) * 100}%`).join(",")})`,
      zIndex: String(Math.round((mesh.position.z + 4) * 100)),
    });
  }
  function tick(now: number) {
    if (!active) return;
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const scrollY = window.scrollY,
      dy = scrollY - lastY;
    lastY = scrollY;
    if (!visible || document.hidden) return;
    const controls = current();
    time += dt;
    const rect = journey.getBoundingClientRect();
    const travel = Math.max(
      1,
      journey.offsetHeight -
        (journey.querySelector<HTMLElement>(".paper-sticky")?.offsetHeight ?? innerHeight),
    );
    const targetProgress = Math.max(0, Math.min(1, -rect.top / travel));
    // Raw scroll drives the target; the bounded playhead always traverses the
    // intermediate poses, even when the visitor jumps to the footer.
    progress = advancePaperProgress(progress, targetProgress, dt);
    journey.setAttribute("data-motion-progress", progress.toFixed(5));
    const raw = Math.abs(dy) < 2 ? 0 : Math.max(-0.75, Math.min(0.75, dy * 0.012));
    velocity += (raw - velocity) * (1 - Math.pow(0.92, dt * 60));
    if (Math.abs(velocity) < 0.004) velocity = 0;
    const reset = previousReset !== controls.reset;
    previousReset = controls.reset;
    if (reset) {
      velocity = 0;
    }
    const smoothing = 1 - Math.pow(0.935, dt * 60);
    cards.forEach(({ mesh, mat, uniforms, ready: cardReady }, i) => {
      const link = links.get(i);
      const hover = link?.matches(":hover,:focus-visible") ? 1 : 0;
      const p = paperPose(
        i,
        progress,
        time,
        controls.speed,
        controls.curl,
        camera.aspect,
        pointerX,
        pointerY,
      );
      const s = cardReady ? smoothing : 1;
      mesh.position.lerp(new THREE.Vector3(p.x, p.y, p.z), s);
      const target = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx, p.ry, p.rz));
      mesh.quaternion.slerp(target, s);
      mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, p.scale, s));
      uniforms.uTime.value += dt * controls.speed;

      uniforms.uWarp.value = THREE.MathUtils.lerp(uniforms.uWarp.value, velocity, s);
      uniforms.uHover.value = THREE.MathUtils.lerp(uniforms.uHover.value, hover, s);
      uniforms.uCurl.value = THREE.MathUtils.lerp(uniforms.uCurl.value, p.curl + hover * 0.12, s);
      uniforms.uOpacity.value = THREE.MathUtils.lerp(uniforms.uOpacity.value, p.opacity, s);
      mat.wireframe = controls.wireframe;
      cards[i]!.ready = true;
      mesh.updateMatrixWorld();
      projectLink(i);
    });
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady();
    }
  }
  function loss(e: Event) {
    e.preventDefault();
    active = false;
    cancelAnimationFrame(frame);
    onLost();
  }
  canvas.addEventListener("webglcontextlost", loss);
  frame = requestAnimationFrame(tick);
  return () => {
    active = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    intersection.disconnect();
    stage.removeEventListener("pointermove", pointer);
    stage.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("webglcontextlost", loss);
    for (const { texture, mat } of cards) {
      texture.dispose();
      mat.dispose();
    }
    geometry.dispose();
    renderer.dispose();
    journey.removeAttribute("data-motion-progress");
    for (const link of links.values()) link.removeAttribute("style");
  };
}
