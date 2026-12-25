// [NEW YEAR] New Year countdown, midnight takeover and Jan 1 greeting (local time).
// Shown Dec 31 6 PM to Jan 1 6 PM only. Checklist: src/layouts/Layout.astro ([NEW YEAR] block).
import {
  formatCountdown,
  getNewYear,
  getNewYearMode,
  getNewYearWindow,
  msUntilMidnight,
} from "@utils/newyear";
import { playFireworks, type ShowHandle } from "./fireworks";
import { createNewYearSound } from "./newyear-sound";
import {
  FLIP_SECONDS,
  FLIP_START,
  GREETING_OUTRO_START,
  OUTRO_SECONDS,
  OUTRO_START,
  SKY_IN_SECONDS,
  SKY_IN_START,
  WISH_AT,
  YEAR_AT,
  YEAR_IN_SECONDS,
} from "./newyear-timeline";

const SKY_IN_MS = -SKY_IN_START * 1000;
const FINAL_COUNT = 10;
const DISMISS_SECONDS = 0.6;
/** Wheel and scroll cannot dismiss a stage until it has been open this long. */
const SCROLL_GRACE_MS = 600;
/** Fine enough that each number lands within a frame of its second. */
const DIRECTOR_TICK = 16;
const GREETING_ENTRY_MS = 700;
const STILL_ENTRY_MS = 600;
const STILL_HOLD = 7;
/** Sound after a finished show: its last echo rings out past the picture, then silence. */
const SOUND_TAIL_SECONDS = 1;
/** Each count settles in, holds for most of its second, then leaves before the next. */
const COUNT_IN_MS = 320;
const COUNT_HOLD_MS = 560;
const COUNT_OUT_MS = 850;
/** The 2 holds for the whole last second, then the year takes its place. */
const SECOND_MS = 1000;
const YEAR_IN_MS = YEAR_IN_SECONDS * 1000;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";

type StageKind = "countdown" | "greeting" | "still";

export function initNewYear() {
  const stripEl = document.getElementById("new-year");
  const stageEl = document.getElementById("new-year-stage");
  const clockEl = stripEl?.querySelector<HTMLElement>("[data-nye-clock]");
  const canvasEl = stageEl?.querySelector<HTMLCanvasElement>("canvas");
  const countEl = stageEl?.querySelector<HTMLElement>("[data-nye-count]");
  const wordsEl = stageEl?.querySelector<HTMLElement>("[data-nye-words]");
  const yearEl = stageEl?.querySelector<HTMLElement>("[data-nye-big]");
  const digitsEl = stageEl?.querySelector<HTMLElement>("[data-nye-digits]");
  const wishEl = stageEl?.querySelector<HTMLElement>("[data-nye-wish]");
  const liveEl = document.querySelector<HTMLElement>("[data-nye-live]");
  if (
    !stripEl ||
    !stageEl ||
    !clockEl ||
    !canvasEl ||
    !countEl ||
    !wordsEl ||
    !yearEl ||
    !digitsEl ||
    !wishEl ||
    !liveEl
  ) {
    return;
  }
  const strip: HTMLElement = stripEl;
  const stage: HTMLElement = stageEl;
  const clock: HTMLElement = clockEl;
  const canvas: HTMLCanvasElement = canvasEl;
  const count: HTMLElement = countEl;
  const words: HTMLElement = wordsEl;
  const year: HTMLElement = yearEl;
  const digits: HTMLElement = digitsEl;
  const wish: HTMLElement = wishEl;
  const live: HTMLElement = liveEl;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const soundButtons =
    document.querySelectorAll<HTMLButtonElement>("[data-nye-sound]");
  const replayButton =
    strip.querySelector<HTMLButtonElement>("[data-nye-replay]");
  const sound = createNewYearSound(syncSoundButtons);

  let timer = 0;
  let director = 0;
  let celebrated = false;
  let dismissed = false;
  let stageKind: StageKind | "" = "";
  let open = false;
  let closing = false;
  let zeroMs = 0;
  let openedAt = 0;
  let beat = false;
  let yearIn = false;
  let wished = false;
  let outro = false;
  let lastCount = 0;
  let show: ShowHandle | null = null;

  const now = () => Date.now();
  /** Seconds from the show's zero: negative before midnight. */
  const showClock = () => (now() - zeroMs) / 1000;

  function syncSoundButtons() {
    const on = sound.isAudible();
    const label = on ? "Mute sound" : "Turn on sound";
    for (const button of soundButtons) {
      button.toggleAttribute("data-on", on);
      button.setAttribute("aria-label", label);
      button.title = `${label} (M)`;
      const text = button.querySelector("[data-nye-sound-label]");
      if (text) text.textContent = label;
    }
  }

  function hasCelebrated(yearNumber: number) {
    if (celebrated) return true;
    try {
      return localStorage.getItem("nye-celebrated") === String(yearNumber);
    } catch {
      return false;
    }
  }

  function markCelebrated(yearNumber: number) {
    celebrated = true;
    try {
      localStorage.setItem("nye-celebrated", String(yearNumber));
    } catch {
      // Storage can be unavailable; the in-memory flag still holds.
    }
  }

  const FIELD = "input, textarea, select, [contenteditable]";
  function isTyping() {
    return Boolean(document.activeElement?.matches(FIELD));
  }

  function setDigits(text: string) {
    digits.replaceChildren(
      ...[...text].map((digit, i) => {
        const cell = document.createElement("span");
        const reel = document.createElement("span");
        // The light's offset: each digit shows its own slice of one gradient.
        cell.style.setProperty("--i", String(i));
        cell.className = "nye-digit";
        reel.className = "nye-reel";
        reel.textContent = digit;
        cell.append(reel);
        return cell;
      }),
    );
  }

  /**
   * Rolls only the digits that change, 2026 → 2027 like an odometer. `elapsed` is
   * where the clock is against the roll's start, in ms, so a late start lands right.
   */
  function rollDigits(from: string, to: string, elapsed: number) {
    digits.replaceChildren(
      ...[...to].map((digit, i) => {
        const cell = document.createElement("span");
        const reel = document.createElement("span");
        cell.style.setProperty("--i", String(i));
        cell.className = "nye-digit";
        reel.className = "nye-reel";
        const duration = FLIP_SECONDS * 1000;
        if (from[i] === digit || elapsed >= duration) {
          reel.textContent = digit;
        } else {
          for (const value of [from[i], digit]) {
            const face = document.createElement("span");
            face.textContent = value;
            reel.append(face);
          }
          const roll = reel.animate(
            { transform: ["translateY(0)", "translateY(-50%)"] },
            {
              duration,
              delay: Math.max(0, -elapsed),
              easing: EASE_IN_OUT,
              fill: "both",
            },
          );
          if (elapsed > 0) roll.currentTime = elapsed;
        }
        cell.append(reel);
        return cell;
      }),
    );
  }

  /**
   * The old year fades in at the centre from YEAR_AT, after the 2 has gone. `t` is
   * the show clock, so a page that arrives part way through starts the fade there.
   */
  function fadeYearIn(t: number) {
    year.getAnimations().forEach((animation) => animation.cancel());
    const elapsed = (t - YEAR_AT) * 1000;
    if (elapsed >= YEAR_IN_MS) return;
    const fade = year.animate(
      { opacity: [0, 0.86] },
      { duration: YEAR_IN_MS, easing: EASE_OUT },
    );
    fade.currentTime = Math.max(0, elapsed);
  }

  /**
   * Each number arrives on its own tick, settles in and holds for most of its
   * second. `t` is the show clock (negative before zero), so a late start joins
   * the number's animation where it should be.
   */
  function showCount(value: number, t: number) {
    count.hidden = false;
    count.textContent = String(value);
    count.getAnimations().forEach((animation) => animation.cancel());
    // The 2 holds its whole second and is cut when the year arrives, so it never fades out.
    const beforeYear = value === 2;
    const total = beforeYear ? SECOND_MS : COUNT_OUT_MS;
    const settle = COUNT_IN_MS / total;
    const frames: Keyframe[] = [
      { opacity: 0, transform: "scale(0.97)", easing: EASE_OUT },
      { opacity: 1, transform: "scale(1)", offset: settle },
    ];
    if (!beforeYear) {
      frames.push(
        { opacity: 1, transform: "scale(1)", offset: COUNT_HOLD_MS / total },
        { opacity: 0, transform: "scale(1)", offset: 1 },
      );
    }
    const animation = count.animate(frames, {
      duration: total,
      fill: "forwards",
    });
    // This number's tick was at show time -value, so start where the clock is in it.
    animation.currentTime = Math.max(0, (t + value) * 1000);
  }

  /**
   * At YEAR_AT the 2 is cut and the old year fades in, so the two never share the
   * screen. A page arriving later starts the fade part way through.
   */
  function enterYear(t: number) {
    yearIn = true;
    count.getAnimations().forEach((animation) => animation.cancel());
    count.hidden = true;
    year.dataset.state = "old";
    fadeYearIn(t);
  }

  /** At zero the old year rolls to the new one. A page arriving part way through starts the roll part way. */
  function enterMidnight(t: number) {
    beat = true;
    const next = new Date(zeroMs).getFullYear();
    const elapsed = (t - FLIP_START) * 1000;
    year.dataset.state = elapsed >= FLIP_SECONDS * 1000 ? "new" : "old";
    rollDigits(String(next - 1), String(next), elapsed);
  }

  function direct() {
    if (!open) return;
    const t = showClock();
    if (stageKind === "countdown") {
      if (t < YEAR_AT) {
        const seconds = Math.ceil(-t - 0.001);
        // Zero is the year's moment, not a count: the 1 is never shown.
        if (seconds >= 2 && seconds <= FINAL_COUNT && seconds !== lastCount) {
          lastCount = seconds;
          showCount(seconds, t);
        }
      } else if (!yearIn) {
        enterYear(t);
      }
      if (t >= FLIP_START && !beat) {
        enterMidnight(t);
      } else if (
        beat &&
        year.dataset.state !== "new" &&
        t >= FLIP_START + FLIP_SECONDS
      ) {
        // The year brightens once the flip has landed. The roll's reels are swapped for
        // plain digits, so the light can sit on the text without a moving transform.
        year.dataset.state = "new";
        setDigits(String(new Date(zeroMs).getFullYear()));
      }
    }
    if (!wished && t >= WISH_AT) {
      wished = true;
      wish.dataset.shown = "";
      stage.dataset.band = "";
    }
    const cutAt =
      stageKind === "greeting"
        ? GREETING_OUTRO_START
        : stageKind === "countdown"
          ? beat
            ? OUTRO_START
            : Infinity
          : STILL_HOLD;
    if (!outro && t >= cutAt) {
      outro = true;
      closeStage(OUTRO_SECONDS, false);
    }
  }

  function openStage(
    kind: StageKind,
    zero: number,
    entryMs: number,
    yearNumber: number,
  ) {
    show?.stop();
    show = null;
    stage.getAnimations().forEach((animation) => animation.cancel());
    words.getAnimations().forEach((animation) => animation.cancel());
    count.getAnimations().forEach((animation) => animation.cancel());
    year.getAnimations().forEach((animation) => animation.cancel());
    window.clearInterval(director);

    stageKind = kind;
    open = true;
    closing = false;
    openedAt = performance.now();
    zeroMs = zero;
    beat = false;
    yearIn = false;
    wished = false;
    outro = false;
    lastCount = 0;
    stage.dataset.mode = kind;
    stage.style.pointerEvents = "";
    words.style.opacity = "";
    stage.hidden = false;
    watchScroll(true);
    count.hidden = true;
    canvas.hidden = kind === "still";

    // The countdown's wish arrives as the year lands; the other scenes show it at once.
    // Clearing and re-reading the layout lets a replay restart the letters.
    wish.removeAttribute("data-shown");
    stage.removeAttribute("data-band");
    void wish.offsetWidth;
    wished = kind !== "countdown";
    if (wished) {
      wish.dataset.shown = "";
      if (kind !== "still") stage.dataset.band = "";
    }
    if (kind === "countdown") {
      // The year waits, hidden, until YEAR_AT; the count has the stage to itself.
      setDigits(String(yearNumber - 1));
      year.dataset.state = "pre";
    } else {
      setDigits(String(yearNumber));
      year.dataset.state = "new";
    }

    if (kind !== "still") {
      // Most shells die on their own; the rest fade with the page.
      show = playFireworks(canvas, {
        show: kind === "greeting" ? "salute" : "finale",
        sound,
        clock: showClock,
      });
      show.endAt(kind === "greeting" ? GREETING_OUTRO_START : OUTRO_START);
    }
    stage.animate({ opacity: [0, 1] }, { duration: entryMs, easing: EASE_OUT });
    director = window.setInterval(direct, DIRECTOR_TICK);
    direct();
  }

  /**
   * One quick fade of the whole stage: sky, words and wish leave together. No new
   * shell opens from here on, and the page is clickable as soon as the fade starts.
   */
  function closeStage(seconds: number, early: boolean) {
    if (!open) return;
    open = false;
    closing = true;
    watchScroll(false);
    window.clearInterval(director);
    show?.endAt(showClock());
    sound.fadeOut(early ? seconds : SOUND_TAIL_SECONDS);
    // The page is usable as soon as the sky starts to lift.
    window.setTimeout(() => {
      if (closing) stage.style.pointerEvents = "none";
    }, 0);
    const fade = stage.animate(
      { opacity: [1, 0] },
      { duration: seconds * 1000, fill: "forwards", easing: "ease-out" },
    );
    fade.onfinish = () => hideStage();
  }

  function hideStage() {
    window.clearInterval(director);
    show?.stop();
    show = null;
    open = false;
    closing = false;
    watchScroll(false);
    stageKind = "";
    stage.getAnimations().forEach((animation) => animation.cancel());
    words.getAnimations().forEach((animation) => animation.cancel());
    count.getAnimations().forEach((animation) => animation.cancel());
    stage.style.pointerEvents = "";
    words.style.opacity = "";
    stage.hidden = true;
    count.hidden = true;
    wish.removeAttribute("data-shown");
    stage.removeAttribute("data-band");
    digits.replaceChildren();
  }

  /** Wheel and scroll listeners exist only while a stage is open. */
  function onWheel(event: WheelEvent) {
    // Non-passive so the midnight show can hold the page still while it runs.
    if (open && stageKind === "countdown") event.preventDefault();
    dismiss("scroll");
  }

  function onScroll() {
    dismiss("scroll");
  }

  function watchScroll(on: boolean) {
    if (on) {
      window.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("scroll", onScroll, { passive: true });
    } else {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
    }
  }

  function onKey(event: KeyboardEvent) {
    if (event.key === "Escape") {
      dismiss("key");
      return;
    }
    // M toggles the sound, exactly like the speaker button, and never closes the show.
    if (event.key.toLowerCase() !== "m") return;
    if (strip.hidden || event.repeat || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as Element | null;
    if (target?.closest?.(FIELD) || isTyping()) return;
    void sound.setEnabled(!sound.isAudible());
  }

  function onVisibility() {
    if (document.hidden) {
      sound.fadeOut(0.3);
    } else {
      sound.wake();
      tick();
    }
  }

  function onPageShow(event: PageTransitionEvent) {
    if (event.persisted) {
      sound.wake();
      tick();
    }
  }

  /**
   * Browsers block audio until the visitor interacts, so any click or key press
   * readies it. The sound buttons handle their own click. Also Escape and the
   * tab listeners. Attached only on the first tick inside Dec 31 or Jan 1, so the
   * rest of the year runs nothing at all (the gate in NewYear.astro does not load this file).
   */
  let armed = false;
  function arm() {
    if (armed) return;
    armed = true;
    document.addEventListener("click", unlockSound, true);
    document.addEventListener("keydown", unlockSound, true);
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
  }

  /**
   * Click and Escape dismiss any stage. Wheel and scroll dismiss only the greeting
   * and the still card, and only once they have been open a moment, so trackpad
   * momentum from before the stage opened cannot cancel the midnight show.
   */
  function dismiss(by: "pointer" | "key" | "scroll") {
    if (!open || closing) return;
    if (by === "scroll") {
      if (stageKind === "countdown") return;
      if (performance.now() - openedAt < SCROLL_GRACE_MS) return;
    }
    dismissed = true;
    closeStage(DISMISS_SECONDS, true);
  }

  function celebrate(yearNumber: number, atMidnight: boolean) {
    markCelebrated(yearNumber);
    if (dismissed) return;
    const quiet = reducedMotion.matches;
    live.textContent = `Happy New Year ${yearNumber}`;
    // A countdown already running carries the midnight beat by itself.
    if (open) return;
    if (quiet) {
      openStage("still", now(), STILL_ENTRY_MS, yearNumber);
    } else if (atMidnight) {
      openStage(
        "countdown",
        new Date(yearNumber, 0, 1).getTime(),
        SKY_IN_SECONDS * 1000,
        yearNumber,
      );
    } else {
      openStage("greeting", now(), GREETING_ENTRY_MS, yearNumber);
    }
  }

  function render(current: Date): string | null {
    const eve = getNewYearMode(current);
    const crossed = strip.dataset.mode === "eve" && eve === "day";
    strip.hidden = !eve;
    if (!eve) return eve;
    arm();

    const yearNumber = getNewYear(current);
    strip.dataset.mode = eve;
    for (const el of strip.querySelectorAll("[data-nye-year]")) {
      el.textContent = String(yearNumber);
    }

    if (eve === "eve") {
      const left = msUntilMidnight(current);
      clock.textContent = formatCountdown(left);
      const canTakeOver =
        open || (!isTyping() && !dismissed && !document.hidden);
      if (left <= SKY_IN_MS && canTakeOver) {
        if (!document.hidden) sound.playCountdown(left, reducedMotion.matches);
        if (!reducedMotion.matches && !open) {
          openStage(
            "countdown",
            new Date(yearNumber, 0, 1).getTime(),
            SKY_IN_SECONDS * 1000,
            yearNumber,
          );
        }
      }
      return eve;
    }

    if (!document.hidden && !hasCelebrated(yearNumber)) {
      // A tab that slept through midnight gets the short greeting instead.
      const justNow =
        crossed &&
        current.getTime() - new Date(yearNumber, 0, 1).getTime() < 3000;
      celebrate(yearNumber, justNow);
    }
    return eve;
  }

  function tick() {
    window.clearTimeout(timer);
    const current = new Date(now());
    const eve = render(current);
    if (!eve) {
      // Outside the window nothing is scheduled; a show still playing is followed to its end.
      if (open) timer = window.setTimeout(tick, 1000);
      return;
    }
    let delay: number;
    if (eve === "eve") {
      // Land just past each whole second so the count never skips or doubles.
      delay = 1005 - (current.getTime() % 1000);
      const left = msUntilMidnight(current);
      // Wake for the sky in time, so its first frame lands before the first ten.
      if (left > SKY_IN_MS) delay = Math.min(delay, left - SKY_IN_MS + 5);
    } else {
      // Jan 1: nothing changes until the window closes, so wake once for that.
      delay = getNewYearWindow(current).end - current.getTime() + 5;
    }
    timer = window.setTimeout(tick, Math.max(1, delay));
  }

  for (const button of soundButtons) {
    button.addEventListener("click", () => {
      void sound.setEnabled(!sound.isAudible());
    });
  }
  replayButton?.addEventListener("click", () => {
    sound.wake();
    void sound.unlock();
    const yearNumber = getNewYear(new Date(now()));
    if (reducedMotion.matches) {
      openStage("still", now(), STILL_ENTRY_MS, yearNumber);
    } else {
      openStage("greeting", now(), GREETING_ENTRY_MS, yearNumber);
    }
  });

  function unlockSound(event: Event) {
    // M decides for itself (onKey), so a first M press cannot unlock and then toggle the sound off.
    if (event instanceof KeyboardEvent && event.key.toLowerCase() === "m")
      return;
    const target = event.target as Element | null;
    if (strip.hidden || target?.closest?.("[data-nye-sound]")) return;
    if (!sound.isAudible()) void sound.unlock();
  }
  // Succeeds straight away where the browser already trusts the site.
  if (!strip.hidden) void sound.unlock();

  stage.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (target?.closest?.("[data-nye-sound]")) return;
    dismiss("pointer");
  });

  tick();
}
