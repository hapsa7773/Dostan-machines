"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { STRIPE_COLOR, createStrips, stripCount } from "@/lib/stripes";

function prefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function formatPct(value) {
  return String(Math.floor(value)).padStart(2, "0");
}

// The counter is genuine: it is the share of the hero's critical assets
// (see Hero.jsx) that are ready (`loaded / total`), eased towards that
// value so it counts rather than jumps — the eased value only ever chases
// the real one, never runs ahead of it. 100 appears only when every
// critical asset is ready, and the loader leaves only once `ready` is
// true as well.
//
// Counting starts at 00 only once the counter itself appears in the
// entrance, so it's always seen from 0 — assets that loaded before then
// are caught up by the count instead of being skipped over.
//
// The count runs in stages: it pauses briefly at each of COUNT_STOPS before
// carrying on (0 → 45, hold, → 85, hold, → 100). A stop is only reached
// once real progress gets there, so the pauses add a beat, never a fake
// number.
const COUNT_DURATION = 0.5;
// A big catch-up (say 0 → 100 when the frames are already cached) is
// stretched to up to this long, so it still reads as counting, not a jump.
const COUNT_FULL_RANGE_DURATION = 1.2;
const COUNT_STOPS = [45, 85, 100];
const COUNT_PAUSE = 0.5;

// Exit strips: same curve and wave spread as the page transition's reveal;
// the red layer trails the ink one by EXIT_RED_LAG seconds.
const EXIT_STRIPS = { scaleY: 0, duration: 0.8, spread: 0.4, ease: "expo.inOut", force3D: true };
const EXIT_RED_LAG = 0.14;
// onReveal fires this long after the red strips start to lift (seconds).
const REVEAL_AFTER_RED = 0.2;
const LOADER_GLOW = "radial-gradient(ellipse at center, rgba(245,245,243,0.05) 0%, transparent 65%)";

const WORDMARK = "DOSTAN MACHINES";

export default function HeroLoader({ loaded, total, ready, error, failed, onRetry, onReveal, onExitComplete }) {
  const rootRef = useRef(null);
  const brandRef = useRef(null);
  const logoRef = useRef(null);
  const counterRef = useRef(null);
  const statusRef = useRef(null);
  const barTrackRef = useRef(null);
  const barFillRef = useRef(null);
  // Holds the exit strips (built on exit only).
  const stripsRef = useRef(null);
  const displayValueRef = useRef({ value: 0 });
  const countTweenRef = useRef(null);
  // Real progress (0–100) and the staged count's "carry on" hook.
  const targetRef = useRef(0);
  const advanceCountRef = useRef(null);
  const reachedFullRef = useRef(false);
  const readyRef = useRef(ready);
  const hasExitedRef = useRef(false);
  const [displayText, setDisplayText] = useState(formatPct(0));
  // False until the counter has appeared in the entrance (reduced motion:
  // it's there from the start); the count holds at 00 until then.
  const [counting, setCounting] = useState(() => prefersReducedMotion());

  const target = total > 0 ? (loaded / total) * 100 : 0;

  // Entrance, once: the logo settles in, the wordmark's letters rise out of
  // their mask on a short stagger, then the progress line draws out from
  // the centre and the counter fades up.
  // No run-once guard: if the effect re-runs (React Strict Mode), the
  // cleanup's ctx.revert() resets everything and the entrance replays.
  useEffect(() => {
    const ctx = gsap.context(() => {
      const wordmark = brandRef.current.querySelector("[data-wordmark]");
      const letters = wordmark.querySelectorAll("[data-letter]");
      if (prefersReducedMotion()) {
        gsap.set([logoRef.current, wordmark, counterRef.current, barTrackRef.current], {
          autoAlpha: 1,
        });
        return;
      }
      gsap
        .timeline()
        .set(wordmark, { autoAlpha: 1 })
        .set(letters, { yPercent: 110 })
        .fromTo(
          logoRef.current,
          { autoAlpha: 0, scale: 0.92 },
          { autoAlpha: 1, scale: 1, duration: 0.8, ease: "power3.out" }
        )
        .fromTo(
          letters,
          { yPercent: 110 },
          { yPercent: 0, duration: 0.8, ease: "power4.out", stagger: 0.025 },
          "-=0.55"
        )
        .fromTo(
          barTrackRef.current,
          { autoAlpha: 1, scaleX: 0 },
          { scaleX: 1, duration: 0.7, ease: "expo.out" },
          "-=0.5"
        )
        .fromTo(
          counterRef.current,
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" },
          "<"
        )
        // The count begins from 00 as the counter rises into view.
        .add(() => setCounting(true), "<");
    }, rootRef);

    return () => ctx.revert();
  }, []);

  // The frame-count line fades in with the counter.
  useEffect(() => {
    const el = statusRef.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      gsap.set(el, { autoAlpha: 1 });
      return;
    }
    const tween = gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, delay: 1.1 });
    return () => tween.revert();
  }, []);

  // Exit: the content lifts away, then the whole screen wipes upward like a
  // curtain, uncovering the page beneath.
  function finalizeExit() {
    if (hasExitedRef.current) return;
    hasExitedRef.current = true;

    if (prefersReducedMotion()) {
      onReveal?.();
      onExitComplete?.();
      return;
    }

    // The loader leaves in the page transition's language: once its content
    // has lifted away, the ink background splits into horizontal strips that
    // collapse into their top edges in a wave rising from the bottom — and
    // close behind them, a layer of solid brand-red strips does the same,
    // so a red edge runs up the screen before the hero is uncovered.
    const root = rootRef.current;
    const count = stripCount(root.clientHeight || window.innerHeight);
    const red = createStrips(count, { color: STRIPE_COLOR });
    // The ink strips carry the loader's own background (the faint centre
    // glow over ink), sliced the same way, so the split is invisible.
    const ink = createStrips(count, { image: LOADER_GLOW, color: "#111315" });
    const tl = gsap.timeline({ onComplete: () => onExitComplete?.() });
    tl.to([brandRef.current, counterRef.current], {
      autoAlpha: 0,
      y: -16,
      duration: 0.45,
      ease: "power2.in",
      stagger: 0.05,
    })
      .add(() => {
        // Swap the solid background for the strips in a single frame: the
        // ink strips cover exactly what the background did.
        stripsRef.current.replaceChildren(...red, ...ink);
        root.style.background = "transparent";
      }, "-=0.25")
      .set([...red, ...ink], { transformOrigin: "50% 0%", force3D: true, willChange: "transform" })
      .to(ink, { ...EXIT_STRIPS, stagger: { amount: EXIT_STRIPS.spread, from: "end" } })
      .to(red, { ...EXIT_STRIPS, stagger: { amount: EXIT_STRIPS.spread, from: "end" } }, `<${EXIT_RED_LAG}`)
      // The wave opens from the bottom, so the page's lower part shows first:
      // let the hero start its entrance as the red strips begin to lift,
      // rather than waiting for the whole wipe to finish.
      .add(() => onReveal?.(), `<${REVEAL_AFTER_RED}`);
  }

  function render(v) {
    setDisplayText(formatPct(v));
    if (barFillRef.current) gsap.set(barFillRef.current, { scaleX: v / 100 });
  }

  function onCountSettled() {
    if (displayValueRef.current.value < 100) return;
    reachedFullRef.current = true;
    if (readyRef.current) finalizeExit();
  }

  // Latest real progress, for the staged count below.
  useEffect(() => {
    targetRef.current = target;
    advanceCountRef.current?.();
  }, [target]);

  // Once the counter is showing: count towards the real progress, but never
  // past the next stop; on reaching a stop, hold for COUNT_PAUSE, then move
  // on to the next one.
  useEffect(() => {
    if (!counting) return;
    const reduced = prefersReducedMotion();
    let stop = 0;
    let hold = null;

    function arrived() {
      if (displayValueRef.current.value < COUNT_STOPS[stop]) return; // wait for real progress
      if (stop === COUNT_STOPS.length - 1) {
        onCountSettled();
        return;
      }
      hold = gsap.delayedCall(reduced ? 0 : COUNT_PAUSE, () => {
        hold = null;
        stop += 1;
        advance();
      });
    }

    function advance() {
      if (hold) return; // pausing at a stop
      const from = displayValueRef.current.value;
      const to = Math.min(targetRef.current, COUNT_STOPS[stop]);
      if (to <= from) {
        arrived();
        return;
      }
      countTweenRef.current?.kill();
      countTweenRef.current = gsap.to(displayValueRef.current, {
        value: to,
        // Reduced motion: no count-up, the number just changes.
        duration: reduced ? 0 : Math.max(COUNT_DURATION, ((to - from) / 100) * COUNT_FULL_RANGE_DURATION),
        ease: "power2.out",
        onUpdate: () => render(displayValueRef.current.value),
        onComplete: arrived,
      });
    }

    advanceCountRef.current = advance;
    advance();
    return () => {
      advanceCountRef.current = null;
      hold?.kill();
      countTweenRef.current?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counting]);

  // Leave once the hero is ready and the counter has shown 100.
  useEffect(() => {
    readyRef.current = ready;
    if (ready && reachedFullRef.current) finalizeExit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => () => countTweenRef.current?.kill(), []);

  const wordmark = (
    <p
      data-wordmark
      className="invisible mt-7 flex overflow-hidden pl-[0.5em] text-[0.7rem] font-medium tracking-[0.5em] text-surface/85 sm:text-xs">
      {Array.from(WORDMARK).map((char, i) => (
        <span key={i} data-letter className="inline-block">
          {char === " " ? " " : char}
        </span>
      ))}
    </p>
  );

  // Progress line: the track draws in on entrance; the red fill tracks the
  // counter. Below it — only if frames could not be loaded after every
  // retry — what failed and a way to try again.
  const progressLine = (
    <>
      <div ref={barTrackRef} data-progress-line className="invisible mt-6 h-px w-40 overflow-hidden bg-surface/15 sm:w-48">
        <div
          ref={barFillRef}
          className="h-full w-full origin-left bg-accent"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
      <div
        ref={statusRef}
        className="invisible mt-5 flex flex-col items-center gap-1.5 text-center font-mono text-[0.6rem] uppercase leading-none tracking-[0.3em] text-surface/45 sm:text-[0.65rem]"
      >
        {error ? (
          <div role="alert" className="flex flex-col items-center gap-3">
            <span className="text-surface/80">
              {failed} {failed === 1 ? "frame" : "frames"} could not load
            </span>
            <button
              type="button"
              onClick={onRetry}
              className="pointer-events-auto cursor-pointer border border-surface/25 px-4 py-2.5 uppercase tracking-[0.3em] text-surface transition-colors duration-300 hover:border-accent hover:bg-accent focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Retry
            </button>
          </div>
        ) : null}
      </div>
    </>
  );

  const counter = (
    <div
      ref={counterRef}
      data-counter
      className="invisible absolute bottom-6 right-8 flex items-start font-light leading-none text-surface tabular-nums sm:bottom-8 sm:right-10"
      style={{ fontSize: "clamp(3.5rem, 7vw, 6.5rem)" }}
    >
      {displayText}
      <span className="ml-1 mt-[0.35em] text-[0.3em] font-normal text-accent">%</span>
    </div>
  );

  return (
    <div
      ref={rootRef}
      aria-hidden={error ? undefined : "true"}
      className="fixed inset-0 z-[70] bg-ink bg-[radial-gradient(ellipse_at_center,rgba(245,245,243,0.05)_0%,transparent_65%)]"
    >
      <div ref={stripsRef} className="absolute inset-0 overflow-hidden" />
      <div
        ref={brandRef}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
      >
        <Image
          ref={logoRef}
          src="/logos/logo-01.svg"
          alt=""
          width={80}
          height={77}
          priority
          className="invisible h-16 w-auto sm:h-20"
        />
        {wordmark}
        {progressLine}
      </div>

      {counter}
    </div>
  );
}
