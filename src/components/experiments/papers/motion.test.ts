import { describe, expect, it } from "vitest";
import { exhibits } from "./exhibits";
import {
  PAPER_COUNT,
  paperExhibits,
  paperPose,
  DEFAULT_CURL,
  DEFAULT_SPEED,
  advancePaperProgress,
  MAX_PAPER_PROGRESS_PER_SECOND,
} from "./motion";

describe("paper archive", () => {
  it("preserves the reference's sixteen sheets and exactly one link per existing experiment", () => {
    expect(PAPER_COUNT).toBe(16);
    expect(paperExhibits).toHaveLength(16);
    expect(paperExhibits.filter(Boolean)).toEqual(exhibits);
    expect(new Set(exhibits.map((x) => ("href" in x ? x.href : x.to))).size).toBe(exhibits.length);
  });
  it("has the fixed screenshot settings", () => {
    expect(DEFAULT_CURL).toBe(1.25);
    expect(DEFAULT_SPEED).toBe(1.2);
  });
  it.each([0.55, 0.9, 1.4, 2.2, 3.5])(
    "keeps all sheets finite and within the view at aspect %s",
    (aspect) => {
      for (let i = 0; i < PAPER_COUNT; i++)
        for (let step = 0; step <= 50; step++) {
          const pose = paperPose(i, step / 50, 2, DEFAULT_SPEED, DEFAULT_CURL, aspect);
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
    "finishes with six distinct foreground pages at aspect %s",
    (aspect) => {
      const items = paperExhibits.flatMap((x, i) =>
        x ? [paperPose(i, 1, 5, DEFAULT_SPEED, DEFAULT_CURL, aspect)] : [],
      );
      expect(items).toHaveLength(exhibits.length);
      expect(new Set(items.map((p) => p.x + ":" + p.y)).size).toBe(exhibits.length);
      expect(items.every((p) => p.z === 0.65 && p.opacity === 1)).toBe(true);
    },
  );
});

describe("slow scroll playhead", () => {
  it("traverses every phase after an instantaneous scroll jump", () => {
    let progress = 0;
    const visited = [];
    for (let frame = 0; frame < 450; frame++) {
      const next = advancePaperProgress(progress, 1, 1 / 60);
      expect(next - progress).toBeLessThanOrEqual(MAX_PAPER_PROGRESS_PER_SECOND / 60 + 1e-9);
      expect(next).toBeGreaterThanOrEqual(progress);
      progress = next;
      visited.push(progress);
    }
    for (const [start, end] of [
      [0, 0.3],
      [0.3, 0.4],
      [0.4, 0.67],
      [0.67, 0.77],
      [0.77, 0.86],
      [0.86, 1],
    ] as const) {
      expect(visited.filter((value) => value > start && value < end).length).toBeGreaterThan(10);
    }
    expect(progress).toBe(1);
  });
  it("reverses without jumping even on a fast upward fling", () => {
    let progress = 1;
    for (let frame = 0; frame < 450; frame++) {
      const next = advancePaperProgress(progress, 0, 1 / 60);
      expect(progress - next).toBeLessThanOrEqual(MAX_PAPER_PROGRESS_PER_SECOND / 60 + 1e-9);
      expect(next).toBeLessThanOrEqual(progress);
      progress = next;
    }
    expect(progress).toBe(0);
  });
  it("has comparable timing across display refresh rates", () => {
    const advance = (fps: number) => {
      let progress = 0;
      for (let i = 0; i < fps * 2; i++) progress = advancePaperProgress(progress, 1, 1 / fps);
      return progress;
    };
    expect(advance(30)).toBeCloseTo(advance(120), 2);
    expect(advance(60)).toBeCloseTo(0.6, 2);
  });
  it("keeps the ring intact for a full revolution", () => {
    const start = paperPose(0, 0.4, 0, 1, 0.45, 2);
    const half = paperPose(0, 0.535, 0, 1, 0.45, 2);
    const end = paperPose(0, 0.67, 0, 1, 0.45, 2);
    expect(start.x).toBeCloseTo(end.x, 5);
    expect(start.x).toBeCloseTo(-half.x, 5);
    expect(start.z).toBeCloseTo(end.z, 5);
  });
});
