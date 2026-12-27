import { expect, it, vi } from "vitest";
import { Material, Mesh, MeshStandardMaterial, Scene, ShaderChunk, ShaderLib } from "three";

it("preloads One Thread without changing the meadow's fog or light shaders", async () => {
  const chunks = { ...ShaderChunk };
  const compile = Material.prototype.onBeforeCompile;
  // @ts-expect-error The embedded study is JavaScript without internal type declarations.
  const { configureStudyMaterials } = await import("../../../portal-source/site/src/scene/uniforms.js");
  const scene = new Scene();
  const material = new MeshStandardMaterial();
  const original = vi.fn();
  material.onBeforeCompile = original;
  material.customProgramCacheKey = () => "terrain";
  scene.add(new Mesh(undefined, material), new Mesh(undefined, material));
  configureStudyMaterials(scene);

  expect(ShaderChunk).toEqual(chunks);
  expect(Material.prototype.onBeforeCompile).toBe(compile);
  expect(material.customProgramCacheKey()).toContain("terrain");
  const shader = { ...ShaderLib.standard, uniforms: {} };
  Reflect.apply(material.onBeforeCompile, material, [shader, null]);
  expect(original).toHaveBeenCalledTimes(1);
  expect(shader.vertexShader).toContain("vFogWorldPos");
  expect(shader.fragmentShader).toContain("applyFog(");
  expect(shader.uniforms).toHaveProperty("tNoise");
});
