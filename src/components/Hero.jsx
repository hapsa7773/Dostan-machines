"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import HeroLoader from "./HeroLoader";
import {
  FRAME_COUNT,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  framePath,
  getNearestFrame,
  getServerSnapshot,
  getSnapshot,
  onFrameReady,
  retryFailed,
  setFocus,
  subscribe,
  warmFrames,
} from "@/lib/heroFrames";

// Loading lives in lib/heroFrames. This component only plays the sequence:
// the scroll animation is created once the critical frames (the opening
// stretch plus keyframes across the whole sequence) are downloaded and
// decoded, the first frame is painted, and only then is the loader
// released. The rest keep loading in the background: until a frame
// arrives, the nearest loaded one stands in for it, and the canvas is
// redrawn the moment the right one lands.

// Canvas backing-store resolution cap — enough for the 1920×1080 frames to
// stay sharp on high-DPI screens without oversizing the canvas beyond them.
const MAX_DPR = 2;
// The frame sequence finishes at this share of the pinned scroll range, so
// the hero never releases into the next section before the animation has
// played out. The handoff (all scrubbed, so it moves only with the scroll —
// no timed delays):
// - settle: for the rest of the pin the final frame drifts into a slow
//   push-in instead of freezing;
// - blend: a layer in the next section's background colour (surface) fades
//   over the hero across the release — it's mostly there (~80%) as the pin
//   lets go, so the hero starts scrolling away without waiting on a fully
//   white screen, and finishes fading on its way out. The next heading's
//   line reveal (TextReveal) picks up as it enters.
const SEQUENCE_END = 0.9;
const SETTLE_SCALE = 1.04;
// Blend range, in viewport heights relative to the pin's release.
const BLEND_BEFORE_RELEASE = 0.6;
const BLEND_AFTER_RELEASE = 0.3;
// Frames track the scroll position exactly (no extra scrub lag), which is
// what guarantees the last frame is showing before the hero releases, even
// on a fast flick. Motion stays smooth: Lenis already eases wheel scrolling
// on desktop, and touch scrolling has its own momentum on phones.
const SCRUB_SMOOTHING = true;
// Frames ahead (in the scroll direction) kept decoded during playback.
const WARM_AHEAD = 8;

const noopSubscribe = () => () => {};
const clampIndex = (i) => Math.max(0, Math.min(FRAME_COUNT - 1, Math.floor(i) || 0));

// Blocks every way of scrolling (wheel, touch, keys, scrollbar) while the
// loader is up — the hero isn't pinned yet, so any scroll would run past it.
function lockScroll() {
  const block = (e) => {
    e.preventDefault();
    e.stopPropagation(); // keeps Lenis (listening on window) from seeing it
  };
  const keys = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
  const blockKeys = (e) => {
    if (keys.has(e.key)) block(e);
  };
  const opts = { capture: true, passive: false };
  window.addEventListener("wheel", block, opts);
  window.addEventListener("touchmove", block, opts);
  window.addEventListener("keydown", blockKeys, opts);
  const html = document.documentElement;
  const prevOverflow = html.style.overflow;
  html.style.overflow = "hidden";
  return () => {
    window.removeEventListener("wheel", block, opts);
    window.removeEventListener("touchmove", block, opts);
    window.removeEventListener("keydown", blockKeys, opts);
    html.style.overflow = prevOverflow;
  };
}

export default function Hero() {
  const canvasRef = useRef(null);
  const parentRef = useRef(null);
  const pinRef = useRef(null);
  const blendRef = useRef(null);
  const frames = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // Set once the scroll animation exists and the first frame is on screen.
  const [sequenceReady, setSequenceReady] = useState(false);
  // True only while this render is part of the initial page load (server
  // render + hydration); false when Hero mounts after a client-side
  // navigation, e.g. clicking the navbar logo. The loader belongs to the
  // first site load only: arriving at Home from another page always goes
  // straight to the hero, even if no frames are loaded yet (the visitor
  // landed elsewhere first) — they then stream in behind the live hero.
  const isInitialLoad = useSyncExternalStore(
    noopSubscribe,
    () => false,
    () => true
  );
  const [showLoader, setShowLoader] = useState(isInitialLoad);
  // With the loader: play once the critical frames are in. Without it: play
  // from the start, so the hero is pinned and scrollable straight away.
  const canPlay = frames.criticalReady || !showLoader;

  // Emits a <link rel="preload" as="image" fetchpriority="high"> into the
  // document <head> during the server render itself, so the browser's HTML
  // preload scanner starts fetching frame 0 immediately — the frame store's
  // own request for the same URL is then served from it.
  preload(framePath(0), { as: "image", fetchPriority: "high" });

  // Nothing scrolls until the loader is gone.
  useEffect(() => {
    if (!showLoader) return;
    return lockScroll();
  }, [showLoader]);

  // Playback: see canPlay above.
  useEffect(() => {
    if (!canPlay) return;
    gsap.registerPlugin(ScrollTrigger);
    // Phones fire resize events whenever the address bar shows or hides
    // while scrolling; refreshing ScrollTrigger on those would make the
    // pinned hero jump. Real orientation/width changes still refresh.
    ScrollTrigger.config({ ignoreMobileResize: true });

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const frameState = { currentIndex: 0 };
    // The frame the scroll position calls for, and the one actually on the
    // canvas (they differ while the wanted frame is still loading).
    let wantedIndex = 0;
    let lastDrawnIndex = -1;
    let cancelled = false;

    // Only reallocates the canvas when its box actually changed — assigning
    // width/height clears and reallocates it. Returns whether it resized.
    //
    // The frame is drawn to cover the viewport at `cover` CSS px per frame
    // px; a backing store denser than 1 / cover only upsamples the same
    // source pixels, costing fill time on every scroll update with no added
    // detail. Sized from the canvas's own CSS box (h-screen), not
    // innerHeight: on phones innerHeight changes with the address bar while
    // 100vh doesn't, and a mismatched backing store would be stretched.
    function setCanvasSize() {
      const cssWidth = canvas.clientWidth || window.innerWidth;
      const cssHeight = canvas.clientHeight || window.innerHeight;
      const cover = Math.max(cssWidth / FRAME_WIDTH, cssHeight / FRAME_HEIGHT);
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.max(1, 1 / cover));
      const width = Math.round(cssWidth * dpr);
      const height = Math.round(cssHeight * dpr);
      if (canvas.width === width && canvas.height === height) return false;
      canvas.width = width;
      canvas.height = height;
      return true;
    }

    // Draws the frame for `index` (clamped) — or, while that one is still
    // loading, the nearest frame that has loaded, so the canvas never goes
    // blank or stalls on a far-off frame. The frame cover-fills the canvas,
    // so nothing needs clearing first.
    function drawFrame(index) {
      index = clampIndex(index);
      const direction = index >= wantedIndex ? 1 : -1;
      wantedIndex = index;
      // Background loading fetches what's just ahead of the playhead next.
      setFocus(index, direction);
      const frame = getNearestFrame(index);
      if (!frame) return false;
      // Scrub fires many updates per frame index — skip repainting the same
      // frame unless a resize cleared the canvas.
      if (!setCanvasSize() && frame.index === lastDrawnIndex) return true;
      const scale = Math.max(canvas.width / FRAME_WIDTH, canvas.height / FRAME_HEIGHT);
      const w = FRAME_WIDTH * scale;
      const h = FRAME_HEIGHT * scale;
      try {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(frame.img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      } catch (err) {
        if (process.env.NODE_ENV !== "production") console.warn(`[hero frames] drawing frame ${frame.index} failed:`, err);
        return false;
      }
      lastDrawnIndex = frame.index;
      warmFrames(index, direction, WARM_AHEAD);
      return true;
    }

    // A frame just finished loading in the background: if it's closer to
    // the wanted frame than what's on the canvas, swap it in. Runs outside
    // React — no re-render per frame.
    const stopFrameListener = onFrameReady((index) => {
      if (lastDrawnIndex === wantedIndex) return;
      // -1: nothing on the canvas yet, so any frame is an improvement.
      if (lastDrawnIndex === -1 || Math.abs(index - wantedIndex) < Math.abs(lastDrawnIndex - wantedIndex)) {
        drawFrame(wantedIndex);
      }
    });

    // 1. Paint frame 0 so the hero has its opening frame before anything
    //    else happens.
    drawFrame(0);

    // 2. The scroll animation (frames still loading fill in while it plays).
    const gsapCtx = gsap.context(() => {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: parentRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: SCRUB_SMOOTHING,
            pin: pinRef.current,
            pinSpacing: false,
            anticipatePin: 1,
          },
        })
        .to(frameState, {
          currentIndex: FRAME_COUNT - 1,
          ease: "none",
          duration: SEQUENCE_END,
          // On the tween, not the ScrollTrigger: scrub keeps easing
          // currentIndex after scrolling stops — drawing here paints every
          // one of those steps, so the hero comes to rest on the frame that
          // matches the scroll position.
          onUpdate: () => drawFrame(frameState.currentIndex),
        })
        // Settle: the last frame eases into a slow push-in. A transform
        // only — the canvas isn't redrawn or resized.
        .fromTo(
          canvas,
          { scale: 1 },
          { scale: SETTLE_SCALE, ease: "power1.out", duration: 1 - SEQUENCE_END, force3D: true },
          SEQUENCE_END
        );

      // Blend: its own scroll range straddling the release (the pin ends
      // when the track's bottom meets the viewport's bottom), so the fade
      // carries on while the hero scrolls away.
      gsap.fromTo(
        blendRef.current,
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: parentRef.current,
            start: `bottom ${(1 + BLEND_BEFORE_RELEASE) * 100}%`,
            end: `bottom ${(1 - BLEND_AFTER_RELEASE) * 100}%`,
            scrub: SCRUB_SMOOTHING,
          },
        }
      );
    });

    // 3. Measure the scroll range against the settled layout, then draw the
    //    frame for wherever the page actually is (normally the top; a Back
    //    navigation can restore a position partway through the hero).
    ScrollTrigger.refresh();
    drawFrame(frameState.currentIndex);

    // 4. Release the loader once that frame has reached the screen.
    let raf2;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (cancelled) return;
        if (lastDrawnIndex === -1) drawFrame(frameState.currentIndex);
        if (lastDrawnIndex !== -1) setSequenceReady(true);
      });
    });

    // Redraw (at the new backing-store size) whenever the canvas box itself
    // changes — not on window resize: the pinned box only takes its new
    // width once ScrollTrigger has re-pinned after the resize, and sizing
    // before that leaves a stale, stretched canvas.
    const resizeObserver = new ResizeObserver(() => drawFrame(frameState.currentIndex));
    resizeObserver.observe(canvas);

    // With ignoreMobileResize, ScrollTrigger on touch devices only refreshes
    // when the width differs from the width it first saw — so rotating a
    // phone to landscape and back never re-pins at the original width and
    // the hero stays stuck at the landscape size. Refresh ourselves whenever
    // the width really changed since the last refresh (height-only changes,
    // i.e. the address bar, are still ignored).
    let refreshedWidth = window.innerWidth;
    const onRefresh = () => {
      refreshedWidth = window.innerWidth;
    };
    let widthTimer;
    const onWindowResize = () => {
      clearTimeout(widthTimer);
      widthTimer = setTimeout(() => {
        if (window.innerWidth !== refreshedWidth) ScrollTrigger.refresh();
      }, 250);
    };
    ScrollTrigger.addEventListener("refresh", onRefresh);
    window.addEventListener("resize", onWindowResize);

    return () => {
      cancelled = true;
      stopFrameListener();
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(widthTimer);
      resizeObserver.disconnect();
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      window.removeEventListener("resize", onWindowResize);
      gsapCtx.revert();
    };
  }, [canPlay]);

  const handleLoaderExitComplete = useCallback(() => {
    setShowLoader(false);
  }, []);

  const handleLoaderExitComplete = useCallback(() => {
    setShowLoader(false);
  }, []);

  return (
    <section id="home" data-reveal-skip className="relative overflow-hidden bg-ink text-surface">
      <div ref={parentRef} className="relative h-[700vh] w-full">
        <div ref={pinRef} className="relative h-screen w-full overflow-hidden">
          <canvas ref={canvasRef} className="h-screen w-full" />
          {/* Handoff into the next section: fades in over the last stretch
              of the pin and the release (see BLEND_BEFORE_RELEASE), in that section's background. */}
          <div
            ref={blendRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute inset-0 bg-surface"
          />
        </div>
      </div>

      {showLoader && (
        <HeroLoader
          loaded={frames.loaded}
          total={frames.total}
          ready={sequenceReady}
          error={frames.error}
          failed={frames.failed}
          onRetry={retryFailed}
          onExitComplete={handleLoaderExitComplete}
        />
      )}
    </section>
  );
}
