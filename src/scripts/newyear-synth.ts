// [NEW YEAR] Renders the New Year sounds as short buffers, once each: the
// tower-clock tick and tock, and the fireworks (launch, burst, crackle). Modelled
// on physics: a firework is a blast wave plus its echoes. Checklist: src/layouts/Layout.astro ([NEW YEAR] block).

const TAU = Math.PI * 2;
const random = (min: number, max: number) => min + Math.random() * (max - min);
const white = () => Math.random() * 2 - 1;

/** Low-pass filter whose cutoff can move on every sample. */
function lowpass(rate: number, poles = 2) {
  const state = new Float64Array(poles);
  return (input: number, cutoff: number) => {
    const k = 1 - Math.exp((-TAU * cutoff) / rate);
    let value = input;
    for (let i = 0; i < poles; i++) {
      state[i] += k * (value - state[i]);
      value = state[i];
    }
    return value;
  };
}

/** Friedlander wave: instant pressure jump, fast fall, slight suction. */
function addBlast(
  out: Float32Array,
  rate: number,
  at: number,
  length: number,
  gain: number,
) {
  const start = Math.floor(at * rate);
  const count = Math.ceil(length * 6 * rate);
  for (let i = 0; i < count && start + i < out.length; i++) {
    const t = i / rate / length;
    out[start + i] += gain * (1 - t) * Math.exp(-t);
  }
}

/** Removes sub-audible drift, sets the peak and fades the end to silence. */
function finish(out: Float32Array, rate: number, peak = 0.95) {
  const drift = lowpass(rate, 1);
  let loudest = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] -= drift(out[i], 28);
    loudest = Math.max(loudest, Math.abs(out[i]));
  }
  const fade = Math.min(out.length, Math.floor(rate * 0.08));
  for (let i = 0; i < out.length; i++) {
    out[i] *= (peak / loudest) * Math.min(1, (out.length - 1 - i) / fade);
  }
  return out;
}

/** Copies later, quieter and duller repeats of the dry sound onto itself. */
function addEchoes(
  out: Float32Array,
  dry: Float32Array,
  rate: number,
  { count, gain, reach }: { count: number; gain: number; reach: number },
) {
  for (let n = 0; n < count; n++) {
    const delay = 0.045 + reach * Math.pow((n + Math.random()) / count, 1.5);
    const level = gain * Math.exp(-delay / (reach * 0.45)) * random(0.5, 1.2);
    const cutoff = 350 + 2600 * Math.exp(-delay / 0.28);
    const filter = lowpass(rate);
    const start = Math.floor(delay * rate);
    for (let i = 0; i < dry.length && start + i < out.length; i++) {
      out[start + i] += level * filter(dry[i], cutoff);
    }
  }
}

/** Aerial shell: crack, chest-thump body, echoes, then rolling rumble. */
function renderBurst(rate: number): Float32Array {
  const dry = new Float32Array(Math.floor(rate * 0.7));
  const out = new Float32Array(Math.floor(rate * 3));

  addBlast(dry, rate, 0, 0.0065, 2);
  // The casing never breaks as one clean pop.
  for (let i = 0; i < 5; i++) {
    addBlast(
      dry,
      rate,
      random(0.003, 0.03),
      random(0.0006, 0.003),
      random(0.25, 0.65),
    );
  }
  const crack = lowpass(rate);
  const body = lowpass(rate);
  for (let i = 0; i < dry.length; i++) {
    const t = i / rate;
    dry[i] += crack(white(), 5200) * 1.1 * Math.exp(-t / 0.007);
    dry[i] +=
      body(white(), 200 + 1900 * Math.exp(-t / 0.03)) *
      3 *
      Math.exp(-t / 0.042);
    dry[i] = Math.tanh(dry[i] * 1.5);
  }

  out.set(dry);
  addEchoes(out, dry, rate, { count: 11, gain: 0.5, reach: 1.1 });

  const rumble = lowpass(rate);
  const lumps = lowpass(rate, 1);
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const swell = 0.35 + Math.abs(lumps(white(), 7)) * 45;
    out[i] +=
      rumble(white(), 90 + 520 * Math.exp(-t / 0.5)) *
      swell *
      0.75 *
      (1 - Math.exp(-t / 0.06)) *
      Math.exp(-t / 0.6);
  }
  return finish(out, rate);
}

/**
 * The same shell from across the city. Air swallows the crack and smears the
 * front, so what arrives is a dull thud and its long roll between buildings.
 */
function renderFarBurst(rate: number): Float32Array {
  const dry = new Float32Array(Math.floor(rate * 0.6));
  const out = new Float32Array(Math.floor(rate * 4));
  addBlast(dry, rate, 0.004, 0.011, 1);
  const body = lowpass(rate);
  const air = lowpass(rate, 3);
  for (let i = 0; i < dry.length; i++) {
    const t = i / rate;
    dry[i] += body(white(), 420) * 2.6 * Math.exp(-t / 0.07);
    dry[i] = air(dry[i], 620);
  }
  out.set(dry);
  addEchoes(out, dry, rate, { count: 16, gain: 0.75, reach: 2 });
  const rumble = lowpass(rate);
  const lumps = lowpass(rate, 1);
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    out[i] +=
      rumble(white(), 80 + 200 * Math.exp(-t / 0.8)) *
      (0.3 + Math.abs(lumps(white(), 4)) * 45) *
      0.5 *
      (1 - Math.exp(-t / 0.12)) *
      Math.exp(-t / 0.95);
  }
  return finish(out, rate);
}

/**
 * Mortar "thoomp" on the ground, then a faint fizz as the shell climbs. Some
 * rockets whistle too, and a real whistle falls in pitch as it burns.
 */
function renderLaunch(rate: number, whistle: boolean): Float32Array {
  const out = new Float32Array(Math.floor(rate * 1.1));
  const thump = lowpass(rate);
  const fizz = lowpass(rate);
  const under = lowpass(rate);
  const flutter = lowpass(rate, 1);
  let phase = 0;
  addBlast(out, rate, 0, 0.007, 1);
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    out[i] += thump(white(), 240) * 4 * Math.exp(-t / 0.05);
    const hiss = fizz(white(), 3200);
    const climb = Math.min(1, t / 0.15) * Math.exp(-t / 0.4);
    out[i] += (hiss - under(hiss, 900)) * 0.1 * climb;
    if (whistle) {
      const wobble = flutter(white(), 12) * 2200;
      phase += (TAU * (2450 + 850 * Math.exp(-t / 0.5) + wobble)) / rate;
      const tone = Math.sin(phase) + 0.25 * Math.sin(phase * 2);
      out[i] += tone * 0.05 * Math.min(1, t / 0.12) * Math.exp(-t / 0.45);
    }
  }
  return finish(out, rate);
}

/** Crackling stars: dozens of tiny separate blasts that thicken, then thin. */
function renderCrackle(rate: number): Float32Array {
  const dry = new Float32Array(Math.floor(rate * 1.7));
  for (let i = 0; i < 110; i++) {
    const at = 0.02 + 1.5 * ((Math.random() + Math.random()) / 2);
    // Most pops are far and faint; a few snap close by.
    const gain = 0.1 + 0.9 * Math.pow(Math.random(), 3);
    addBlast(dry, rate, at, random(0.00012, 0.0004), gain);
    if (Math.random() < 0.4) {
      addBlast(dry, rate, at + random(0.002, 0.012), 0.0002, gain * 0.6);
    }
  }
  const air = lowpass(rate, 1);
  for (let i = 0; i < dry.length; i++) dry[i] = air(dry[i], 7000);
  const out = new Float32Array(Math.floor(rate * 2.2));
  out.set(dry);
  addEchoes(out, dry, rate, { count: 6, gain: 0.45, reach: 0.4 });
  return finish(out, rate);
}

/** Ringing modes struck at one instant: [frequency, gain, decay seconds]. */
function addModes(
  out: Float32Array,
  rate: number,
  at: number,
  gain: number,
  modes: [number, number, number][],
) {
  const start = Math.floor(at * rate);
  for (const [frequency, level, decay] of modes) {
    const phase = Math.random() * 0.6;
    const count = Math.min(out.length - start, Math.ceil(decay * 8 * rate));
    for (let i = 0; i < count; i++) {
      const t = i / rate;
      out[start + i] +=
        gain *
        level *
        Math.sin(TAU * frequency * t + phase) *
        (1 - Math.exp(-t / 0.0002)) *
        Math.exp(-t / decay);
    }
  }
}

/**
 * One beat of a tower clock. The escapement makes three contacts (unlock,
 * impulse, drop) and the drop is the loud one. The parts are big iron on oak,
 * so they ring low, and the stone room answers. "Tock" is the same iron
 * meeting at another angle: a little deeper.
 */
function renderTick(rate: number, tock: boolean): Float32Array {
  const dry = new Float32Array(Math.floor(rate * 0.5));
  const pitch = tock ? 0.82 : 1;
  const iron: [number, number, number][] = [
    [890 * pitch, 0.5, 0.034],
    [1420 * pitch, 0.42, 0.024],
    [2310 * pitch, 0.32, 0.014],
    [3650 * pitch, 0.2, 0.007],
  ];
  const oak: [number, number, number][] = [
    [148 * pitch, 0.75, 0.06],
    [236 * pitch, 0.8, 0.05],
    [405 * pitch, 0.6, 0.036],
    [610 * pitch, 0.45, 0.028],
  ];
  const strike = lowpass(rate);
  for (const [at, gain] of [
    [0, 0.2],
    [0.022, 0.32],
    [0.05, 1],
  ]) {
    addModes(dry, rate, at, gain, iron);
    addModes(dry, rate, at + 0.0004, gain, oak);
    const start = Math.floor(at * rate);
    for (let i = 0; i < rate * 0.02; i++) {
      dry[start + i] +=
        strike(white(), 3600) * gain * 1.1 * Math.exp(-i / rate / 0.0035);
    }
  }
  const out = new Float32Array(Math.floor(rate * 1.6));
  out.set(dry);
  addEchoes(out, dry, rate, { count: 22, gain: 0.3, reach: 0.9 });
  return finish(out, rate);
}
/**
 * The year rolling over: a counter wheel ratchets past its teeth, fast in the
 * middle like the animation, then drops into place with a solid clack. The roll
 * is 0.7 s, the picture's FLIP_SECONDS (the original was 0.9 s).
 */
function renderFlip(rate: number): Float32Array {
  const roll = 0.7;
  const out = new Float32Array(Math.floor(rate * 1.4));
  const teeth = 14;
  for (let i = 1; i < teeth; i++) {
    const p = i / teeth;
    // Inverse of a steep ease-in-out, so clicks bunch up mid-roll.
    const eased =
      p < 0.5 ? Math.pow(p / 8, 1 / 4) : 1 - Math.pow((1 - p) / 8, 1 / 4);
    const pitch = random(0.94, 1.06) * (1 + 0.25 * p);
    addModes(out, rate, eased * roll, 0.2 + 0.15 * Math.sin(Math.PI * p), [
      [1450 * pitch, 0.6, 0.006],
      [2900 * pitch, 0.5, 0.004],
      [4700 * pitch, 0.25, 0.002],
    ]);
  }
  addModes(out, rate, roll, 0.9, [
    [196, 0.7, 0.05],
    [520, 0.6, 0.03],
    [1180, 0.55, 0.016],
    [2650, 0.35, 0.008],
  ]);
  const high = lowpass(rate);
  const low = lowpass(rate);
  const clack = lowpass(rate);
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const p = Math.min(1, t / roll);
    const hiss = high(white(), 700 + 2600 * p);
    out[i] +=
      (hiss - low(hiss, 400)) * 0.35 * Math.pow(Math.sin(Math.PI * p), 3);
    if (t >= roll) {
      out[i] += clack(white(), 3800) * 0.9 * Math.exp(-(t - roll) / 0.005);
    }
  }
  return finish(out, rate);
}

export type Take = string;

/** Every take the New Year sounds can ask for, rendered on first use. */
export const TAKES: Record<Take, (rate: number) => Float32Array> = {
  tick: (rate) => renderTick(rate, false),
  tock: (rate) => renderTick(rate, true),
  flip: renderFlip,
  burst1: renderBurst,
  burst2: renderBurst,
  burst3: renderBurst,
  burst4: renderBurst,
  far1: renderFarBurst,
  far2: renderFarBurst,
  far3: renderFarBurst,
  launch1: (rate) => renderLaunch(rate, false),
  launch2: (rate) => renderLaunch(rate, false),
  launch3: (rate) => renderLaunch(rate, true),
  crackle1: renderCrackle,
  crackle2: renderCrackle,
};
