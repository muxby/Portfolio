import { afterEach, describe, expect, it, vi } from "vitest";
import { Texture, TextureLoader } from "three";
import { sceneTexture } from "./sceneTexture";

describe("landscape textures", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("retries the original before substituting a local texture", async () => {
    vi.useFakeTimers();
    const backup = new Texture(new Image());
    const load = vi
      .spyOn(TextureLoader.prototype, "loadAsync")
      .mockRejectedValueOnce(new Error("network"))
      .mockRejectedValueOnce(new Error("network"))
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValue(backup);
    const result = sceneTexture("/oak.webp", "/wood.webp");
    await vi.runAllTimersAsync();
    expect(await result).toBe(backup);
    expect(load.mock.calls.map(([url]) => url)).toEqual([
      "/oak.webp",
      "/oak.webp?retry=1",
      "/oak.webp?retry=2",
      "/wood.webp",
    ]);
  });

  it("keeps the other samplers when a normal map fails permanently", async () => {
    vi.useFakeTimers();
    const oak = new Texture(new Image());
    vi.spyOn(TextureLoader.prototype, "loadAsync").mockImplementation(
      async (url) => {
        if (url === "/oak.webp") return oak;
        throw new Error("missing");
      },
    );
    const result = Promise.all([
      sceneTexture("/oak.webp"),
      sceneTexture("/oak-n.webp"),
    ]);
    await vi.runAllTimersAsync();
    const [color, normal] = await result;
    expect(color).toBe(oak);
    expect(normal.image).toMatchObject({
      width: 1,
      height: 1,
      data: new Uint8Array([128, 128, 255, 255]),
    });
  });
});
