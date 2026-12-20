// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { createHash } from "node:crypto";
import { lstatSync, existsSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";
import {
  decodeVehicleMesh,
  maxVehicleBytes,
} from "./src/components/experiments/route/vehicle-mesh";
import {
  compileVehicleGlb,
  maxVehicleGlbBytes,
} from "./src/components/experiments/route/vehicle-glb";
import type { VehicleAsset } from "./src/components/experiments/route/vehicle-models";

const publicDirectory = new URL(
  "./public/experiments/route/vehicles/",
  import.meta.url,
);
const sourceDirectory = new URL(
  "./assets/field-drive/vehicles/",
  import.meta.url,
);
const publishedPath = "experiments/route/vehicles/";
const assetRevision = (file: Uint8Array) =>
  createHash("sha256").update(file).digest("hex").slice(0, 12);

function localInput(file: URL, maximum: number) {
  if (!existsSync(file)) return undefined;
  const info = lstatSync(file);
  if (!info.isFile() || info.size > maximum)
    throw new Error("Must be a regular file under " + maximum + " bytes.");
  return Uint8Array.from(readFileSync(file));
}

const generated = new Map<string, Uint8Array>();
function discoverVehicles(): VehicleAsset[] {
  return (["camper", "suv", "roadster"] as const).flatMap((id) => {
    let model: Uint8Array<ArrayBuffer> | undefined;
    let generatedFromGlb = false;
    try {
      const source = localInput(
        new URL(id + ".glb", sourceDirectory),
        maxVehicleGlbBytes,
      );
      if (source) {
        model = Uint8Array.from(compileVehicleGlb(source));
        decodeVehicleMesh(model.buffer);
        generatedFromGlb = true;
        generated.set(publishedPath + id + ".generated.fdv", model);
      }
    } catch (error) {
      model = undefined;
      console.warn(
        `[Field Drive] Skipped ${id}.glb: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    try {
      if (!model) {
        model = localInput(
          new URL(id + ".fdv", publicDirectory),
          maxVehicleBytes,
        );
        if (model) decodeVehicleMesh(model.buffer);
      }
    } catch (error) {
      console.warn(
        `[Field Drive] Skipped ${id}.fdv: ${error instanceof Error ? error.message : String(error)}`,
      );
      return [];
    }
    if (!model) return [];
    const entry: VehicleAsset = {
      id,
      revision: assetRevision(model),
      ...(generatedFromGlb ? { generatedFromGlb } : {}),
    };
    try {
      const preview = localInput(
        new URL(id + "-preview.webp", publicDirectory),
        300_000,
      );
      if (preview) entry.previewRevision = assetRevision(preview);
    } catch (error) {
      console.warn(
        `[Field Drive] Skipped ${id} preview: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    return [entry];
  });
}
const vehicles = discoverVehicles();

const fieldDriveVehicles: Plugin = {
  name: "field-drive-vehicle-assets",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = (req.url ?? "").split("?")[0] ?? "";
      // Originals are build inputs, not part of the interactive site's assets.
      if (path.startsWith("/assets/field-drive/vehicles/")) {
        res.statusCode = 404;
        res.end();
        return;
      }
      const data = generated.get(path.slice(1));
      if (!data || (req.method !== "GET" && req.method !== "HEAD")) {
        next();
        return;
      }
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("Content-Length", data.byteLength);
      res.setHeader("Cache-Control", "no-store");
      res.end(req.method === "HEAD" ? undefined : data);
    });
  },
  generateBundle() {
    if (this.environment.name !== "client") return;
    for (const [fileName, source] of generated)
      this.emitFile({ type: "asset", fileName, source });
  },
};

export default defineConfig({
  vite: {
    define: { __FIELD_DRIVE_VEHICLES__: JSON.stringify(vehicles) },
    plugins: [fieldDriveVehicles],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
