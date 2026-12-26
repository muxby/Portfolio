import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { once } from "node:events";

const root = fileURLToPath(new URL("../", import.meta.url));
const inside = (path, prefix) => {
  const full = resolve(root, path);
  if (!full.startsWith(resolve(root, prefix) + sep)) throw new Error("Invalid media path");
  return full;
};
const hashFile = async (path) => {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
};
const packs = new Map();
const manifest = JSON.parse(await readFile(resolve(root, "private-portal-assets/manifest.json"), "utf8"));

for (const item of manifest) {
  const destination = inside(item.target, "public/portal");
  try {
    if ((await stat(destination)).size === item.size && await hashFile(destination) === item.sha256) continue;
  } catch { /* Restore missing or invalid generated asset. */ }
  await mkdir(dirname(destination), { recursive: true });
  const temp = destination + ".assembling";
  const output = createWriteStream(temp, { flags: "w" });
  try {
    const hash = createHash("sha256");
    let size = 0;
    const sources = item.pack
      ? [await (async () => {
          if (!packs.has(item.pack)) packs.set(item.pack, await readFile(inside(item.pack, "private-portal-assets")));
          return packs.get(item.pack).subarray(item.offset, item.offset + item.size);
        })()]
      : item.chunks.map((part) => createReadStream(inside(part, "private-portal-assets")));
    for (const source of sources) {
      for await (const chunk of Buffer.isBuffer(source) ? [source] : source) {
        hash.update(chunk);
        size += chunk.length;
        if (!output.write(chunk)) await once(output, "drain");
      }
    }
    output.end();
    await once(output, "finish");
    if (size !== item.size || hash.digest("hex") !== item.sha256) throw new Error("Media checksum mismatch");
    await rename(temp, destination);
  } catch (error) {
    output.destroy();
    await rm(temp, { force: true });
    throw error;
  }
}
console.log("Portal media verified.");
