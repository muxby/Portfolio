/** Transient asset failures must not permanently abort the journey. */
export async function retryAsset<T>(
  load: (attempt: number) => Promise<T>,
  attempts = 3,
): Promise<T> {
  let failure: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await load(attempt);
    } catch (error) {
      failure = error;
      if (attempt + 1 < attempts)
        await new Promise((resolve) =>
          setTimeout(resolve, 350 * (attempt + 1)),
        );
    }
  }
  throw failure;
}
export function retryUrl(url: string, attempt: number) {
  if (!attempt) return url;
  const hash = url.indexOf("#");
  const path = hash < 0 ? url : url.slice(0, hash);
  const fragment = hash < 0 ? "" : url.slice(hash);
  return `${path}${path.includes("?") ? "&" : "?"}retry=${attempt}${fragment}`;
}
