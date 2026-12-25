// [NEW YEAR] Canvas fireworks used by newyear.ts. Checklist:
// src/layouts/Layout.astro ([NEW YEAR] block).
import { FIRST_BURST, LAST_BURST } from "./newyear-timeline";

/** Round burst, long drooping trails, or stars that pop at the end. */
type ShellKind = "peony" | "willow" | "crackle";

interface Shell {
  /** Show clock, in seconds, when the shell opens. */
  burstAt: number;
  x: number;
  y: number;
  kind: ShellKind;
  color: string;
  size: number;
  /** 0 is right overhead, 1 is across the city. */
  distance: number;
  /** Colour of the smaller inner burst. */
  core?: string;
  /** Skip the climb and burst straight away. */
  instant?: boolean;
}

interface Rocket {
  shell: Shell;
  startX: number;
  age: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  ttl: number;
  width: number;
  drag: number;
  gravity: number;
  tail: number;
  twinkle: number;
  color: string;
  /** Glitter shed per second while the star is burning. */
  shed: number;
  pops: boolean;
}

/** A tiny flickering ember left behind by a star. */
interface Glitter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  ttl: number;
  size: number;
  color: string;
}

/** `pan` runs from -1 (left) to 1 (right). */
export interface FireworksSound {
  launch: (pan: number, distance: number) => void;
  burst: (pan: number, size: number, distance: number) => void;
  crackle: (pan: number, delay: number, distance: number) => void;
}

export interface ShowHandle {
  stop: () => void;
  /** Opens no new shell from `time` on the show clock; the shells already up play out. */
  endAt: (time: number) => void;
}

interface Flash {
  x: number;
  y: number;
  radius: number;
  age: number;
  color: string;
}

interface FireworksOptions {
  /** "finale" is the midnight show; "salute" greets a later first visit. */
  show: "finale" | "salute";
  sound?: FireworksSound;
  /** Seconds on the show's own clock; the caller decides where zero is. */
  clock: () => number;
}

const CLIMB_SECONDS = 1.05;
const FLASH_SECONDS = 0.35;
const MAX_GLITTER = 900;
/** A shell this many seconds late is dropped rather than fired out of time. */
const LATE_SECONDS = 0.6;
/** The longest physics step, in seconds, so a stalled frame cannot fling stars. */
const MAX_STEP = 0.05;

const DARK_COLORS = {
  coral: "#ff7a66",
  white: "#f1f5ff",
  blue: "#7fb0ff",
  pink: "#ff6fae",
};

function buildShow(show: FireworksOptions["show"]): Shell[] {
  const { coral, white, blue, pink } = DARK_COLORS;
  // Shells are timed by when they open on the show clock; the climb comes before it.
  const shell = (
    burstAt: number,
    x: number,
    y: number,
    kind: ShellKind,
    color: string,
    size = 1,
    core?: string,
  ): Shell => ({
    burstAt,
    x,
    y,
    kind,
    color,
    size,
    core,
    distance: 0.25,
  });
  /** Farther shells also look smaller. */
  const from = (distance: number, item: Shell): Shell => ({
    ...item,
    distance,
    size: item.size * (1.1 - 0.55 * distance),
  });
  /** The original show's times, moved so its first shell opens at FIRST_BURST. */
  const at = (time: number) => FIRST_BURST + time;

  if (show === "salute") {
    // The original six shells at their original times.
    return [
      from(0.3, shell(1.1, 0.24, 0.32, "peony", coral, 1, white)),
      from(0.75, shell(2, 0.78, 0.26, "crackle", blue, 0.95)),
      from(0.1, shell(3, 0.42, 0.2, "peony", pink, 1, blue)),
      from(0.5, shell(4, 0.66, 0.22, "willow", coral, 1.2)),
      from(0.9, shell(5, 0.2, 0.24, "crackle", white, 0.9)),
      from(0.15, shell(6, 0.5, 0.2, "willow", white, 1.4)),
    ];
  }
  return [
    {
      ...shell(at(0), 0.5, 0.42, "peony", coral, 1.5, white),
      instant: true,
      distance: 0,
    },
    from(0.7, shell(at(1.1), 0.2, 0.32, "peony", blue, 1, white)),
    from(0.35, shell(at(1.5), 0.8, 0.28, "peony", pink, 1, white)),
    from(0.85, shell(at(2), 0.36, 0.2, "crackle", white, 0.95)),
    from(0.15, shell(at(3), 0.68, 0.18, "peony", coral, 1.05, blue)),
    from(0.45, shell(at(4), 0.14, 0.24, "willow", coral, 1.15)),
    from(0.8, shell(at(4), 0.86, 0.22, "willow", pink, 1.15)),
    from(0.95, shell(at(5), 0.5, 0.16, "peony", blue, 1, white)),
    from(0.3, shell(at(6), 0.3, 0.22, "crackle", blue, 1)),
    from(0.6, shell(at(7), 0.74, 0.26, "peony", pink, 0.95, blue)),
    from(0, shell(at(8), 0.5, 0.24, "peony", coral, 1.4, white)),
    from(0.7, shell(at(9), 0.18, 0.26, "peony", blue, 1, coral)),
    from(0.4, shell(at(9.5), 0.82, 0.24, "peony", white, 0.95, pink)),
    from(0.55, shell(at(10), 0.4, 0.18, "willow", coral, 1.2)),
    from(0.9, shell(at(11), 0.66, 0.2, "crackle", pink, 1)),
    from(0.2, shell(at(12), 0.24, 0.28, "peony", coral, 1, blue)),
    from(0.75, shell(at(12.5), 0.76, 0.28, "peony", blue, 1, white)),
    from(0.5, shell(at(13), 0.36, 0.18, "crackle", white, 1)),
    from(0.85, shell(at(13.5), 0.64, 0.18, "crackle", pink, 1)),
    // Closing trio: all three open together at LAST_BURST.
    from(0.45, shell(LAST_BURST, 0.12, 0.3, "peony", coral, 0.95, white)),
    from(0.6, shell(LAST_BURST, 0.88, 0.3, "peony", pink, 0.95, white)),
    from(0.05, shell(LAST_BURST, 0.5, 0.2, "willow", white, 1.6)),
  ];
}

const panOf = (shell: Shell) =>
  Math.max(-0.95, Math.min(0.95, (shell.x - 0.5) * 2.2));

/** Plays one show on the canvas and returns handles to end or stop it. */
export function playFireworks(
  canvas: HTMLCanvasElement,
  { show, sound, clock }: FireworksOptions,
): ShowHandle {
  const context = canvas.getContext("2d");
  if (!context) return { stop() {}, endAt() {} };
  const ctx: CanvasRenderingContext2D = context;

  const queue = buildShow(show);
  const lastBurst = queue.reduce(
    (max, shell) => Math.max(max, shell.burstAt),
    0,
  );
  const rockets: Rocket[] = [];
  const sparks: Spark[] = [];
  const flashes: Flash[] = [];
  const glitter: Glitter[] = [];
  let width = 0;
  let height = 0;
  let lastT: number | null = null;
  let raf = 0;
  let done = false;
  let endTime = Infinity;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function addGlitter(x: number, y: number, color: string, spread: number) {
    if (glitter.length >= MAX_GLITTER) return;
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * spread;
    glitter.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      ttl: 0.35 + Math.random() * 0.75,
      size: 0.8 + Math.random() * 1.3,
      color: Math.random() < 0.6 ? "#ffffff" : color,
    });
  }

  function addStars(shell: Shell, count: number, reach: number, color: string) {
    const willow = shell.kind === "willow";
    const drag = willow ? 1.5 : 2.3;
    for (let i = 0; i < count; i++) {
      // Even directions on a sphere, flattened onto the screen.
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.2;
      const z = Math.random() * 2 - 1;
      const speed =
        reach * drag * Math.sqrt(1 - z * z) * (0.8 + Math.random() * 0.25);
      sparks.push({
        x: shell.x * width,
        y: shell.y * height,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        ttl: willow ? 2 + Math.random() * 1.1 : 1.1 + Math.random() * 0.8,
        width: willow ? 1.3 : 1.7,
        drag,
        gravity: willow ? 95 : 62,
        tail: willow ? 0.2 : 0.085,
        twinkle: Math.random() < 0.4 ? 18 + Math.random() * 14 : 0,
        color,
        shed: willow ? 5 : 1.8,
        pops: shell.kind === "crackle",
      });
    }
  }

  function burst(shell: Shell) {
    const { kind, color, core, size } = shell;
    const radius = Math.min(210, Math.max(110, width * 0.17)) * size;
    const base = { peony: 110, willow: 85, crackle: 80 }[kind];
    const count = Math.round(base * (width < 600 ? 0.65 : 1) * Math.sqrt(size));
    addStars(shell, count, radius, color);
    if (core) addStars(shell, Math.round(count * 0.4), radius * 0.48, core);
    flashes.push({
      x: shell.x * width,
      y: shell.y * height,
      radius: radius * 0.75,
      age: 0,
      color,
    });
    sound?.burst(panOf(shell), size, shell.distance);
    if (kind === "crackle") sound?.crackle(panOf(shell), 1.1, shell.distance);
  }

  /** Launches or bursts every shell whose time has come on the show clock. */
  function launchDue(t: number) {
    while (queue.length) {
      const shell = queue[0];
      const launchAt = shell.instant
        ? shell.burstAt
        : shell.burstAt - CLIMB_SECONDS;
      if (launchAt > t) break;
      queue.shift();
      // Once the show has ended no new shell opens, and a shell more than
      // LATE_SECONDS past its time is dropped, so a hidden tab causes no pile-up.
      if (launchAt >= endTime || t - shell.burstAt > LATE_SECONDS) continue;
      if (shell.instant || t >= shell.burstAt) {
        burst(shell);
      } else {
        const drift = (Math.random() - 0.5) * width * 0.08;
        rockets.push({ shell, startX: shell.x * width + drift, age: 0 });
        sound?.launch(panOf(shell), shell.distance);
      }
    }
  }

  function step(t: number, dt: number) {
    launchDue(t);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const rocket = rockets[i];
      // Age comes from the show clock, so a stalled frame cannot push a burst late.
      rocket.age = t - rocket.shell.burstAt + CLIMB_SECONDS;
      if (t - rocket.shell.burstAt > LATE_SECONDS) {
        rockets.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 45) {
        const { x, y } = rocketPoint(rocket, rocket.age - 0.05);
        addGlitter(x, y, rocket.shell.color, 14);
      }
      if (rocket.age >= CLIMB_SECONDS) {
        burst(rocket.shell);
        rockets.splice(i, 1);
      }
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].age += dt;
      if (flashes[i].age >= FLASH_SECONDS) flashes.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      const slow = Math.exp(-spark.drag * dt);
      spark.vx *= slow;
      spark.vy = spark.vy * slow + spark.gravity * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.age += dt;
      if (Math.random() < spark.shed * dt && spark.age > 0.25) {
        addGlitter(spark.x, spark.y, spark.color, 10);
      }
      if (spark.age >= spark.ttl) {
        if (spark.pops) {
          for (let n = 0; n < 4; n++) {
            addGlitter(spark.x, spark.y, spark.color, 95);
          }
        }
        sparks.splice(i, 1);
      }
    }
    for (let i = glitter.length - 1; i >= 0; i--) {
      const ember = glitter[i];
      const slow = Math.exp(-3 * dt);
      ember.vx *= slow;
      ember.vy = ember.vy * slow + 70 * dt;
      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
      ember.age += dt;
      if (ember.age >= ember.ttl) glitter.splice(i, 1);
    }
  }

  function rocketPoint({ shell, startX }: Rocket, age: number) {
    const t = Math.min(1, Math.max(0, age / CLIMB_SECONDS));
    const eased = 1 - (1 - t) * (1 - t);
    return {
      x: startX + (shell.x * width - startX) * t,
      y: height + 10 + (shell.y * height - height - 10) * eased,
    };
  }

  function line(x1: number, y1: number, x2: number, y2: number) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function draw() {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";
    ctx.globalCompositeOperation = "lighter";

    for (const flash of flashes) {
      const glow = ctx.createRadialGradient(
        flash.x,
        flash.y,
        0,
        flash.x,
        flash.y,
        flash.radius,
      );
      glow.addColorStop(0, flash.color);
      glow.addColorStop(1, `${flash.color}00`);
      ctx.globalAlpha = (1 - flash.age / FLASH_SECONDS) * 0.4;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const rocket of rockets) {
      const head = rocketPoint(rocket, rocket.age);
      const mid = rocketPoint(rocket, rocket.age - 0.06);
      const tail = rocketPoint(rocket, rocket.age - 0.16);
      ctx.strokeStyle = rocket.shell.color;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1.4;
      line(tail.x, tail.y, mid.x, mid.y);
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2;
      line(mid.x, mid.y, head.x, head.y);
    }

    for (const spark of sparks) {
      const left = 1 - spark.age / spark.ttl;
      let alpha = Math.min(1, left * 1.7);
      if (spark.twinkle && left < 0.5) {
        alpha *= 0.55 + 0.45 * Math.sin(spark.age * spark.twinkle);
      }
      const tailX = spark.x - spark.vx * spark.tail;
      const tailY = spark.y - spark.vy * spark.tail;
      // Stars ignite white-hot, then cool into their colour.
      ctx.strokeStyle = spark.age < 0.16 ? "#ffffff" : spark.color;
      ctx.lineWidth = spark.width;
      ctx.globalAlpha = alpha * 0.4;
      line(tailX, tailY, spark.x, spark.y);
      ctx.globalAlpha = alpha;
      ctx.lineWidth = spark.width * 1.3;
      line(
        spark.x - spark.vx * spark.tail * 0.2,
        spark.y - spark.vy * spark.tail * 0.2,
        spark.x,
        spark.y,
      );
    }

    for (const ember of glitter) {
      const left = 1 - ember.age / ember.ttl;
      const glint = Math.random();
      ctx.globalAlpha = left * (0.25 + glint * 0.75);
      ctx.fillStyle = ember.color;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
      // Now and then an ember catches the light as a four-point sparkle.
      if (glint > 0.86) {
        const arm = ember.size * 3.2 * left;
        ctx.strokeStyle = ember.color;
        ctx.lineWidth = 0.8;
        line(ember.x - arm, ember.y, ember.x + arm, ember.y);
        line(ember.x, ember.y - arm, ember.x, ember.y + arm);
      }
    }
  }

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    ctx.clearRect(0, 0, width, height);
  }

  function frame() {
    if (done) return;
    const t = clock();
    const dt = lastT === null ? 0 : Math.min(Math.max(t - lastT, 0), MAX_STEP);
    lastT = t;
    step(t, dt);
    draw();
    // The show waits on the clock: before zero the queue still holds shells, so the loop runs on.
    const idle =
      queue.length === 0 &&
      rockets.length === 0 &&
      sparks.length === 0 &&
      flashes.length === 0 &&
      glitter.length === 0;
    if (idle && t > lastBurst + 3) finish();
    else raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  raf = requestAnimationFrame(frame);

  return {
    stop: finish,
    endAt(time) {
      endTime = Math.min(endTime, time);
    },
  };
}
