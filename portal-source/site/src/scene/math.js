function randomStream(seed) {
  return function () {
    seed |= 0
    seed = (seed + 1831565813) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function perlinNoise(seed = 1) {
  const random = randomStream(seed * 9973 + 17)
  const order = new Uint8Array(256)
  for (let e = 0; e < 256; e++) order[e] = e
  for (let e = 255; e > 0; e--) {
    const r = Math.floor(random() * (e + 1))
    const i = order[e]
    order[e] = order[r]
    order[r] = i
  }
  const perm = new Uint8Array(512)
  for (let e = 0; e < 512; e++) perm[e] = order[e & 255]
  const fade = (e) => e * e * e * (e * (e * 6 - 15) + 10)
  const mix = (e, t, n) => t + e * (n - t)
  const gradient = (e, t, n, r) => {
    const i = e & 15
    const a = i < 8 ? t : n
    const o = i < 4 ? n : i === 12 || i === 14 ? t : r
    return (i & 1 ? -a : a) + (i & 2 ? -o : o)
  }
  return function (e, t, n) {
    let s = Math.floor(e)
    let c = Math.floor(t)
    let l = Math.floor(n)
    e -= s
    t -= c
    n -= l
    s &= 255
    c &= 255
    l &= 255
    const u = fade(e)
    const d = fade(t)
    const f = fade(n)
    const p = perm[s] + c
    const m = perm[p] + l
    const h = perm[p + 1] + l
    const g = perm[s + 1] + c
    const _ = perm[g] + l
    const v = perm[g + 1] + l
    return mix(
      f,
      mix(
        d,
        mix(u, gradient(perm[m], e, t, n), gradient(perm[_], e - 1, t, n)),
        mix(u, gradient(perm[h], e, t - 1, n), gradient(perm[v], e - 1, t - 1, n)),
      ),
      mix(
        d,
        mix(u, gradient(perm[m + 1], e, t, n - 1), gradient(perm[_ + 1], e - 1, t, n - 1)),
        mix(u, gradient(perm[h + 1], e, t - 1, n - 1), gradient(perm[v + 1], e - 1, t - 1, n - 1)),
      ),
    )
  }
}
function fractalNoise(sample, xCoord, yCoord, zCoord, octaves = 4) {
  let amplitude = 0.5
  let sum = 0
  let frequency = 1
  for (let c = 0; c < octaves; c++) {
    sum += amplitude * sample(xCoord * frequency, yCoord * frequency, zCoord * frequency)
    frequency *= 2.03
    amplitude *= 0.5
  }
  return sum
}
const clamp = (e, t, n) => Math.min(n, Math.max(t, e))
const lerp = (e, t, n) => e + (t - e) * n
const smoothstep = (e, t, n) => {
  const r = clamp((n - e) / (t - e), 0, 1)
  return r * r * (3 - 2 * r)
}
const damp = (e, t, n, r) => lerp(e, t, 1 - Math.exp(-n * r))
export { smoothstep, clamp, damp, lerp, randomStream, perlinNoise, fractalNoise }
