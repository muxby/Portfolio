import {
  Fog,
  PCFShadowMap,
  DirectionalLight,
  HemisphereLight,
  type InstancedMesh,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Scene,
  Texture,
  Vector2,
  WebGLRenderer,
  type Material,
} from "three";
import { flock, grasses } from "./field";
import { sculpture, skyProbe } from "./sculpture";
import { forest } from "./forest";
import { atmosphere } from "./forestLight";
import { sky, air } from "./air";
import { loadMaps, surfaces } from "./materials";
import { valley, river } from "./valley";
import { studio, bridge } from "./studio";
import { ancient } from "./ancient";
import { cameraPose, clamp, lerp, smooth } from "./route";

export type View = {
  width: number;
  height: number;
  phase: number;
  inner: boolean;
  reduced: boolean;
  instrument: number;
};

export async function createWorld(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  innerPage: boolean,
) {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: false, antialias: true });
  const camera = new PerspectiveCamera(42, 1, 0.035, 120);
  const scene = new Scene();
  const texture = new Texture(image);
  texture.needsUpdate = true;
  const skybox = sky(texture);
  const probe = skyProbe(image);
  scene.environment = probe;
  const hemisphere = new HemisphereLight(0xfff9ee, 0xc2c7bf, 1.51);
  const sun = new DirectionalLight(0xffefd3, 2.72);
  sun.position.set(9, 12, -6);
  const wing = sculpture(),
    birds = flock(),
    grass = grasses(innerPage ? 0 : 1700);
  scene.add(skybox, hemisphere, sun, wing.body, birds.group, grass);

  async function build(maps: Awaited<ReturnType<typeof loadMaps>>) {
    const surfaces3d = surfaces(maps, texture);
    const wood = valley(surfaces3d);
    const cabin = studio(maps);
    // All architecture is static. Bake the sunlight through the mullions
    // once on approach and reuse the depth map while moving inside.
    sun.target.position.set(0, 2, -75);
    sun.position.set(21, 16, -63);
    scene.add(sun.target);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -15,
      right: 15,
      top: 15,
      bottom: -15,
      near: 0.5,
      far: 55,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);
    sun.shadow.normalBias = 0.028;
    sun.shadow.bias = -0.00025;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    cabin.group.traverse((obj) => {
      if (obj instanceof Mesh && !obj.material.transparent) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    const mobile = innerWidth < 800;
    const grove = await forest(surfaces3d, mobile);
    const film = atmosphere(renderer, camera, grove.sun.depth, mobile);
    scene.add(grove.group);
    const tree = ancient(surfaces3d, maps, grove.m);
    const brook = river(),
      crossing = bridge(maps),
      aerosols = air(surfaces3d);
    scene.add(wood.group, cabin.group, tree.root, brook, crossing, aerosols);
    return { grove, film, s: surfaces3d, wood, cabin, tree, brook, crossing, aerosols, maps };
  }
  const mist = (scene.fog = new Fog(0xa2c1bb, 13, 25));
  const world = innerPage ? null : await build(await loadMaps());
  const rebuildSun = () => world?.grove.sun.reset();
  canvas.addEventListener("webglcontextrestored", rebuildSun);
  let time = 0,
    lastWidth = 0,
    lastHeight = 0,
    rotation = 0,
    tilt = 0,
    drag = 0,
    dragTilt = 0,
    station = 1;
  const pointer = new Vector2(),
    target = new Vector2(),
    projected = new Vector2();
  let radius = 0,
    quality = 1,
    samples = 0,
    frameTime = 0;
  function render(view: View, dt: number) {
    const { width, height, inner, reduced } = view;
    const aspect = width / height;
    const mobile = (width <= 700 && height > 550) || aspect <= 0.94;
    if (!reduced && dt > 0) {
      frameTime += dt;
      if (++samples === 36) {
        const avg = frameTime / samples;
        const next = clamp(quality + (avg > 0.036 ? -0.15 : avg < 0.019 ? 0.05 : 0), 0.65, 1);
        if (next !== quality) {
          lastWidth = 0;
          quality = next;
        }
        samples = 0;
        frameTime = 0;
      }
    }
    if (width !== lastWidth || height !== lastHeight) {
      lastWidth = width;
      lastHeight = height;
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, 1.75, Math.sqrt(2650000 / (width * height))) * quality,
      );
      renderer.setSize(width, height, false);
      camera.aspect = aspect;
    }
    if (!reduced) time += dt;
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 6);
    pointer.lerp(target, ease);
    rotation = lerp(rotation, drag, ease);
    tilt = lerp(tilt, dragTilt, ease);
    const p = inner || reduced ? 0 : view.phase;
    const { distance: d, pos, rotation: orientation, fov } = cameraPose(p, mobile);
    camera.position.copy(pos);
    camera.quaternion.copy(orientation);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    const sunlit = 1 - smooth(d, 27, 39) + smooth(d, 47, 59) - smooth(d, 83, 94);
    const dark = smooth(d, 90, 145);
    const lens = Math.tan(MathUtils.degToRad(fov / 2));
    const uniforms = skybox.material.uniforms;
    uniforms["lens"]!.value.set(lens * aspect, lens);
    uniforms["shift"]!.value = inner ? (mobile ? -0.2 : -0.236) : 0;
    uniforms["haze"]!.value = (1 - sunlit) * 0.994;
    const inside = smooth(d, 65, 69) * (1 - smooth(d, 82, 86));
    hemisphere.intensity = 1.42 - 0.78 * inside - 0.73 * dark;
    sun.intensity = 2.05 - 0.73 * inside - 1.79 * dark;
    scene.environmentIntensity = 1 - 0.7 * inside - 0.83 * dark;
    // The initial flight is measured from the first camera position. The
    // sculpture climbs away from the physical path and out of the valley.
    const x = inner ? (mobile ? 0.5 : 0.795) : mobile ? 0.497 : 0.72;
    const y = inner ? (mobile ? 0.424 : 0.312) : mobile ? 0.552 : 0.415;
    const size = inner ? (mobile ? 0.183 : 0.327) : mobile ? 0.3 : 0.515;
    const diameter = Math.min(size, aspect * (mobile ? 0.67 : 0.429));
    const lift = smooth(p, 0, 8);
    const span = 2 * Math.tan((21 * Math.PI) / 180) * 6;
    const offset = (0.5 - y) * span;
    const initialPitch = mobile ? 0.16 : 0.105;
    const cy = offset * Math.cos(initialPitch) + 6 * Math.sin(initialPitch);
    const cx = (x - 0.5) * span * aspect;
    wing.body.position.set(
      cx * (1 - lift) + 0.13 * pointer.x,
      3.06 + cy + lift * 5.9 + 0.063 * Math.sin(time * 0.98),
      -6 - 13 * lift,
    );
    wing.body.scale.setScalar((span * diameter) / 4.15);
    wing.body.rotation.set(
      -0.06 + tilt + 0.09 * Math.sin(time * 0.49) + pointer.y * 0.14,
      -0.24 + rotation + 0.22 * Math.sin(time * 0.35) + pointer.x * 0.31 + lift * 1.04,
      0.14 + 0.04 * Math.sin(0.57 * time) + lift * 0.24,
    );
    wing.open(time, lift);
    wing.body.visible = p < 8;
    projected.set(x * width, y * height);
    radius = p < 3 ? diameter * height * 0.64 : 0;
    grass.position.set(0, 2.51, -11.6);
    grass.visible = !inner && d < 13;
    grass.material.uniforms["time"]!.value = time;
    birds.group.position.set(((time * 0.39) % 40) - 2, 5.9 + Math.sin(time * 0.29) * 0.52, -26);
    birds.fly(time);
    birds.group.visible = d < 24;

    if (world) {
      const { wood, s, cabin, tree, crossing, brook, aerosols } = world;
      world.grove.update(renderer, d);
      wood.update(d);
      wood.group.visible = p > 1.8;
      s.crest.value = smooth(p, 1.8, 6.3);
      s.clearSky.value = sunlit;
      s.shift.value = uniforms["shift"]!.value = -0.134 * inside;
      const far = lerp(28, 17, dark) + 10 * smooth(d, 130, 140);
      s.range.set(5, lerp(6, far, smooth(d, 1.8, 14)));
      s.mist.set(lerp(0.481, 0.12, dark), lerp(0.636, 0.252, dark), lerp(0.62, 0.261, dark));
      s.mist.lerp({ x: 0.787, y: 0.845, z: 0.888 }, sunlit);
      const entering = smooth(d, 55, 74);
      s.mist.lerp(
        { x: 0.58 - dark * 0.353, y: 0.7 - dark * 0.36, z: 0.709 - dark * 0.33 },
        entering,
      );
      uniforms["mist"]!.value.copy(s.mist);
      s.time.value = time;
      mist.color.setRGB(s.mist.x, s.mist.y, s.mist.z, "srgb");
      const approach = smooth(d, 49, 66) * (1 - smooth(d, 84, 90));
      mist.near = 12 + 11 * approach;
      mist.far = 24 + 15 * approach;
      cabin.group.visible = d > 42 && d < 96;
      if (cabin.group.visible && !renderer.shadowMap.enabled) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.needsUpdate = true;
      }
      tree.root.visible = d > 120;
      tree.update(p);
      if (station !== view.instrument) {
        station = view.instrument;
        cabin.draw(station);
      }
      crossing.visible = d > 5 && d < 134;
      crossing.children.forEach((mesh) => {
        const start = mesh.userData["start"];
        mesh.visible = d > start && d < mesh.userData["end"];
        if (mesh.visible && mesh.userData["marker"])
          mesh.traverse((child) => {
            if (child instanceof Mesh) child.material.opacity = smooth(d, start, start + 2.5);
          });
      });
      brook.visible = d > 18 && d < 55;
      brook.material.uniforms["time"]!.value = time;
      aerosols.visible = d > 10;
    }
    if (world && d > 81 && d < 155) world.film.render(scene, d);
    else renderer.render(scene, camera);
  }
  return {
    render,
    hover(x: number, y: number) {
      target.set(clamp((x / lastWidth) * 2 - 1, -1, 1), clamp((y / lastHeight) * 2 - 1, -1, 1));
      return Math.hypot(x - projected.x, y - projected.y) < radius;
    },
    turn(dx: number, dy: number) {
      drag += 0.009 * dx;
      dragTilt = clamp(dragTilt + dy * 0.006, -1.38, 1.38);
    },
    dispose() {
      const textures = new Set([texture, probe, ...Object.values(world?.maps ?? {})]);
      const materials = new Set<Material>();
      scene.traverse((obj) => {
        if ("geometry" in obj) {
          const mesh = obj as Mesh;
          mesh.geometry.dispose();
          if ("isInstancedMesh" in mesh) (mesh as InstancedMesh).dispose();
          for (const mat of [mesh.material].flat()) materials.add(mat);
        }
      });
      materials.forEach((mat) => {
        if ("map" in mat && mat.map instanceof Texture) textures.add(mat.map);
        mat.dispose();
      });
      textures.forEach((map) => map.dispose());
      world?.s.shadows.texture.dispose();
      canvas.removeEventListener("webglcontextrestored", rebuildSun);
      world?.grove.dispose();
      world?.film.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
