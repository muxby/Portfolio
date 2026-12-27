import { describe, expect, it, vi } from "vitest";
import { retryAsset, retryUrl } from "./assetRetry";
describe("asset recovery", () => {
  it("retries transient failures without changing the first URL", async () => {
    vi.useFakeTimers();
    try {
      const load = vi.fn(async (attempt: number) => {
        if (!attempt) throw new Error("temporary");
        return retryUrl("/meadow/woods/understory.glb", attempt);
      });
      const pending = retryAsset(load);
      await vi.runAllTimersAsync();
      expect(await pending).toBe("/meadow/woods/understory.glb?retry=1");
      expect(load).toHaveBeenCalledTimes(2);
      expect(retryUrl("/asset.webp", 0)).toBe("/asset.webp");
    } finally {
      vi.useRealTimers();
    }
  });
  it("preserves the asset query and fragment on retry", () => {
    expect(retryUrl("/poster.webp?size=2#intro", 2)).toBe(
      "/poster.webp?size=2&retry=2#intro",
    );
  });
  it("stops after the retry budget", async () => {
    vi.useFakeTimers();
    try {
      const load = vi.fn(async () => {
        throw new Error("missing");
      });
      const pending = retryAsset(load);
      const assertion = expect(pending).rejects.toThrow("missing");
      await vi.runAllTimersAsync();
      await assertion;
      expect(load).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });
});
