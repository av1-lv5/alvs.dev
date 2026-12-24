// [WINTER SEASON] Full-screen snowfall engine (Dec 1 – Jan 1). Comment out
// along with SeasonalSnow.astro + the tagged blocks in Layout/Header/
// MobileDock/Footer/minimal.css off-season; re-enable before Dec 1.
// Checklist: top of src/layouts/Layout.astro.
import { isWinterSeason, msUntilSeasonChange } from "@utils/season";

const SEASON_ATTR = "data-season";
const WINTER = "winter";
const MAX_SEASON_TIMER = 60 * 60 * 1000;
const BANK_WIDTH = 768;
const BANK_HEIGHT = 30;
const BIN_WIDTH = 2;
const MAX_SNOW_HEIGHT = 7;
const MELT_RATE = 0.05;

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  sway: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
  radii: number[];
  rotation: number;
  spin: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Slight full-screen snowfall while the winter season is active. Flakes that
 * reach the footer's snowbank settle into it, building a lumpy layer that
 * slowly melts, while the open sides keep falling to the bottom of the view.
 */
export function initSeasonalSnow() {
  const canvas = document.querySelector<HTMLCanvasElement>("#seasonal-snow");
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return;
  const snowCanvas: HTMLCanvasElement = canvas;
  const snowCtx: CanvasRenderingContext2D = ctx;
  const footerEl = document.querySelector<HTMLElement>("footer");
  const snowbankEl =
    footerEl?.querySelector<SVGSVGElement>(".snowbank") ?? null;

  let bankProfile: number[][] = [];
  try {
    bankProfile = JSON.parse(snowbankEl?.dataset.snowbankPoints || "[]");
  } catch {
    bankProfile = [];
  }

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let snowColor = "#fff";
  let snowCapColor = "#f8fbff";
  let snowSoftColor = "#e0ebf8";
  let snowBaseColor = "#c9dcf2";
  let snowHeights = new Float32Array(0);
  let raf = 0;
  let lastTime = 0;
  let elapsed = 0;
  let seasonTimer = 0;
  let lastScrollY = window.scrollY;
  let lastScrollAt = -Infinity;

  function isSnowing() {
    return (
      root.getAttribute(SEASON_ATTR) === WINTER &&
      !reducedMotion.matches &&
      !document.hidden
    );
  }

  /** Footer top border acts as a ledge while it is visible in the viewport. */
  function getLedge() {
    if (!footerEl) return null;
    const rect = footerEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    if (rect.top < 0 || rect.top > height) return null;
    return rect;
  }

  function getBank() {
    if (!snowbankEl) return null;
    const rect = snowbankEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return rect;
  }

  /** Top edge of the footer's snowbank at an x position (before fresh snow). */
  function surfaceYAt(x: number, ledgeTop: number, bank: DOMRect | null) {
    if (!bank || bankProfile.length < 2) return ledgeTop;
    const sx = ((x - bank.left) / bank.width) * BANK_WIDTH;
    if (sx < 0 || sx > BANK_WIDTH) return ledgeTop;
    let i = 0;
    while (i < bankProfile.length - 2 && bankProfile[i + 1][0] < sx) i++;
    const a = bankProfile[i];
    const b = bankProfile[i + 1];
    const t = clamp((sx - a[0]) / (b[0] - a[0]), 0, 1);
    const py = a[1] + (b[1] - a[1]) * t;
    return bank.top + (py / BANK_HEIGHT) * bank.height;
  }

  function ensureAccumulation(ledge: DOMRect) {
    const bins = Math.max(8, Math.ceil((ledge.right - ledge.left) / BIN_WIDTH));
    if (snowHeights.length !== bins) snowHeights = new Float32Array(bins);
  }

  function accumulatedAt(x: number, ledge: DOMRect) {
    const n = snowHeights.length;
    if (!n) return 0;
    const pos = clamp((x - ledge.left) / (ledge.right - ledge.left), 0, 1);
    const idx = pos * n - 0.5;
    const i = Math.floor(idx);
    const t = idx - i;
    const a = snowHeights[clamp(i, 0, n - 1)];
    const b = snowHeights[clamp(i + 1, 0, n - 1)];
    return a + (b - a) * t;
  }

  /** A landing flake drops a soft handful of snow at its x position. */
  function depositSnow(x: number, radius: number, ledge: DOMRect) {
    const n = snowHeights.length;
    if (!n) return;
    const pos = clamp((x - ledge.left) / (ledge.right - ledge.left), 0, 1);
    const center = pos * n - 0.5;
    const amount = 1.7 + radius * 0.65;
    const sigma = 2.4;
    const from = Math.max(0, Math.floor(center - sigma * 3));
    const to = Math.min(n - 1, Math.ceil(center + sigma * 3));
    for (let i = from; i <= to; i++) {
      const d = i - center;
      const w = Math.exp(-(d * d) / (2 * sigma * sigma));
      snowHeights[i] = Math.min(MAX_SNOW_HEIGHT, snowHeights[i] + amount * w);
    }
  }

  function traceTop(points: [number, number][]) {
    snowCtx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length - 1; i++) {
      const [cx, cy] = points[i];
      const [nx, ny] = points[i + 1];
      snowCtx.quadraticCurveTo(cx, cy, (cx + nx) / 2, (cy + ny) / 2);
    }
    const last = points[points.length - 1];
    snowCtx.lineTo(last[0], last[1]);
  }

  function drawAccumulation(
    ledge: DOMRect,
    bank: DOMRect | null,
    maxHeight: number,
  ) {
    const n = snowHeights.length;
    if (!n || maxHeight < 0.08) return;
    const span = ledge.right - ledge.left;
    const top: [number, number][] = [];
    const base: number[] = [];
    for (let i = 0; i < n; i++) {
      const x = ledge.left + ((i + 0.5) / n) * span;
      const baseY = surfaceYAt(x, ledge.top, bank);
      base.push(baseY);
      const edge = Math.min(1, (i + 0.5) / 2, (n - i - 0.5) / 2);
      top.push([x, baseY - snowHeights[i] * edge]);
    }

    snowCtx.beginPath();
    traceTop(top);
    for (let i = n - 1; i >= 0; i--) {
      snowCtx.lineTo(top[i][0], base[i] + 0.5);
    }
    snowCtx.closePath();
    const topY = bank ? bank.top : ledge.top - 24;
    const bottomY = bank ? bank.bottom : ledge.top;
    const fill = snowCtx.createLinearGradient(0, topY, 0, bottomY);
    fill.addColorStop(0, snowCapColor);
    fill.addColorStop(0.55, snowSoftColor);
    fill.addColorStop(1, snowBaseColor);
    snowCtx.fillStyle = fill;
    snowCtx.globalAlpha = 0.98;
    snowCtx.fill();

    snowCtx.beginPath();
    traceTop(top);
    snowCtx.strokeStyle = snowColor;
    snowCtx.globalAlpha = 0.32;
    snowCtx.lineWidth = 0.75;
    snowCtx.stroke();
    snowCtx.globalAlpha = 1;
  }

  function makeFlake(randomY: boolean): Flake {
    const radius = 0.7 + Math.random() * 1.9;
    const weight = radius / 2.6;
    const points = 5 + Math.floor(Math.random() * 4);
    const radii = Array.from(
      { length: points },
      () => 0.62 + Math.random() * 0.44,
    );
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -radius - Math.random() * 24,
      radius,
      speed: 10 + weight * 22 + Math.random() * 8,
      sway: 4 + Math.random() * 16,
      swaySpeed: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.28 + weight * 0.42 + Math.random() * 0.12,
      radii,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.1,
    };
  }

  function targetCount() {
    return Math.max(18, Math.min(58, Math.round((width * height) / 22000)));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = Math.round(width * dpr);
    snowCanvas.height = Math.round(height * dpr);
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = targetCount();
    while (flakes.length < count) flakes.push(makeFlake(true));
    if (flakes.length > count) flakes.length = count;
    for (const flake of flakes) {
      if (flake.x > width) flake.x = Math.random() * width;
    }
  }

  function readColor() {
    const styles = getComputedStyle(root);
    const value = styles.getPropertyValue("--snow").trim();
    if (value) snowColor = value;
    const cap = styles.getPropertyValue("--snow-cap").trim();
    if (cap) snowCapColor = cap;
    const soft = styles.getPropertyValue("--snow-soft").trim();
    if (soft) snowSoftColor = soft;
    const base = styles.getPropertyValue("--snow-base").trim();
    if (base) snowBaseColor = base;
  }

  function drawFlake(flake: Flake) {
    snowCtx.globalAlpha = flake.alpha;
    snowCtx.beginPath();
    const n = flake.radii.length;
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const angle = flake.rotation + (i / n) * Math.PI * 2;
      const r = flake.radius * flake.radii[i];
      pts.push([flake.x + Math.cos(angle) * r, flake.y + Math.sin(angle) * r]);
    }
    const first = pts[0];
    const last = pts[n - 1];
    snowCtx.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % n];
      snowCtx.quadraticCurveTo(
        p[0],
        p[1],
        (p[0] + q[0]) / 2,
        (p[1] + q[1]) / 2,
      );
    }
    snowCtx.closePath();
    snowCtx.fill();
  }

  function frame(time: number) {
    raf = 0;
    if (!isSnowing()) return;

    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    elapsed += dt;

    // Don't catch or pile up flakes while the page is scrolling; the moving
    // footer border would otherwise sweep through the snowfall and look odd.
    if (window.scrollY !== lastScrollY) {
      lastScrollY = window.scrollY;
      lastScrollAt = time;
    }
    const isScrolling = time - lastScrollAt < 160;

    snowCtx.clearRect(0, 0, width, height);
    snowCtx.fillStyle = snowColor;

    const ledge = getLedge();
    const bank = ledge ? getBank() : null;

    if (ledge && isScrolling) {
      // Clear fresh snow while the page moves so it never scrolls as a lumpy
      // layer across the footer; only the static snowbank travels with it.
      if (snowHeights.length) snowHeights.fill(0);
    } else if (ledge) {
      ensureAccumulation(ledge);
      const melt = MELT_RATE * dt;
      let maxHeight = 0;
      for (let i = 0; i < snowHeights.length; i++) {
        const next = Math.max(0, snowHeights[i] - melt);
        snowHeights[i] = next;
        if (next > maxHeight) maxHeight = next;
      }
      drawAccumulation(ledge, bank, maxHeight);
    }

    for (const flake of flakes) {
      flake.rotation += flake.spin * dt;
      flake.x +=
        (Math.sin(elapsed * flake.swaySpeed + flake.phase) * flake.sway - 4) *
        dt;
      flake.y += flake.speed * dt;

      if (ledge && flake.x >= ledge.left && flake.x <= ledge.right) {
        const surface =
          surfaceYAt(flake.x, ledge.top, bank) - accumulatedAt(flake.x, ledge);
        if (flake.y + flake.radius >= surface) {
          depositSnow(flake.x, flake.radius, ledge);
          Object.assign(flake, makeFlake(false));
          continue;
        }
      }

      if (flake.y - flake.radius > height + 4) {
        Object.assign(flake, makeFlake(false));
      } else if (flake.x < -flake.radius * 2) {
        flake.x = width + flake.radius * 2;
      } else if (flake.x > width + flake.radius * 2) {
        flake.x = -flake.radius * 2;
      }

      drawFlake(flake);
    }

    snowCtx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf || reducedMotion.matches || document.hidden) return;
    resize();
    readColor();
    lastTime = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    snowCtx.clearRect(0, 0, width, height);
  }

  function scheduleSeasonCheck(now: Date) {
    window.clearTimeout(seasonTimer);
    const delay = Math.min(
      Math.max(msUntilSeasonChange(now), 1000),
      MAX_SEASON_TIMER,
    );
    seasonTimer = window.setTimeout(syncSeason, delay);
  }

  function syncSeason() {
    const now = new Date();
    const active = isWinterSeason(now);
    if (active) {
      root.setAttribute(SEASON_ATTR, WINTER);
    } else {
      root.removeAttribute(SEASON_ATTR);
    }
    snowCanvas.hidden = !active || reducedMotion.matches;
    if (active && !reducedMotion.matches) start();
    else stop();
    scheduleSeasonCheck(now);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    syncSeason();
  });
  window.addEventListener("pageshow", syncSeason);
  window.addEventListener("resize", resize);
  reducedMotion.addEventListener("change", syncSeason);
  darkScheme.addEventListener("change", readColor);

  new MutationObserver(readColor).observe(root, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  syncSeason();
}
