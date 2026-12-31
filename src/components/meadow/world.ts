import {
  Fog,
  Frustum,
  Matrix4,
  SRGBColorSpace,
  PCFShadowMap,
  DirectionalLight,
  HemisphereLight,
  type BufferGeometry,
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
import { alpine } from "./alpine";
import { groundCover } from "./groundCover";
import { checkpoint } from "./checkpoint";
import { grasses } from "./field";
import { sculpture, skyProbe } from "./sculpture";
import { forest, loadForest } from "./forest";
import { railway } from "./railway";
import { atmosphere } from "./forestLight";
import { sky, air } from "./air";
import { forestMapCount } from "./forestMaterials";
import { mapCount, loadMaps, surfaces } from "./materials";
import { valley } from "./valley";
import { finishCount, loadFinishes, type Finishes } from "./joinery";
import { bridge, river } from "./crossing";
import { studio } from "./studio";
import { ancient } from "./ancient";
import { cameraPose, clamp, lerp, smooth, warmupPhases } from "./route";

export type View = {
  width: number;
  height: number;
  phase: number;
  inner: boolean;
  reduced: boolean;
  instrument: number;
};

export function createWorld(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  innerPage: boolean,
) {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  if (!gl) return null;
  const renderer = new WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  const camera = new PerspectiveCamera(42, 1, 0.035, 120);
  const scene = new Scene();
  // Update visible subtrees once per frame. The mirror and main pass use
  // the same transforms, and hidden chapters catch up on re-entry.
  scene.matrixWorldAutoUpdate = false;
  const texture = new Texture(image);
  texture.needsUpdate = true;
  const skybox = sky(texture);
  const probe = skyProbe(image);
  scene.environment = probe;
  const hemisphere = new HemisphereLight(0xfff9ee, 0xc2c7bf, 1.51);
  const sun = new DirectionalLight(0xffefd3, 2.72);
  sun.position.set(9, 12, -6);
  const wing = sculpture(),
    hills = alpine(texture),
    grass = grasses(innerPage ? 0 : innerWidth < 700 ? 8800 : 16500, texture);
  let gust = 0,
    windPhase = 0,
    at = 0.5;
  scene.add(skybox, hemisphere, sun, wing.body, hills, grass);

  async function build(
    maps: Awaited<ReturnType<typeof loadMaps>>,
    finishes: Finishes,
    woodland: Awaited<ReturnType<typeof loadForest>>,
  ) {
    const surfaces3d = surfaces(maps, texture);
    const wood = valley(surfaces3d);
    const verge = grasses(innerWidth < 700 ? 13500 : 26500, texture, true);
    verge.material.uniforms = {
      ...grass.material.uniforms,
      shadeMap: { value: surfaces3d.shadows.texture },
    };
    const cover = groundCover(grass, surfaces3d.shadows.texture, innerWidth < 700);
    const camp = checkpoint();
    scene.add(verge, camp, cover);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const cabin = studio(finishes);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const rail = railway(finishes);
    maps.medieval_wood.colorSpace = SRGBColorSpace;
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
    sun.shadow.normalBias = 0.014;
    sun.shadow.radius = 2.8;
    sun.shadow.bias = -0.000095;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const mobile = innerWidth < 800;
    const grove = await forest(surfaces3d, mobile, woodland);
    const film = atmosphere(renderer, camera, grove.sun.depth, mobile);
    grove.group.add(rail.structures);
    scene.add(grove.group, rail.group);
    const tree = ancient(surfaces3d, maps, grove.m);
    const brook = river(finishes),
      crossing = bridge(finishes, maps.mossy_rock, surfaces3d.shadows.texture),
      aerosols = air(surfaces3d);
    scene.add(wood.group, cabin.group, tree.root, brook.mesh, crossing, aerosols);
    return {
      cover,
      verge,
      camp,
      grove,
      rail,
      film,
      s: surfaces3d,
      wood,
      cabin,
      tree,
      brook,
      crossing,
      aerosols,
      maps,
      finishes,
    };
  }
  const mist = (scene.fog = new Fog(0xa2c1bb, 13, 25));
  // Draw the sky, wing and moving wildflowers while the larger studio and
  // woodland textures download. Keep one camera and canvas throughout.
  let world: Awaited<ReturnType<typeof build>> | null = null;
  async function populate(progress: (n: number) => void) {
    if (innerPage) return undefined;
    let done = 0;
    const count = mapCount + finishCount + forestMapCount + 1;
    const loadedOne = () => progress(8 + Math.floor((78 * ++done) / count));
    world = await build(
      ...(await Promise.all([loadMaps(loadedOne), loadFinishes(loadedOne), loadForest(loadedOne)])),
    );
    progress(88);
    return { graph: world.cabin.ready };
  }
  let shadowZone = 0;
  const rebuildSun = () => {
    shadowZone = -1;
    world?.grove.resetSun();
    lastPhase = -1;
  };
  canvas.addEventListener("webglcontextrestored", rebuildSun);
  let time = 0,
    lastWidth = 0,
    lastHeight = 0,
    rotation = 0,
    tilt = 0,
    drag = 0,
    dragTilt = 0;
  const pointer = new Vector2(),
    target = new Vector2(),
    projected = new Vector2();
  let radius = 0,
    quality = 1,
    samples = 0,
    frameTime = 0;
  async function warmup(view: View, active: () => boolean, progress: (n: number) => void) {
    if (!world || !active() || gl?.isContextLost()) return;

    // Three links different programs for each light count, shadow state and
    // output target. Exercise the real camera, reflection and film passes.
    // One triangle per geometry binds its complete buffers and textures.
    const ranges = new Map<BufferGeometry, number>();
    scene.traverse((object) => {
      if (object instanceof Mesh) ranges.set(object.geometry, object.geometry.drawRange.count);
    });
    for (const [i, phase] of warmupPhases.entries()) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (!active() || gl?.isContextLost()) return;
      // Bake full geometry once, and again if the context was restored.
      world.grove.group.visible = true;
      world.grove.sun.bake(renderer, world.grove.group);
      try {
        for (const [geometry, count] of ranges) geometry.drawRange.count = Math.min(3, count);
        renderer.setScissor(0, 0, 1, 1);
        renderer.setScissorTest(true);
        render({ ...view, phase }, 0, true);
      } finally {
        for (const [geometry, count] of ranges) geometry.drawRange.count = count;
        renderer.setRenderTarget(null);
        renderer.setScissorTest(false);
        // The abbreviated shadow pass must never be reused for a real view.
        shadowZone = -1;
      }
      progress(88 + Math.round(((i + 1) * 10) / warmupPhases.length));
    }
  }
  const frustum = new Frustum();
  const clip = new Matrix4();
  let lastPhase = -1,
    lastAspect = 0,
    lastMobile = false;
  function render(view: View, dt: number, warming = false) {
    const { width, height, inner, reduced } = view;
    if (width < 1 || height < 1) return;
    const aspect = width / height;
    const mobile = (width <= 700 && height > 550) || aspect <= 0.94;
    if (!reduced && dt > 0) {
      frameTime += dt;
      if (++samples === 60) {
        const avg = frameTime / samples;
        const next = clamp(quality + (avg > 0.031 ? -0.08 : avg < 0.0175 ? 0.03 : 0), 0.78, 1);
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
    const basin = 0.42 * smooth(d, 15, 26) * (1 - smooth(d, 24, 34));
    uniforms["haze"]!.value = Math.max(basin, (1 - sunlit) * 0.994);
    const inside = smooth(d, 65, 69) * (1 - smooth(d, 82, 86));
    const throughStudio = smooth(d, 22, 37) * (1 - smooth(d, 81, 87));
    hemisphere.intensity = 1.42 - 0.21 * throughStudio - 0.74 * inside - 0.73 * dark;
    sun.intensity = 2.05 + 2.65 * throughStudio - 1.79 * dark;
    scene.environmentIntensity = 1 - 0.79 * inside - 0.83 * dark;
    // The initial flight is measured from the first camera position. The
    // sculpture climbs away from the physical path and out of the valley.
    const x = inner ? (mobile ? 0.5 : 0.795) : mobile ? 0.497 : 0.72;
    const y = inner ? (mobile ? 0.424 : 0.312) : mobile ? 0.552 : 0.415;
    const size = inner ? (mobile ? 0.183 : 0.327) : mobile ? 0.3 : 0.515;
    const diameter = Math.min(size, aspect * (mobile ? 0.67 : 0.429));
    const lift = smooth(p, 0, 8);
    const span = 2 * Math.tan((21 * Math.PI) / 180) * 6;
    const offset = (0.5 - y) * span;
    const initialPitch = 0.105;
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
    wing.body.visible = p < 8;
    if (wing.body.visible) wing.open(time, lift);
    projected.set(x * width, y * height);
    radius = p < 3 ? diameter * height * 0.64 : 0;
    if (!reduced) {
      gust *= Math.exp(-dt * 2.25);
      windPhase += dt * (2.3 + 9.5 * gust);
    }
    grass.material.uniforms["phase"]!.value = windPhase;
    grass.material.uniforms["wind"]!.value = gust;
    grass.material.uniforms["cursor"]!.value = at;
    grass.visible = !inner && d < 13;
    if (grass.visible) grass.trimBehind(d);
    grass.material.uniforms["time"]!.value = time;
    hills.visible = !inner && d < 24;
    // Keep the far ridges outside the finite valley even at its edge.
    hills.position.z = -Math.max(0, d - 6);
    hills.material.uniforms["time"]!.value = time;
    hills.material.uniforms["wind"]!.value = windPhase;

    if (world) {
      const { wood, s, cabin, tree, crossing, brook, aerosols } = world;
      brook.mesh.visible = d > 30 && d < 49;
      if (lastPhase !== p || lastAspect !== aspect || lastMobile !== mobile) {
        lastPhase = p;
        lastAspect = aspect;
        lastMobile = mobile;
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(
          clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        );
        const reflection = brook.mesh.visible ? brook.prepare(camera) : undefined;
        world.cover.update(d, frustum, reflection);
        world.grove.update(renderer, d, frustum, reflection);
        wood.update(d);
      }
      world.verge.visible = d < 153 && (d < 65 || d > 72);
      if (world.verge.visible) world.verge.trimBehind(d);
      world.camp.visible = d > 5 && d < 36;
      if (world.camp.visible) world.camp.update(reduced || warming ? 0 : performance.now() / 1000);
      world.rail.update(d, time);
      s.clearSky.value = sunlit * (1 - basin);
      s.shift.value = uniforms["shift"]!.value = -0.134 * inside;
      const far = lerp(28, 17, dark) + 10 * smooth(d, 130, 140);
      s.range.set(lerp(8, 5, smooth(d, 0, 12)), lerp(14, far, smooth(d, 0, 9)));
      s.mist.set(lerp(0.481, 0.12, dark), lerp(0.636, 0.252, dark), lerp(0.62, 0.261, dark));
      s.mist.lerp({ x: 0.787, y: 0.845, z: 0.888 }, sunlit);
      const entering = smooth(d, 55, 74);
      s.mist.lerp(
        {
          x: 0.46 - dark * 0.304,
          y: 0.637 - dark * 0.351,
          z: 0.593 - dark * 0.308,
        },
        entering,
      );
      uniforms["mist"]!.value.copy(s.mist);
      s.time.value = time;
      mist.color.setRGB(s.mist.x, s.mist.y, s.mist.z, "srgb");
      const approach = smooth(d, 45, 60) * (1 - smooth(d, 84, 90));
      mist.near = 12 + 21 * approach;
      mist.far = 24 + 22 * approach;
      cabin.group.visible = d > 42 && d < 96;
      const zone =
        d >= 90 && d < 157
          ? 3 + Math.floor((d - 90) / 16)
          : d > 47 && d < 90
            ? 2
            : d > 17 && d <= 47
              ? 1
              : 0;
      if (zone !== shadowZone) {
        shadowZone = zone;
        renderer.shadowMap.enabled = zone !== 0;
        if (zone === 0) {
          sun.target.position.set(0, 2, -75);
          sun.position.set(21, 16, -63);
        } else {
          const center = zone >= 3 ? 98 + (zone - 3) * 16 : zone === 2 ? 75 : 44;
          sun.target.position.set(0, 1, -center);
          if (zone >= 3) sun.position.set(12.96, 19, -center - 10.62);
          else sun.position.set(-26, 13.8, 14 - center);
          renderer.shadowMap.needsUpdate = true;
        }
      }
      tree.root.visible = d > 120;
      if (tree.root.visible) tree.update(p);
      if (d > 56 && d < 79) cabin.draw(view.instrument, time);
      crossing.visible = d > 5 && d < 134;
      crossing.children.forEach((mesh) => {
        const start = mesh.userData["start"];
        mesh.visible = d > start && d < mesh.userData["end"];
        if (mesh.visible && mesh.userData["marker"])
          mesh.traverse((child) => {
            if (child instanceof Mesh) child.material.opacity = smooth(d, start, start + 2.5);
          });
      });
      aerosols.visible = d > 10;
    }
    for (const object of scene.children) {
      if (object.visible) object.updateMatrixWorld();
    }
    if (world?.brook.mesh.visible) world.brook.update(renderer, scene, time);
    if (world && d > 25 && d < 151) world.film.render(scene, d, warming);
    else renderer.render(scene, camera);
  }
  return {
    render,
    warmup,
    populate,
    gust(x: number, dx: number) {
      at = clamp(x, 0, 1);
      gust = clamp(gust + dx * 5, -0.77, 0.77);
    },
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
        if ("emissiveMap" in mat && mat.emissiveMap instanceof Texture)
          textures.add(mat.emissiveMap);
        mat.dispose();
      });
      if (world)
        for (const set of Object.values(world.finishes))
          for (const map of Object.values(set)) textures.add(map);
      textures.forEach((map) => map.dispose());
      world?.s.shadows.texture.dispose();
      canvas.removeEventListener("webglcontextrestored", rebuildSun);
      world?.camp.dispose();
      world?.grove.dispose();
      world?.film.dispose();
      world?.brook.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
