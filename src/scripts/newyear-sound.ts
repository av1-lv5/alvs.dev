// [NEW YEAR] Plays the tower-clock countdown and the fireworks for newyear.ts.
// newyear-synth.ts renders each sound. Checklist: src/layouts/Layout.astro ([NEW YEAR] block).
import type { FireworksSound } from "./fireworks";
import { TAKES, type Take } from "./newyear-synth";
import { FLIP_START } from "./newyear-timeline";

const STORAGE_KEY = "nye-sound";
const CLOCK_LEVEL = 0.75;
/**
 * The flip's level beside the clock. The original was 0.55; offline it sat 6.7 dB under the
 * last tock at its peak, so it is raised 6 dB to 1.1 to be clearly heard between tick and blast.
 */
const FLIP_LEVEL = 1.1;
const BURST_LEVEL = 1.1;
const LAUNCH_LEVEL = 0.24;
const CRACKLE_LEVEL = 0.5;
/**
 * One trim for every firework, so the original balance between them holds. Set by
 * offline render: the loudest shell peaks about 11 dB above the loudest clock tick.
 */
const SHOW_TRIM = 0.33;

/** The mix in numbers. */
const MIX = {
  /** Master level: +8 dB over the old 0.46, set so the midnight peak sits near -4 dBFS. */
  volume: 1.16,
  /** Level of each bus before the master. */
  bus: {
    count: 1,
    show: 1.1,
  } as Record<Bus, number>,
  /** Safety limiter for overlapping shells. No glue stage: Chrome's compressor adds makeup gain that varies with level. */
  limiter: { threshold: -2, knee: 0, ratio: 20, attack: 0.001, release: 0.1 },
  /** Shells stop starting once this many are sounding together. */
  maxVoices: 24,
};

/** Which mix bus a sound goes to. */
type Bus = "count" | "show";

/** One sound: when it starts relative to zero, and how it is played. */
interface SoundEvent {
  /** Seconds from zero; negative during the countdown. */
  at: number;
  take: Take;
  gain: number;
  bus?: Bus;
  pan?: number;
  speed?: number;
  /** Low-pass cutoff in Hz. */
  muffle?: number;
}

/** A sound that is (or will be) playing: bus and its start and end on the context clock. */
interface Sounding {
  bus: Bus;
  start: number;
  end: number;
}

/**
 * Whether a shell may start at `at`. Only sounds actually playing at `at`
 * count, so sounds scheduled far ahead never block anything.
 */
function admit(sounding: readonly Sounding[], bus: Bus, at: number): boolean {
  if (bus !== "show") return true;
  let shells = 0;
  for (const s of sounding) {
    if (s.start > at || at >= s.end) continue;
    if (s.bus === "show") shells++;
  }
  return shells < MIX.maxVoices;
}

/** A sound joining later than this is dropped rather than started partway in. */
const LATE_LIMIT = 0.1;
/** Ramp-in when joining late, so a sound starts without a click. */
const JOIN_RAMP = 0.03;

/** A different take each time, never the same one twice in a row. */
const lastTake: Record<string, number> = {};
function next(name: "burst" | "far" | "launch" | "crackle", count: number) {
  const previous = lastTake[name] ?? 0;
  const step = 1 + Math.floor(Math.random() * (count - 1));
  lastTake[name] = (previous + step) % count;
  return `${name}${lastTake[name] + 1}` as Take;
}

/**
 * What distance does to a sound: quieter, duller, and late. The delay is
 * shorter than the real one (3 s per km) so bursts still match the picture.
 */
const travel = (distance: number) => ({
  loudness: 1 / (1 + 4 * distance),
  muffle: 15000 * Math.exp(-3 * distance),
  delay: 0.02 + 0.7 * distance,
});

const vary = (amount: number) => 1 + (Math.random() - 0.5) * amount;

/** A mortar going up: only nearby ones can be heard. Null when it is too far. */
function launchEvent(pan: number, distance: number): SoundEvent | null {
  if (distance > 0.6) return null;
  const { loudness, muffle } = travel(distance);
  return {
    at: 0,
    take: next("launch", 3),
    gain: SHOW_TRIM * LAUNCH_LEVEL * loudness,
    muffle,
    pan,
    speed: vary(0.16),
    bus: "show",
  };
}

/** A shell opening: bigger shells sound lower; far ones are all thud and echo. */
function burstEvent(pan: number, size: number, distance: number): SoundEvent {
  const { loudness, muffle, delay } = travel(distance);
  const far = distance > 0.65;
  return {
    at: delay,
    take: far ? next("far", 3) : next("burst", 4),
    gain: SHOW_TRIM * BURST_LEVEL * loudness * Math.sqrt(size),
    muffle: far ? 0 : muffle,
    pan,
    speed: vary(0.14) / Math.sqrt(Math.max(size, 0.8)),
    bus: "show",
  };
}

/** The stars of a crackle shell popping, `delay` seconds after it opens. */
function crackleEvent(
  pan: number,
  delay: number,
  distance: number,
): SoundEvent {
  const path = travel(distance);
  return {
    at: delay + path.delay,
    take: next("crackle", 2),
    gain: SHOW_TRIM * CRACKLE_LEVEL * path.loudness,
    muffle: path.muffle,
    pan,
    speed: vary(0.2),
    bus: "show",
  };
}

/**
 * The tower clock: ten beats, one a second, the last on the second before midnight.
 * Each closer and heavier than the last. The clock's level is the original's
 * (CLOCK_LEVEL) times the same factor the fireworks get, so the balance holds.
 */
function countdownEvents(quiet = false): SoundEvent[] {
  const trim = SHOW_TRIM * MIX.bus.show;
  const ticks = Array.from({ length: 10 }, (_, i): SoundEvent => {
    const nearness = i / 9;
    return {
      // The loud contact comes 50 ms into the beat; put that on the second.
      at: i - 10.05,
      take: i % 2 ? "tock" : "tick",
      // Equal steps in decibels, so the rise sounds even: about 17 dB in all.
      gain:
        0.17 * Math.pow(7, nearness) * CLOCK_LEVEL * trim * (quiet ? 0.5 : 1),
      // It starts across the square and ends right beside you.
      muffle: 900 * Math.pow(14, nearness),
      bus: "count",
    };
  });
  return quiet ? ticks : [...ticks, flipEvent()];
}

/**
 * The year rolling over: the counter wheel, at the same level as the clock. Dry,
 * like the ticks, and on the count bus, so it sits between the last tick and the blast.
 */
function flipEvent(): SoundEvent {
  return {
    at: FLIP_START,
    take: "flip",
    gain: FLIP_LEVEL * CLOCK_LEVEL * SHOW_TRIM * MIX.bus.show,
    bus: "count",
  };
}

/** The mix as Web Audio nodes. The same graph plays live and in the offline check. */
interface Mix {
  master: GainNode;
  fader: GainNode;
  /**
   * Starts one event; `zero` is when score time 0 falls on the context clock.
   * Returns false when the event was not started (ended, refused, or too late).
   */
  play: (
    event: SoundEvent,
    buffer: AudioBuffer,
    zero: number,
    now: number,
  ) => boolean;
  /** Stops every voice within about 30 ms, so nothing clicks on. */
  stop: () => void;
  /** Brings the fader back to full after stop(); a no-op otherwise. */
  resume: () => void;
}

function createMix(ctx: BaseAudioContext): Mix {
  const master = ctx.createGain();
  const fader = ctx.createGain();
  // Safety only: keeps the sum under about -1 dBTP when shells overlap.
  const limiter = ctx.createDynamicsCompressor();
  const { threshold, knee, ratio, attack, release } = MIX.limiter;
  limiter.threshold.value = threshold;
  limiter.knee.value = knee;
  limiter.ratio.value = ratio;
  limiter.attack.value = attack;
  limiter.release.value = release;
  master.connect(fader).connect(limiter).connect(ctx.destination);
  /** Set by stop(); the fader stays at zero until resume() brings it back. */
  let silenced = false;

  const buses = {} as Record<Bus, GainNode>;
  for (const bus of Object.keys(MIX.bus) as Bus[]) {
    buses[bus] = ctx.createGain();
    buses[bus].gain.value = MIX.bus[bus];
    buses[bus].connect(master);
  }

  interface Voice {
    source: AudioBufferSourceNode;
    level: GainNode;
  }
  const voices = new Set<Voice>();
  /** Sounds started or scheduled, for the voice limit. Pruned as they end. */
  let sounding: Sounding[] = [];

  function play(
    event: SoundEvent,
    buffer: AudioBuffer,
    zero: number,
    now: number,
  ): boolean {
    const speed = event.speed ?? 1;
    const bus = event.bus ?? "show";
    const start = zero + event.at;
    const end = start + buffer.duration / speed;
    if (end <= now) return false;
    sounding = sounding.filter((s) => s.end > now);

    // Joining late (sound on mid-count, or the tab just woke) starts partway in.
    const late = now > start;
    const when = Math.max(start, now);
    if (late && when - start > LATE_LIMIT) return false;
    if (!admit(sounding, bus, when)) return false;
    sounding.push({ bus, start: when, end });

    const offset = (when - start) * speed;
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.connect(level);
    if (late) {
      const rampEnd = Math.min(when + JOIN_RAMP, end);
      level.gain.setValueAtTime(0, when);
      level.gain.linearRampToValueAtTime(event.gain, rampEnd);
    } else {
      level.gain.setValueAtTime(event.gain, start);
    }

    let tail: AudioNode = level;
    if (event.muffle && event.muffle < 20000) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = event.muffle;
      filter.Q.value = 0.5;
      level.connect(filter);
      tail = filter;
    }

    const panner = ctx.createStereoPanner();
    panner.pan.value = event.pan ?? 0;
    tail.connect(panner);
    panner.connect(buses[bus]);

    const voice: Voice = { source, level };
    voices.add(voice);
    source.onended = () => voices.delete(voice);
    const length = source.buffer.duration;
    source.start(when, offset % length);
    return true;
  }

  function stop() {
    const now = ctx.currentTime;
    for (const voice of voices) {
      voice.level.gain.cancelScheduledValues(now);
      voice.level.gain.setTargetAtTime(0, now, 0.004);
      voice.source.stop(now + 0.03);
    }
    voices.clear();
    sounding = [];
    fader.gain.cancelScheduledValues(now);
    fader.gain.setTargetAtTime(0, now, 0.004);
    silenced = true;
  }

  function resume() {
    if (!silenced) return;
    silenced = false;
    const now = ctx.currentTime;
    fader.gain.cancelScheduledValues(now);
    fader.gain.setValueAtTime(1, now);
  }

  return { master, fader, play, stop, resume };
}

interface NewYearSound extends FireworksSound {
  /** True only when sound is wanted and the browser is letting it play. */
  isAudible: () => boolean;
  /** Browsers keep audio blocked until a click or key press calls this. */
  unlock: () => Promise<void>;
  setEnabled: (enabled: boolean) => Promise<void>;
  /** Dissolves everything to silence, then stops it. */
  fadeOut: (seconds: number) => void;
  wake: () => void;
  /** The clock's ticks, locked to midnight. Safe to call on every tick. */
  playCountdown: (msLeft: number, quiet?: boolean) => void;
  /** Cuts everything, fireworks included. */
  stopAll: () => void;
}

export function createNewYearSound(onChange: () => void): NewYearSound {
  let ctx: AudioContext | null = null;
  let mix: Mix | null = null;
  let fadeTimer = 0;
  const buffers = new Map<Take, AudioBuffer>();
  let enabled = true;
  let hushed = false;
  /** `zeroAt` is when the countdown's zero falls, on the performance.now() clock. */
  let countdown: { events: SoundEvent[]; zeroAt: number } | null = null;
  let countdownStarted = false;
  try {
    enabled = localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    // Storage can be unavailable; sound just starts enabled.
  }

  function applyVolume() {
    if (!ctx || !mix) return;
    const target = enabled ? MIX.volume : 0;
    mix.master.gain.setTargetAtTime(target, ctx.currentTime, 0.04);
  }

  function bufferFor(take: Take) {
    let buffer = buffers.get(take);
    if (!buffer) {
      const samples = TAKES[take](ctx!.sampleRate);
      buffer = ctx!.createBuffer(1, samples.length, ctx!.sampleRate);
      buffer.getChannelData(0).set(samples);
      buffers.set(take, buffer);
    }
    return buffer;
  }

  function setup() {
    if (ctx) return ctx;
    ctx = new AudioContext();
    mix = createMix(ctx);
    mix.master.gain.value = enabled ? MIX.volume : 0;

    ctx.addEventListener("statechange", onChange);
    // Render one take per task so the page stays responsive.
    (Object.keys(TAKES) as Take[]).forEach((take, i) => {
      window.setTimeout(() => bufferFor(take), i * 16);
    });
    return ctx;
  }

  async function unlock() {
    if (!enabled) return;
    try {
      const audio = setup();
      if (audio.state !== "running") await audio.resume();
    } catch {
      // No audio device or still blocked; the button keeps showing "off".
    }
    startCountdown();
    onChange();
  }

  function isAudible() {
    return enabled && ctx?.state === "running";
  }

  function canPlay() {
    return isAudible() && !hushed && !document.hidden;
  }

  /**
   * Hands the countdown to the audio clock at once, so the beat can't drift with
   * page timers. A visitor who arrives mid-count hears the ticks that remain.
   */
  function startCountdown() {
    if (!countdown || countdownStarted || !ctx || !mix || !canPlay()) return;
    countdownStarted = true;
    mix.resume();
    const { events, zeroAt } = countdown;
    const now = ctx.currentTime;
    const zero =
      now + (zeroAt - performance.now()) / 1000 - (ctx.outputLatency || 0);
    for (const event of events) {
      mix.play(event, bufferFor(event.take), zero, now);
    }
  }

  function stopAll() {
    mix?.stop();
    countdown = null;
    countdownStarted = false;
  }

  /** Plays one firework from now. Each firework sound is synced to its own shell. */
  function shoot(event: SoundEvent) {
    if (!ctx || !mix) return;
    mix.resume();
    const now = ctx.currentTime;
    mix.play(event, bufferFor(event.take), now, now);
  }

  return {
    isAudible,
    unlock,
    async setEnabled(value) {
      enabled = value;
      try {
        localStorage.setItem(STORAGE_KEY, value ? "on" : "off");
      } catch {
        // The choice still holds for this page.
      }
      applyVolume();
      if (value) await unlock();
      onChange();
    },
    fadeOut(seconds) {
      hushed = true;
      window.clearTimeout(fadeTimer);
      // Slow-fast-slow, so a dismissed or hidden show ends in a breath, not a click.
      const length = seconds * 1.2;
      if (ctx && mix) {
        const fader = mix.fader.gain;
        const now = ctx.currentTime;
        fader.cancelScheduledValues(now);
        fader.setValueAtTime(1, now);
        for (let step = 1; step <= 24; step++) {
          const p = step / 24;
          const level = Math.pow(Math.cos((p * Math.PI) / 2), 2);
          fader.linearRampToValueAtTime(level, now + p * length);
        }
      }
      fadeTimer = window.setTimeout(stopAll, length * 1000 + 100);
    },
    wake() {
      hushed = false;
      window.clearTimeout(fadeTimer);
      if (!ctx || !mix) return;
      const fader = mix.fader.gain;
      fader.cancelScheduledValues(ctx.currentTime);
      fader.setValueAtTime(1, ctx.currentTime);
    },

    playCountdown(msLeft, quiet = false) {
      if (hushed || document.hidden) return;
      countdown ??= {
        events: countdownEvents(quiet),
        zeroAt: performance.now() + msLeft,
      };
      startCountdown();
    },
    stopAll,

    launch(pan, distance) {
      if (!canPlay()) return;
      const event = launchEvent(pan, distance);
      if (event) shoot(event);
    },

    burst(pan, size, distance) {
      if (!canPlay()) return;
      shoot(burstEvent(pan, size, distance));
    },

    crackle(pan, delay, distance) {
      if (!canPlay()) return;
      shoot(crackleEvent(pan, delay, distance));
    },
  };
}
