import { describe, expect, it } from "vitest";
import { compileVehicleGlb } from "./vehicle-glb";
import { decodeVehicleMesh, vertexStride } from "./vehicle-mesh";

type Json = Record<string, unknown>;
function fixture(edit?: (data: Json) => void) {
  const positions = new Float32Array([
    -0.8, 0, -2, 0.8, 0, -2, 0.8, 1.5, -2, -0.8, 1.5, -2, -0.8, 0, 2, 0.8, 0, 2,
    0.8, 1.5, 2, -0.8, 1.5, 2,
  ]);
  const indices = new Uint16Array([
    0, 1, 2, 2, 3, 0, 4, 7, 6, 6, 5, 4, 0, 3, 7, 7, 4, 0, 1, 5, 6, 6, 2, 1, 0,
    4, 5, 5, 1, 0, 3, 2, 6, 6, 7, 3,
  ]);
  const colors = new Uint8Array(8 * 4).fill(255);
  for (let i = 0; i < 4; i++) {
    colors[i * 4] = 15;
    colors[i * 4 + 1] = 10;
  }
  const binBytes =
    positions.byteLength + indices.byteLength + colors.byteLength;
  const json: Json = {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      { translation: [12, 0, -2], children: [1] },
      { mesh: 0, scale: [1, 1, 1] },
    ],
    meshes: [
      {
        primitives: [
          { attributes: { POSITION: 0, COLOR_0: 2 }, indices: 1, material: 0 },
        ],
      },
    ],
    materials: [
      { pbrMetallicRoughness: { baseColorFactor: [1, 0.5, 0.25, 1] } },
    ],
    buffers: [{ byteLength: binBytes }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: positions.byteLength },
      {
        buffer: 0,
        byteOffset: positions.byteLength,
        byteLength: indices.byteLength,
      },
      {
        buffer: 0,
        byteOffset: positions.byteLength + indices.byteLength,
        byteLength: colors.byteLength,
      },
    ],
    accessors: [
      { type: "VEC3", componentType: 5126, bufferView: 0, count: 8 },
      {
        type: "SCALAR",
        componentType: 5123,
        bufferView: 1,
        count: indices.length,
      },
      {
        type: "VEC4",
        componentType: 5121,
        normalized: true,
        bufferView: 2,
        count: 8,
      },
    ],
  };
  edit?.(json);
  const body = JSON.stringify(json);
  const text = new TextEncoder().encode(
    body.padEnd(Math.ceil(body.length / 4) * 4),
  );
  const offset = 20 + text.length;
  const bin = new Uint8Array(offset + 8 + binBytes);
  const v = new DataView(bin.buffer);
  v.setUint32(0, 0x46546c67, true);
  v.setUint32(4, 2, true);
  v.setUint32(8, bin.length, true);
  v.setUint32(12, text.length, true);
  v.setUint32(16, 0x4e4f534a, true);
  bin.set(text, 20);
  v.setUint32(offset, binBytes, true);
  v.setUint32(offset + 4, 0x004e4942, true);
  bin.set(new Uint8Array(positions.buffer), offset + 8);
  bin.set(new Uint8Array(indices.buffer), offset + 8 + positions.byteLength);
  bin.set(colors, offset + 8 + positions.byteLength + indices.byteLength);
  return bin;
}

describe("raw GLB vehicle build", () => {
  it("produces grounded indexed geometry, color and correct +X nose orientation from a hierarchy", () => {
    const result = compileVehicleGlb(fixture());
    const copy = Uint8Array.from(result);
    const { bounds, count, vertices } = decodeVehicleMesh(copy.buffer);
    expect(count).toBe(36);
    expect(bounds.minY).toBe(0);
    expect(bounds.maxX).toBeCloseTo(1.06);
    expect(bounds.minX).toBeCloseTo(-1.06);
    expect(bounds.maxZ).toBeCloseTo(0.424);
    const v = new DataView(
      vertices.buffer,
      vertices.byteOffset,
      vertices.byteLength,
    );
    for (let offset = 0; offset < vertices.byteLength; offset += vertexStride) {
      const face = v.getFloat32(offset, true);
      expect(
        face > 0
          ? v.getUint8(offset + 20) > 170
          : v.getUint8(offset + 20) < 100,
      ).toBe(true);
      expect(v.getUint8(offset + 23)).toBe(255);
    }
  });
  it("rejects restrictions that would silently alter appearance or read external assets", () => {
    expect(() =>
      compileVehicleGlb(
        fixture((x) => {
          x["images"] = [{ uri: "https://example.invalid/not-read.webp" }];
        }),
      ),
    ).toThrow(/textures/);
    expect(() =>
      compileVehicleGlb(
        fixture((x) => {
          x["buffers"] = [{ byteLength: 1, uri: "../outside.bin" }];
        }),
      ),
    ).toThrow(/external/);
    expect(() =>
      compileVehicleGlb(
        fixture((x) => {
          x["materials"] = [{ alphaMode: "BLEND" }];
        }),
      ),
    ).toThrow(/opaque/);
    expect(() =>
      compileVehicleGlb(
        fixture((x) => {
          x["extensionsRequired"] = ["KHR_draco_mesh_compression"];
        }),
      ),
    ).toThrow(/compression/);
  });
  it("rejects corrupted data, out-of-range indices/axes and cyclic hierarchies", () => {
    expect(() => compileVehicleGlb(fixture().slice(0, -2))).toThrow(/GLB/);
    expect(() =>
      compileVehicleGlb(
        fixture((x) => {
          x["nodes"] = [{ mesh: 0, children: [0] }];
        }),
      ),
    ).toThrow(/repeated/);
    expect(() =>
      compileVehicleGlb(fixture(), { front: "+Z", up: "-Z" }),
    ).toThrow(/different/);
    const b = fixture();
    const d = new DataView(b.buffer);
    d.setUint16(28 + d.getUint32(12, true) + 8 * 3 * 4, 99, true);
    expect(() => compileVehicleGlb(b)).toThrow(/range/);
  });
});
