import { createSound } from "../../../portal-source/site/src/sound.js";
import { ramp, railJourney } from "./journey";

// Each bed has a matching backward recording. Switch at the mirrored
// playhead, not the start of the file, even on rapid direction changes.
export function playbackPosition(
  position: number,
  elapsed: number,
  direction: number,
  duration: number,
) {
  const time = position + elapsed * direction;
  return ((time % duration) + duration) % duration;
}
export function mixAt(p: number) {
  const river = ramp(p, 20, 33) * (1 - ramp(p, 36, 43));
  const room = ramp(p, 44, 50) * (1 - ramp(p, 62, 65));
  const forest = ramp(p, 62, 70);
  const tree = ramp(p, 84, 94);
  const threshold = ramp(p, 94, 98);
  const outdoors = (1 - room) * (1 - threshold);
  return {
    outdoors,
    river,
    room,
    forest,
    tree,
    threshold,
    wind: (0.8 - 0.39 * river - 0.68 * room - 0.31 * forest - 0.18 * tree) * (1 - threshold),
    cutoff: 8100 - 3200 * river - 6300 * room - 3100 * forest - 2800 * tree,
    wet: 0.075 + 0.12 * river + 0.27 * room + 0.22 * forest + 0.32 * tree,
  };
}

function reverseAudio(ctx: AudioContext, buffer: AudioBuffer) {
  const reverse = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    const samples = reverse.getChannelData(i);
    samples.set(buffer.getChannelData(i));
    samples.reverse();
  }
  return reverse;
}

// Position markers are independent of frame rate. The same board, leaf
// litter or hinge tooth produces the same sound in either direction.
const surfaces = [
  [30, 37.8, 1.6, "plank"],
  [49, 65, 0.84, "floor"],
  [66, railJourney.board, 1.9, "leaves"],
  [railJourney.board, railJourney.stop, 3.4, "rail"],
  [railJourney.stop, 93, 1.9, "leaves"],
  [94.25, 97.1, 3.1, "hinge"],
] as const;
type Material = (typeof surfaces)[number][3] | "latch";
export function contactAt(a: number, b: number): { material: Material; mark: number } | undefined {
  const lo = Math.min(a, b),
    hi = Math.max(a, b);
  if (lo < 94.25 && hi >= 94.25) return { material: "latch", mark: 0 };
  for (const [start, end, density, material] of surfaces) {
    if (lo < start || hi > end) continue;
    const mark = Math.floor((hi - start) * density);
    if (mark !== Math.floor((lo - start) * density)) return { material, mark };
  }
  return undefined;
}

// Short, unpitched friction and impact sounds. Cache both waveforms
// so a backward gesture also reverses the attack and the resonances.
function foley(ctx: AudioContext, dry: AudioNode) {
  function make(material: Material) {
    const length = material === "hinge" ? 0.45 : 0.32;
    const clip = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = clip.getChannelData(0);
    let low = 0,
      mid = 0,
      cycle = 0;
    const tau = Math.PI * 2;
    for (let j = 0; j < data.length; j++) {
      const t = j / ctx.sampleRate;
      const noise = Math.random() * 2 - 1;
      low += 0.028 * (noise - low);
      mid += 0.32 * (noise - mid);
      const decay = Math.min(1, t * 400) * Math.exp(-23 * t);
      let v = 0;
      if (material === "hinge") {
        cycle += (tau * (126 + 19 * Math.sin(t * 11) + 8 * low)) / ctx.sampleRate;
        const friction =
          (0.36 + 0.64 * Math.pow(Math.sin(cycle * 0.12), 4)) *
          Math.sin((Math.PI * t) / length) ** 2;
        v =
          friction *
          (0.022 * Math.sin(cycle) + 0.009 * Math.sin(3 * cycle) + 0.06 * low + 0.009 * mid);
      } else if (material === "latch") {
        const click = t > 0.041 ? Math.exp(-104 * (t - 0.041)) : 0;
        v =
          0.07 * decay * (Math.sin(tau * t * 936) + 0.43 * Math.sin(tau * t * 2213)) +
          0.18 * mid * (click + decay);
      } else if (material === "rail") {
        // Paired axle strikes followed by the lower vibration of the deck.
        const rear = Math.max(0, t - 0.078);
        const clack = decay + 0.67 * Math.min(1, rear * 490) * Math.exp(-35 * rear);
        v =
          clack * (0.095 * mid + 0.03 * Math.sin(tau * 183 * t) + 0.013 * Math.sin(tau * 786 * t)) +
          0.17 * low * Math.sin((Math.PI * t) / length) ** 2;
      } else if (material === "leaves") {
        const rustle = 1 + Math.sin(104 * t) * Math.cos(221 * t);
        v =
          0.14 * low * decay +
          0.013 * (noise - mid) * rustle * Math.sin(11 * t) ** 2 * Math.exp(-12 * t);
      } else {
        const plank = material === "plank";
        const thud = t * tau * ((plank ? 91 : 127) + 32 * Math.exp(-24 * t));
        v =
          decay *
          (plank ? 0.061 : 0.035) *
          (0.7 * Math.sin(thud) + 0.33 * Math.sin(thud * 2.38) + low * 2 + mid * 0.71);
      }
      data[j] = v;
    }
    return [clip, reverseAudio(ctx, clip)] as const;
  }
  const cache = new Map<Material, ReturnType<typeof make>>();
  let last = -1;
  return ({ material, mark }: NonNullable<ReturnType<typeof contactAt>>, direction: number) => {
    if (ctx.currentTime - last < 0.105 && material !== "latch") return;
    last = ctx.currentTime;
    if (!cache.has(material)) cache.set(material, make(material));
    const node = ctx.createBufferSource();
    node.buffer = cache.get(material)![direction > 0 ? 0 : 1];
    node.playbackRate.value = 1 + 0.125 * Math.sin(mark * 7.82);
    node.connect(dry);
    node.start();
  };
}

class Bed {
  private reverse: AudioBuffer;
  private voice?: { node: AudioBufferSourceNode; gain: GainNode };
  private start = 0;
  private offset = 0;
  private direction = 0;
  constructor(
    private ctx: AudioContext,
    private buffer: AudioBuffer,
    private target: AudioNode,
    backwards: AudioBuffer,
    private rate = 1,
  ) {
    this.reverse = backwards;
  }
  play(direction: number) {
    if (direction === this.direction) return;
    const t = this.ctx.currentTime;
    const duration = this.buffer.duration;
    this.offset = playbackPosition(
      this.offset,
      (t - this.start) * this.rate,
      this.direction,
      duration,
    );
    if (this.voice) {
      this.voice.gain.gain.setTargetAtTime(0, t, 0.018);
      this.voice.node.stop(t + 0.11);
    }
    const node = this.ctx.createBufferSource(),
      gain = this.ctx.createGain();
    node.buffer = direction > 0 ? this.buffer : this.reverse;
    node.loop = true;
    node.playbackRate.value = this.rate;
    gain.gain.value = 0;
    node.connect(gain).connect(this.target);
    gain.gain.setTargetAtTime(1, t, 0.023);
    node.start(t, direction > 0 ? this.offset : (duration - this.offset) % duration);
    this.start = t;
    this.direction = direction;
    this.voice = { node, gain };
  }
}

function createMix(ctx: AudioContext, signal: AbortSignal) {
  const master = ctx.createGain(),
    dry = ctx.createGain(),
    wet = ctx.createGain(),
    tail = ctx.createGain();
  const breeze = ctx.createGain(),
    river = ctx.createGain(),
    hush = ctx.createGain(),
    next = ctx.createGain();
  const filter = ctx.createBiquadFilter(),
    space = ctx.createConvolver(),
    pan = ctx.createStereoPanner();
  const limiter = ctx.createDynamicsCompressor();
  master.gain.value = next.gain.value = 0;
  master.connect(limiter).connect(ctx.destination);
  breeze.connect(filter).connect(dry);
  river.connect(pan).connect(dry);
  const shade = ctx.createBiquadFilter();
  shade.frequency.value = 790;
  hush.connect(shade).connect(dry);
  dry.connect(master);
  next.connect(master);
  dry.connect(wet).connect(space).connect(tail).connect(master);
  // A short pre-delay separates the dry attack from diffuse reflections.
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 3.6), ctx.sampleRate);
  for (let i = 0; i < 2; i++) {
    const data = impulse.getChannelData(i);
    for (let j = Math.round(0.023 * ctx.sampleRate); j < data.length; j++)
      data[j] = (Math.random() * 2 - 1) * Math.exp((-7 * j) / data.length);
  }
  space.buffer = impulse;
  const beds: Bed[] = [];
  const study = createSound({ context: ctx, output: next, signal });
  let direction = 1,
    beyond = false;
  async function load(name: string, output: GainNode) {
    const response = await fetch("/meadow/" + name + ".mp3", { signal });
    if (!response.ok) throw Error(name);
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    if (signal.aborted) return;
    const backwards = reverseAudio(ctx, buffer);
    beds.push(new Bed(ctx, buffer, output, backwards));
    if (name === "breeze") beds.push(new Bed(ctx, buffer, hush, backwards, 0.53));
    for (const b of beds) b.play(direction);
  }
  const ready = Promise.all([load("breeze", breeze), load("brook", river)]);
  function change(param: AudioParam, value: number, dt = 0.058) {
    param.setTargetAtTime(value, ctx.currentTime, dt);
  }
  const steps = ctx.createGain();
  steps.gain.value = 0.52;
  steps.connect(dry);
  const playContact = foley(ctx, steps);

  // Distant calls drift across the canopy independently of scrolling.
  const birds = ctx.createGain();
  birds.gain.value = 0;
  birds.connect(dry);
  function call() {
    if (signal.aborted) return;
    if (ctx.state === "running" && birds.gain.value > 0.1) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = Math.random() * 1.3 - 0.65;
      stereo.connect(birds);
      const pitch = 1860 + Math.random() * 760;
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const voice = ctx.createOscillator();
        const level = ctx.createGain();
        const t = ctx.currentTime + 0.04 + i * 0.24 + Math.random() * 0.055;
        const f = pitch * (0.9 + Math.random() * 0.2);
        voice.frequency.setValueAtTime(f, t);
        voice.frequency.exponentialRampToValueAtTime(f * 1.27, t + 0.047);
        voice.frequency.exponentialRampToValueAtTime(f * 0.84, t + 0.16);
        level.gain.setValueAtTime(0, t);
        level.gain.linearRampToValueAtTime(0.004 + Math.random() * 0.003, t + 0.032);
        level.gain.exponentialRampToValueAtTime(0.00001, t + 0.17);
        voice.connect(level).connect(stereo);
        voice.start(t);
        voice.stop(t + 0.18);
      }
    }
    timer = window.setTimeout(call, 9000 + Math.random() * 16000);
  }
  let timer = window.setTimeout(call, 3700);
  signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
  function apply(p: number, prior: number, on: boolean) {
    const m = mixAt(p);
    if (Math.abs(p - prior) > 0.0001) direction = p < prior ? -1 : 1;
    for (const bed of beds) bed.play(direction);
    change(master.gain, on ? 0.66 : 0, on ? 0.35 : 0.03);
    change(birds.gain, m.outdoors * (1 - m.tree), 0.4);
    change(breeze.gain, m.wind * 0.72, 0.36);
    change(hush.gain, (m.room * 0.16 + m.forest * 0.31) * (1 - m.threshold));
    change(filter.frequency, m.cutoff);
    change(river.gain, 0.085 * m.outdoors + m.river * 0.64, 0.42);
    change(pan.pan, 0.2 * Math.sin((p - 28) * 0.25));
    change(wet.gain, m.wet * 0.6, 0.32);
    change(next.gain, m.threshold * 0.68);
    const active = on && p > 94;
    if (active !== beyond) {
      study.enter(active);
      beyond = active;
    }
    if (!on || p === prior || Math.abs(p - prior) > 6) return;
    const hit = contactAt(prior, p);
    if (hit) playContact(hit, direction);
  }
  return { study, ready, apply };
}

export class Soundscape {
  private ctx?: AudioContext;
  private mix?: ReturnType<typeof createMix>;
  private button: HTMLButtonElement;
  private events = new AbortController();
  private phase = 0;
  on = true;
  constructor(page: HTMLElement) {
    this.button = page.querySelector<HTMLButtonElement>(".sound")!;
    const { signal } = this.events;
    try {
      this.on = localStorage.getItem("journey-sound") !== "off";
    } catch {
      // Keep the default when storage is unavailable.
    }
    this.sync();
    if (this.on) this.start();
    const unlock = (event: Event) => {
      if (!this.on || this.ctx?.state === "running") return;
      if (
        event.composedPath().includes(this.button) ||
        event.composedPath().some((node) => node instanceof Element && node.id === "sound-btn")
      )
        return;
      this.start();
    };
    for (const type of ["pointerdown", "pointerup", "keydown", "click"]) {
      document.addEventListener(type, unlock, { signal });
    }
    this.button.addEventListener("click", () => this.toggle(), { signal });
    document.addEventListener(
      "visibilitychange",
      () => {
        if (!this.on || !this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else this.start();
        this.mix?.apply(this.phase, this.phase, !document.hidden);
      },
      { signal },
    );
  }
  private sync(failed = false) {
    this.button.setAttribute("aria-pressed", String(this.on));
    this.button.querySelector("[data-sound-label]")!.textContent = failed
      ? "Retry sound"
      : this.on
        ? "Sound on"
        : "Sound off";
  }
  toggle() {
    this.on = !this.on;
    try {
      localStorage.setItem("journey-sound", this.on ? "on" : "off");
    } catch {
      // The toggle still works for this page.
    }
    this.sync();
    if (this.on) {
      this.start();
      return;
    }
    this.mix?.apply(this.phase, this.phase, false);
    setTimeout(() => {
      if (!this.on && this.ctx?.state === "running") void this.ctx.suspend();
    }, 300);
  }
  private start() {
    try {
      const ctx = (this.ctx ??= new AudioContext());
      const failed = () => {
        if (this.ctx === ctx && !this.events.signal.aborted) this.fail();
      };
      const play = () => {
        if (this.ctx !== ctx || !this.on || this.events.signal.aborted) return;
        if (!this.mix) {
          this.mix = createMix(ctx, this.events.signal);
          this.mix.ready.catch(failed);
        }
        this.mix.apply(this.phase, this.phase, !document.hidden);
      };
      if (ctx.state === "running") play();
      else
        void ctx
          .resume()
          .then(play)
          .catch((error) => {
            // Some browsers require a gesture before playback.
            if (error?.name !== "NotAllowedError") failed();
          });
    } catch {
      this.fail();
    }
  }
  private fail() {
    this.on = false;
    void this.ctx?.close();
    delete this.ctx;
    delete this.mix;
    this.sync(true);
  }
  move(phase: number) {
    const old = this.phase;
    this.phase = phase;
    if (this.on && !document.hidden) this.mix?.apply(phase, old, true);
  }
  sfx(name: string, arg?: number) {
    if (this.on) this.mix?.study.sfx(name, arg);
  }
  update(state: Record<string, number | boolean>) {
    if (this.on) this.mix?.study.update(state);
  }
  dispose() {
    this.events.abort();
    this.on = false;
    void this.ctx?.close();
  }
}
