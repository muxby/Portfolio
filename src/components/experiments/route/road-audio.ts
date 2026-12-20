/** Field Drive: gesture-started, picture-synchronized stereo mix. The world owns time and position. */
import { buildCombustion, engineVoices } from "./engine-voice";
export type RoadAudioFrame = {
  pan: number;
  speed: number;
  proximity: number;
  stop: number;
  vehicle: number;
};
export type RoadCue = "paper" | "key" | "latch";
export type Levels = { master: number; music: number; effects: number };
export const defaultLevels: Levels = {
  master: 0.78,
  music: 0.59,
  effects: 0.8,
};
export const parkedFrame: RoadAudioFrame = {
  pan: 0,
  speed: 0,
  proximity: 0.5,
  stop: 0,
  vehicle: 0,
};
const base = "/experiments/route/audio/";
// Trim the score bed before the Music slider, including for saved mixes.
const scoreTrim = 10 ** (-5 / 20);
const clamp = (n: number, lo: number, hi: number) =>
  Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo;
export function targets(f: RoadAudioFrame) {
  const v = clamp(f.speed, 0, 1),
    near = clamp(f.proximity, 0, 1),
    p = clamp(f.pan, -1, 1);
  const state = Math.round(clamp(f.stop, 0, 7)),
    vehicle = Math.round(clamp(f.vehicle, 0, 2)),
    voice = engineVoices[vehicle]!;
  // Preserve low-speed headroom. Most of the audible rev rise sits above
  // the initial crawl, while the cranking pitch stays distinct per vehicle.
  const rev = v * (0.72 + 0.28 * v);
  // A stopped or teleported vehicle never produces a pass-by; panning the map alone is silent.
  return {
    pan: p * 0.93,
    vehicle,
    speed: v,
    state,
    engine: v ** 0.76 * (0.27 + 0.62 * near),
    rate: voice.baseRate + rev * voice.rateRange,
    textureRate: voice.baseSampleRate + rev * voice.sampleRateRange,
    road: v ** 1.33 * (0.043 + 0.16 * near),
    cutoff:
      voice.cutoff * (0.48 + 0.52 * v) +
      voice.airRange * (0.25 * near + 0.75 * rev),
    coast: state === 7 ? 0.175 * (0.6 + 0.4 * near) : 0,
    wind: [0.035, 0.036, 0.075, 0.064, 0.1, 0.087, 0.085, 0.043][state]!,
    reflections: [0.24, 0.2, 0.083, 0.15, 0.072, 0.12, 0.19, 0.12][state]!,
    air: 0.94 - 0.21 * v,
  };
}
type Ctx = AudioContext | OfflineAudioContext;
export interface RoadMixer {
  frame: (f: RoadAudioFrame) => void;
  cue: (e: RoadCue) => void;
  levels: (l: Levels) => void;
  dispose: () => void;
}
function rng(seed: number) {
  let k = seed >>> 0;
  return () => {
    k = (Math.imul(k, 1664525) + 1013904223) >>> 0;
    return k / 2147483648 - 1;
  };
}
function noise(
  c: Ctx,
  duration: number,
  channels: number,
  seed: number,
  pink = false,
) {
  const b = c.createBuffer(
    channels,
    Math.ceil(c.sampleRate * duration),
    c.sampleRate,
  );
  for (let ch = 0; ch < channels; ch++) {
    const random = rng(seed + ch * 7919),
      a = b.getChannelData(ch);
    let z = 0;
    for (let i = 0; i < a.length; i++) {
      const n = random();
      z = 0.965 * z + 0.22 * n;
      a[i] = pink ? z : n;
    }
    // Periodic seam crossfade before repeating the bed.
    const w = Math.min(512, Math.floor(a.length * 0.04));
    for (let i = 0; i < w; i++) {
      const t = i / w;
      a[i] = (1 - t) * a[a.length - w + i]! + t * a[i]!;
    }
  }
  return b;
}
function impulse(c: Ctx) {
  const s = c.sampleRate,
    b = c.createBuffer(2, Math.floor(s * 0.86), s);
  for (let ch = 0; ch < 2; ch++) {
    const a = b.getChannelData(ch),
      rand = rng(ch + 723);
    let shade = 0;
    // Short, sparse early bounces followed by a dark, diffuse tail. No direct impulse.
    for (const [ms, amp] of [
      [24, 0.19],
      [47, 0.15],
      [74, 0.089],
      [119, 0.065],
    ])
      a[Math.floor(((ms! + ch * (ms! % 9)) * s) / 1000)] = amp!;
    for (let i = Math.floor(s * 0.044); i < a.length; i++) {
      shade = 0.68 * shade + 0.32 * rand();
      const t = i / s - 0.044;
      a[i] = a[i]! + shade * 0.08 * Math.exp(-t * 9.2);
    }
  }
  return b;
}
export function createRoadMixer(
  c: Ctx,
  initial: Levels = defaultLevels,
  getBuffer = (name: string, signal: AbortSignal) =>
    fetch(base + name + ".mp3", { signal })
      .then((r) => {
        if (!r.ok) throw Error("Road audio unavailable");
        return r.arrayBuffer();
      })
      .then((b) => c.decodeAudioData(b)),
): RoadMixer {
  const abort = new AbortController(),
    nodeList: AudioNode[] = [],
    loops: AudioScheduledSourceNode[] = [];
  const own = <T extends AudioNode>(n: T): T => (nodeList.push(n), n);
  const gain = (v: number) => {
    const n = own(c.createGain());
    n.gain.value = v;
    return n;
  };
  const filter = (type: BiquadFilterType, hz: number, q = 0.707) => {
    const n = own(c.createBiquadFilter());
    n.type = type;
    n.frequency.value = hz;
    n.Q.value = q;
    return n;
  };
  const pan = (v: number) => {
    const n = own(c.createStereoPanner());
    n.pan.value = v;
    return n;
  };
  const last = new WeakMap<AudioParam, number>();
  const set = (p: AudioParam, value: number, time = 0.042) => {
    if (Math.abs((last.get(p) ?? -99999) - value) < 0.0015) return;
    last.set(p, value);
    p.setTargetAtTime(value, c.currentTime, time);
  };
  const master = gain(0),
    music = gain(initial.music),
    fx = gain(initial.effects),
    musicBed = gain(0.45 * scoreTrim),
    actual = gain(0),
    tire = gain(0),
    breeze = gain(0),
    sea = gain(0),
    wet = gain(0.11);
  const limiter = own(c.createDynamicsCompressor());
  limiter.threshold.value = -9;
  limiter.knee.value = 10;
  limiter.ratio.value = 3.2;
  limiter.attack.value = 0.008;
  limiter.release.value = 0.17;
  fx.connect(master);
  music.connect(master);
  master.connect(limiter);
  limiter.connect(c.destination);
  musicBed.connect(music);
  const carPan = pan(0),
    motorTone = filter("lowpass", 1800),
    roadTone = filter("bandpass", 1680, 0.58),
    winds = filter("bandpass", 690, 0.48);
  actual.connect(motorTone);
  motorTone.connect(carPan);
  tire.connect(roadTone);
  roadTone.connect(carPan);
  carPan.connect(fx);
  const convolver = own(c.createConvolver());
  convolver.normalize = true;
  convolver.buffer = impulse(c);
  // Directional dry path is dominant; reflected energy takes a wider, darker route.
  carPan.connect(wet);
  wet.connect(convolver);
  convolver.connect(fx);
  breeze.connect(winds);
  winds.connect(fx);
  sea.connect(fx);
  const start = (buffer: AudioBuffer, dest: AudioNode) => {
    const s = own(c.createBufferSource());
    s.buffer = buffer;
    s.loop = true;
    s.connect(dest);
    s.start();
    loops.push(s);
    return s;
  };
  const tireNoise = noise(c, 2.4, 1, 8503),
    windNoise = noise(c, 4.5, 2, 6722, true);
  start(tireNoise, tire);
  const windSource = start(windNoise, breeze);
  windSource.playbackRate.value = 0.77;
  const bank = new Map<string, Promise<AudioBuffer | null>>();
  const combustion = new Map<number, AudioBuffer>();
  let dead = false,
    loading = 0,
    activeVehicle = -1,
    carSource: AudioBufferSourceNode | null = null,
    carGain: GainNode | null = null,
    coreSource: AudioBufferSourceNode | null = null,
    coreGain: GainNode | null = null,
    lastMotionTime = -1,
    lastSpeed = 0,
    loadPressure = 0;
  let shoreStarted = false,
    latest = targets(parkedFrame),
    nonce = 1079;
  const load = (n: string) => {
    let p = bank.get(n);
    if (!p) {
      p = getBuffer(n, abort.signal).catch(() => null);
      bank.set(n, p);
    }
    return p;
  };
  const stopLater = (
    a: AudioScheduledSourceNode | null,
    g: GainNode | null,
  ) => {
    if (!a) return;
    const at = c.currentTime;
    if (g) {
      g.gain.cancelScheduledValues(at);
      g.gain.setTargetAtTime(0, at, 0.019);
    }
    try {
      a.stop(at + 0.16);
    } catch {}
    a.onended = () => {
      a.disconnect();
      g?.disconnect();
      const k = loops.indexOf(a);
      if (k !== -1) loops.splice(k, 1);
      for (const n of [a, g]) {
        if (n) {
          const j = nodeList.indexOf(n);
          if (j !== -1) nodeList.splice(j, 1);
        }
      }
    };
  };
  function vehicleSound(id: number) {
    activeVehicle = id;
    const gen = ++loading;
    const voice = engineVoices[id]!;
    stopLater(carSource, carGain);
    stopLater(coreSource, coreGain);
    carSource = null;
    carGain = null;
    coreSource = null;
    coreGain = null;
    lastMotionTime = -1;
    loadPressure = 0;
    // The authored combustion track is immediate, and remains if the
    // licensed texture cannot be loaded. Buffer generation is per car and
    // only occurs after a user started the existing audio mixer.
    let core = combustion.get(id);
    if (!core) {
      const samples = buildCombustion(voice, c.sampleRate);
      core = c.createBuffer(1, samples.length, c.sampleRate);
      core.getChannelData(0).set(samples);
      combustion.set(id, core);
    }
    coreGain = gain(0);
    coreGain.connect(actual);
    coreSource = start(core, coreGain);
    coreSource.playbackRate.value = latest.rate;
    set(coreGain.gain, voice.bodyBlend, 0.068);

    void load(voice.sample).then((b) => {
      if (dead || gen !== loading || !b) return;
      const g = gain(0);
      g.connect(actual);
      const s = start(b, g);
      s.playbackRate.value = latest.textureRate;
      set(g.gain, voice.sampleBlend, 0.095);
      carSource = s;
      carGain = g;
    });
  }
  function frame(f: RoadAudioFrame) {
    if (dead) return;
    const q = (latest = targets(f)),
      voice = engineVoices[q.vehicle]!;
    if (q.vehicle !== activeVehicle) vehicleSound(q.vehicle);
    const now = c.currentTime;
    const elapsed = now - lastMotionTime;
    if (q.speed === 0) loadPressure = 0;
    else if (lastMotionTime >= 0 && elapsed >= 0.008 && elapsed <= 0.35) {
      const demand = clamp(((q.speed - lastSpeed) / elapsed) * 0.35, 0, 1);
      const retention = Math.exp(
        -elapsed / (demand > loadPressure ? voice.attack : 0.235),
      );
      loadPressure = demand + (loadPressure - demand) * retention;
    } else if (elapsed > 0.35) loadPressure = 0;
    // Multiple render callbacks can share one AudioContext clock sample.
    if (elapsed >= 0.008 || lastMotionTime < 0) {
      lastMotionTime = now;
      lastSpeed = q.speed;
    }
    set(carPan.pan, q.pan, 0.022);
    set(
      actual.gain,
      q.engine * (1 + voice.throttlePush * loadPressure),
      q.speed === 0 ? 0.045 : voice.attack,
    );
    if (coreSource)
      set(
        coreSource.playbackRate,
        q.rate * (1 + voice.pitchBend * loadPressure * (1 - q.speed * 0.72)),
        voice.revResponse,
      );
    if (carSource)
      set(
        carSource.playbackRate,
        q.textureRate * (1 + 0.08 * loadPressure),
        0.065,
      );
    set(motorTone.frequency, q.cutoff + 380 * loadPressure, 0.07);
    set(roadTone.frequency, 1000 + q.speed * 1250, 0.08);
    set(tire.gain, q.road, 0.052);
    set(breeze.gain, q.wind, 0.44);
    set(wet.gain, q.reflections, 0.25);
    set(sea.gain, q.coast, 0.45);
    set(musicBed.gain, 0.47 * q.air * scoreTrim, 0.42);
    if (q.state === 7 && !shoreStarted) {
      shoreStarted = true;
      void load("shore").then((b) => {
        if (!dead && b) start(b, sea);
      });
    }
  }
  const burstBuffer = noise(c, 0.65, 1, 1726);
  function cue(kind: RoadCue) {
    if (dead || (c.state !== "running" && !("startRendering" in c))) return;
    const now = c.currentTime + 0.008;
    const rand = rng(++nonce);
    const amount = kind === "paper" ? 0.13 : kind === "key" ? 0.13 : 0.18;
    // Nodes below are transient and disconnect onended; they do not extend the session node array.
    const p = c.createStereoPanner();
    p.pan.value = rand() * 0.12;
    p.connect(fx);
    p.connect(wet);
    let live = 0;
    const done = () => {
      if (!--live) p.disconnect();
    };
    const component = (
      delay: number,
      d: number,
      amp: number,
      hz: number,
      isNoise: boolean,
      endHz?: number,
    ) => {
      live++;
      const g = c.createGain(),
        t = now + delay;
      g.gain.setValueAtTime(0.00001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.00002, t + d);
      g.connect(p);
      const src = isNoise ? c.createBufferSource() : c.createOscillator();
      let fl: BiquadFilterNode | null = null;
      if ("frequency" in src) {
        src.type = "sine";
        src.frequency.setValueAtTime(hz, t);
        if (endHz) src.frequency.exponentialRampToValueAtTime(endHz, t + d);
        src.connect(g);
      } else {
        src.buffer = burstBuffer;
        fl = c.createBiquadFilter();
        fl.type = "bandpass";
        fl.Q.value = 0.81;
        fl.frequency.setValueAtTime(hz, t);
        if (endHz) fl.frequency.exponentialRampToValueAtTime(endHz, t + d);
        src.connect(fl);
        fl.connect(g);
      }
      src.onended = () => {
        src.disconnect();
        fl?.disconnect();
        g.disconnect();
        done();
      };
      src.start(t);
      src.stop(t + d + 0.01);
    };
    if (kind === "paper") {
      component(0, 0.14, amount, 1250, true, 2700);
      component(0.084, 0.2, amount * 0.66, 2700, true, 880);
      component(0.184, 0.14, amount * 0.25, 1580, true, 850);
    } else if (kind === "key") {
      for (const [hz, amp, dec] of [
        [1963, 0.47, 0.31],
        [3031, 0.28, 0.2],
        [4569, 0.14, 0.19],
        [1061, 0.28, 0.12],
      ])
        component(0, dec!, amount * amp!, hz!, false);
      component(0.066, 0.15, amount * 0.41, 2463, false);
      component(0, 0.037, amount * 0.54, 4800, true);
    } else {
      component(0, 0.069, amount * 0.7, 820, true, 260);
      component(0.045, 0.103, amount * 0.85, 171, false, 72);
      component(0.047, 0.09, amount * 0.86, 1930, true, 620);
    }
  }
  function levels(l: Levels) {
    if (dead) return;
    set(master.gain, clamp(l.master, 0, 1), 0.04);
    set(music.gain, clamp(l.music, 0, 1), 0.04);
    set(fx.gain, clamp(l.effects, 0, 1), 0.04);
  }
  void load("folded-horizon").then((b) => {
    if (!dead && b) {
      const g = gain(0);
      g.connect(musicBed);
      start(b, g);
      set(g.gain, 1, 0.16);
    }
  });
  levels(initial);
  frame(parkedFrame);
  return {
    frame,
    cue,
    levels,
    dispose() {
      if (dead) return;
      dead = true;
      abort.abort();
      for (const s of loops) {
        try {
          s.stop();
        } catch {}
      }
      for (const n of nodeList) {
        try {
          n.disconnect();
        } catch {}
      }
      loops.length = 0;
      nodeList.length = 0;
      bank.clear();
      combustion.clear();
    },
  };
}
