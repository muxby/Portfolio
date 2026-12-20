/**
 * FDV1: indexed triangle geometry, already transformed into atlas coordinates
 * (+X forward, +Y up, +Z side). LE header and vertices; record fields are
 * XYZ float32, two reserved float32 texture slots, RGBA8, then uint16 indices.
 * The currently supported profile uses baked opaque vertex color (flags = 0).
 */
export const vertexStride = 24;
const headerSize = 16;
const maxVertices = 50_000;
const maxIndices = 120_000;
export const maxVehicleBytes =
  headerSize + vertexStride * maxVertices + 2 * maxIndices;

export const vehicleParkingEnvelope = {
  minX: -1.075,
  maxX: 1.075,
  minZ: -0.53,
  maxZ: 0.53,
} as const;

export type VehicleBounds = {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
};

export function decodeVehicleMesh(data: ArrayBuffer) {
  const invalid = () => new Error("Invalid Field Drive vehicle geometry");
  if (data.byteLength < headerSize || data.byteLength > maxVehicleBytes)
    throw invalid();
  const view = new DataView(data);
  if (view.getUint32(0, false) !== 0x46445631 || view.getUint32(12, true) !== 0)
    throw invalid();
  const vertexCount = view.getUint32(4, true);
  const count = view.getUint32(8, true);
  if (
    vertexCount < 3 ||
    vertexCount > maxVertices ||
    count < 3 ||
    count > maxIndices ||
    count % 3 !== 0
  )
    throw invalid();
  const end = headerSize + vertexCount * vertexStride;
  if (end + 2 * count !== data.byteLength) throw invalid();

  const bounds: VehicleBounds = {
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
    minZ: Infinity,
    maxZ: -Infinity,
  };
  for (let offset = headerSize; offset < end; offset += vertexStride) {
    const x = view.getFloat32(offset, true),
      y = view.getFloat32(offset + 4, true),
      z = view.getFloat32(offset + 8, true);
    if (
      !(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) ||
      view.getUint8(offset + 23) !== 255
    )
      throw invalid();
    bounds.minX = Math.min(bounds.minX, x);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.minY = Math.min(bounds.minY, y);
    bounds.maxY = Math.max(bounds.maxY, y);
    bounds.minZ = Math.min(bounds.minZ, z);
    bounds.maxZ = Math.max(bounds.maxZ, z);
  }
  const { minX, maxX, minY, maxY, minZ, maxZ } = bounds;
  const limits = vehicleParkingEnvelope;
  const epsilon = 0.00001;
  if (
    minX < limits.minX - epsilon ||
    maxX > limits.maxX + epsilon ||
    minZ < limits.minZ - epsilon ||
    maxZ > limits.maxZ + epsilon ||
    minY < -0.03 ||
    minY > 0.03 ||
    maxY > 1.55 ||
    maxY < 0.2 ||
    maxX - minX < 1.5 ||
    maxZ - minZ < 0.5 ||
    Math.abs(minX + maxX) > 0.12 ||
    Math.abs(minZ + maxZ) > 0.12
  )
    throw invalid();
  for (let offset = end; offset < data.byteLength; offset += 2)
    if (view.getUint16(offset, true) >= vertexCount) throw invalid();

  return {
    vertices: new Uint8Array(data, headerSize, end - headerSize),
    indices: new Uint8Array(data, end, 2 * count),
    count,
    bounds,
  };
}

export async function fetchVehicleMesh(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (
    !response.ok ||
    Number(response.headers.get("content-length")) > maxVehicleBytes
  )
    throw new Error("Field Drive vehicle unavailable");
  return decodeVehicleMesh(await response.arrayBuffer());
}
