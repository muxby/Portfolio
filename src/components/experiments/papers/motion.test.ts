import { describe, expect, it } from "vitest";
import { exhibits } from "./exhibits";
import { PAPER_COUNT, paperExhibits, paperPose, DEFAULT_CURL, DEFAULT_SPEED } from "./motion";

describe("paper archive", () => {
  it("preserves the reference's sixteen sheets and exactly one link per existing experiment", () => {
    expect(PAPER_COUNT).toBe(16);
    expect(paperExhibits).toHaveLength(16);
    expect(paperExhibits.filter(Boolean)).toEqual(exhibits);
    expect(new Set(exhibits.map((x) => ("href" in x ? x.href : x.to))).size).toBe(exhibits.length);
  });
  it("has the reference slider defaults", () => {
    expect(DEFAULT_CURL).toBe(0.45);
    expect(DEFAULT_SPEED).toBe(1);
  });
  it.each([0.55, 0.9, 1.4, 2.2, 3.5])(
    "keeps all sheets finite and within the view at aspect %s",
    (aspect) => {
      for (let i = 0; i < PAPER_COUNT; i++)
        for (let step = 0; step <= 50; step++) {
          const pose = paperPose(i, step / 50, 2, 1, 0.45, aspect);
          expect(Object.values(pose).every(Number.isFinite)).toBe(true);
          expect(pose.opacity).toBeGreaterThan(0);
          expect(pose.scale).toBeGreaterThan(0);
        }
    },
  );
  it("progresses through cascade and rotation and reverses deterministically", () => {
    const poses = [0, 0.3, 0.6, 0.9].map((p) => paperPose(3, p, 5, 1, 0.45, 2));
    expect(new Set(poses.map((p) => JSON.stringify(p))).size).toBe(4);
    expect(paperPose(3, 0.3, 5, 1, 0.45, 2)).toEqual(poses[1]);
  });
  it.each([0.55, 1.4, 2.2, 3.5])(
    "finishes with five distinct foreground pages at aspect %s",
    (aspect) => {
      const items = paperExhibits.flatMap((x, i) =>
        x ? [paperPose(i, 1, 5, 1, 0.45, aspect)] : [],
      );
      expect(items).toHaveLength(5);
      expect(new Set(items.map((p) => p.x + ":" + p.y)).size).toBe(5);
      expect(items.every((p) => p.z === 0.65 && p.opacity === 1)).toBe(true);
    },
  );
});
