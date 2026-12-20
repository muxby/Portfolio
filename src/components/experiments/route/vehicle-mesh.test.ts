import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  decodeVehicleMesh,
  vehicleParkingEnvelope,
  vertexStride,
} from "./vehicle-mesh";
import { rideSlots, vehicleModelUrl, vehicleModels } from "./vehicle-models";
import { measureSites, measureSatelliteSites, waterfrontPark } from "./world";
import { chapters, pathAt } from "./stops";
import { compileVehicleGlb } from "./vehicle-glb";
import { overlaps } from "./site-layout";

const dir = new URL(
  "../../../../public/experiments/route/vehicles/",
  import.meta.url,
);

function fixture() {
  const positions = [
    [-1, 0, -0.5],
    [1, 0, -0.5],
    [-1, 0, 0.5],
    [1, 1, 0.5],
  ];
  const order = [0, 1, 2, 1, 3, 2];
  const vertices = new ArrayBuffer(
    16 + vertexStride * positions.length + order.length * 2,
  );
  const view = new DataView(vertices);
  view.setUint32(0, 0x46445631);
  view.setUint32(4, positions.length, true);
  view.setUint32(8, order.length, true);
  positions.forEach((p, i) => {
    const base = 16 + vertexStride * i;
    p.forEach((n, j) => view.setFloat32(base + j * 4, n, true));
    view.setUint32(base + 20, 0xc9a75bff);
  });
  order.forEach((n, i) =>
    view.setUint16(16 + vertexStride * positions.length + i * 2, n, true),
  );
  return vertices;
}

describe("Field Drive vehicle geometry", () => {
  it("only advertises local files in the fixed garage slots, with content-based revisions", () => {
    for (const [index, id] of rideSlots.entries()) {
      const model = vehicleModels[index];
      const file = new URL(id + ".fdv", dir);
      const source = new URL(
        "../../../../assets/field-drive/vehicles/" + id + ".glb",
        import.meta.url,
      );
      let generatedData: Uint8Array | undefined;
      if (existsSync(source)) {
        try {
          generatedData = compileVehicleGlb(readFileSync(source));
        } catch {
          // Unsupported uploads intentionally do not displace a bundled fallback.
        }
      }
      if (!generatedData && !existsSync(file)) {
        expect(model).toBeUndefined();
        continue;
      }
      const data = Uint8Array.from(generatedData ?? readFileSync(file));
      const revision = createHash("sha256")
        .update(data)
        .digest("hex")
        .slice(0, 12);
      expect(model).toMatchObject({ id, revision });
      const suffix = generatedData ? ".generated.fdv" : ".fdv";
      expect(vehicleModelUrl(model!)).toBe(
        "/experiments/route/vehicles/" + id + suffix + "?v=" + revision,
      );
      const { vertices, indices, count } = decodeVehicleMesh(data.buffer);
      expect(count % 3).toBe(0);
      expect(indices.length).toBe(count * 2);
      expect(vertices.length % vertexStride).toBe(0);
    }
  });

  it("rejects truncated, oversized, unknown, malformed and out-of-range geometry", () => {
    const encoded = fixture();
    expect(decodeVehicleMesh(encoded).count).toBe(6);
    expect(() => decodeVehicleMesh(encoded.slice(0, 15))).toThrow();
    expect(() => decodeVehicleMesh(encoded.slice(0, -1))).toThrow();
    expect(() => decodeVehicleMesh(new ArrayBuffer(2_000_000))).toThrow();
    const modify = (fn: (d: DataView) => void) => {
      const b = encoded.slice();
      fn(new DataView(b));
      return b;
    };
    for (const b of [
      modify((d) => d.setUint8(0, 0)),
      modify((d) => d.setUint32(4, 60_000, true)),
      modify((d) => d.setUint32(12, 1, true)),
      modify((d) => d.setFloat32(16, NaN, true)),
      modify((d) => d.setFloat32(20, -1, true)),
      modify((d) => d.setFloat32(24, 2, true)),
      modify((d) => d.setUint8(39, 128)),
      modify((d) => d.setUint16(d.byteLength - 2, 65_535, true)),
    ])
      expect(() => decodeVehicleMesh(b)).toThrow();
  });

  it("fits the maximum replacement envelope between route endpoints and all 24 landmarks", () => {
    const bounds = vehicleParkingEnvelope;
    const sites = measureSites();
    const stops = [...sites, ...measureSatelliteSites(sites)];
    const start = waterfrontPark(chapters[0]!, bounds);
    const end = waterfrontPark(chapters[7]!, bounds);
    expect(start).toBeGreaterThanOrEqual(chapters[0]!);
    expect(start - chapters[0]!).toBeLessThan(0.06);
    expect(end).toBeLessThanOrEqual(chapters[7]!);
    expect(chapters[7]! - end).toBeLessThan(0.06);
    for (let step = 0; step <= 900; step++) {
      const p = pathAt(start + ((end - start) * step) / 900);
      const c = Math.cos(p.angle),
        s = Math.sin(p.angle);
      const corners = [bounds.minX, bounds.maxX].flatMap((x) =>
        [bounds.minZ, bounds.maxZ].map(
          (z) =>
            [
              p.x + 1.47 * (x * c - z * s),
              p.z + 1.47 * (x * s + z * c),
            ] as const,
        ),
      );
      const footprint = {
        minX: Math.min(...corners.map((p) => p[0])),
        maxX: Math.max(...corners.map((p) => p[0])),
        minZ: Math.min(...corners.map((p) => p[1])),
        maxZ: Math.max(...corners.map((p) => p[1])),
      };
      // Envelope is symmetric, so this checks both travel directions.
      expect(stops.some((stop) => overlaps(stop.limits, footprint, 0.05))).toBe(
        false,
      );
    }
  });
});
