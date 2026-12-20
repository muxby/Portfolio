import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildVehicleFinish,
  clearCoatWeight,
  finishStride,
  glassFinishWeight,
} from "./vehicle-finish";
import { decodeVehicleMesh, vertexStride } from "./vehicle-mesh";

describe("car-only clear coat", () => {
  it("admits painted panels and glass without brightening tire tread or dark trim", () => {
    expect(clearCoatWeight(0.15, 0.16, 0.15, 0.12, 0.42)).toBe(0);
    expect(clearCoatWeight(0.28, 0.29, 0.24, 0.12, 0.39)).toBe(0);
    expect(clearCoatWeight(0.11, 0.19, 0.22, 0.64, 0.41)).toBe(0);
    expect(clearCoatWeight(0.57, 0.16, 0.13, 0.51, 0.37)).toBeGreaterThan(0.4);
    expect(clearCoatWeight(0.56, 0.64, 0.49, 0.51, 0.39)).toBeGreaterThan(0.4);
    expect(clearCoatWeight(0.31, 0.47, 0.52, 0.74, 0.37)).toBeGreaterThan(0.65);
  });

  it("reacts strongly to cyan glass but not a sage body or dark neutral trim", () => {
    expect(glassFinishWeight(0.31, 0.47, 0.52)).toBeGreaterThan(0.98);
    expect(glassFinishWeight(0.24, 0.33, 0.34)).toBeGreaterThan(0.95);
    expect(glassFinishWeight(0.13, 0.145, 0.145)).toBe(0);
    expect(glassFinishWeight(0.56, 0.64, 0.49)).toBe(0);
    expect(clearCoatWeight(0.57, 0.32, 0.22, 0.39, 0.14)).toBeLessThan(0.4);
  });

  it("weights only real indexed car triangles and preserves all original mesh bytes", () => {
    const ids = ["camper", "suv", "roadster"] as const;
    for (const id of ids) {
      const input = Uint8Array.from(
        readFileSync(
          new URL(
            "../../../../public/experiments/route/vehicles/" + id + ".fdv",
            import.meta.url,
          ),
        ),
      );
      const original = input.slice();
      const { vertices, indices } = decodeVehicleMesh(input.buffer);
      const finish = buildVehicleFinish(vertices, indices);
      expect(finish.byteLength).toBe(
        (vertices.byteLength / vertexStride) * finishStride,
      );
      let painted = 0,
        maxNormalError = 0,
        minCoat = 1,
        maxCoat = 0;
      for (let i = 0; i < finish.length; i += 4) {
        const len = Math.hypot(finish[i]!, finish[i + 1]!, finish[i + 2]!);
        maxNormalError = Math.max(maxNormalError, Math.abs(1 - len));
        const weight = finish[i + 3]!;
        minCoat = Math.min(minCoat, weight);
        maxCoat = Math.max(maxCoat, weight);
        if (weight > 0.2) painted++;
      }
      expect(painted).toBeGreaterThan(500);
      expect(maxNormalError).toBeLessThan(0.002);
      expect(minCoat).toBeGreaterThanOrEqual(0);
      expect(maxCoat).toBeLessThan(0.8);
      expect(Buffer.compare(input, original)).toBe(0);
    }
  });
});
