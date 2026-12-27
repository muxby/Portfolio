import { DataTexture, TextureLoader, type Texture } from "three";
import { retryAsset, retryUrl } from "./assetRetry";

const loader = new TextureLoader();

// Keep the sampler bound even if one map is unavailable. The bridge's
// shader, for example, needs map UVs even when its wood scan fails.
export async function sceneTexture(
  url: string,
  substitute?: string,
): Promise<Texture> {
  try {
    return await retryAsset((attempt) =>
      loader.loadAsync(retryUrl(url, attempt)),
    );
  } catch (error) {
    console.warn("Missing landscape texture", url, error);
    if (substitute) {
      try {
        return await loader.loadAsync(substitute);
      } catch {
        // A second missing file should not hide the entire landscape.
      }
    }
    const rgba = url.endsWith("-n.webp")
      ? [128, 128, 255, 255]
      : /-(AO|Rough)\.webp$/.test(url)
        ? [255, 255, 255, 255]
        : [135, 134, 111, 255];
    const fallback = new DataTexture(new Uint8Array(rgba), 1, 1);
    fallback.needsUpdate = true;
    return fallback;
  }
}
