"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import gsap from "gsap";
import HeroLoader from "./HeroLoader";
import HeroShader from "./HeroShader";

// One-screen hero: a continuously animated shader background (HeroShader,
// time-driven, independent of scroll), the main heading and supporting copy
// in the lower left, and the DOSTAN plant-to-delivery film (16:9) in the upper right under the
// navbar.
//
// The intro loader still plays on the first site load. Its counter is
// genuine: it tracks the hero's own assets — the shader's first frame and
// the video's poster — and the loader leaves once both are on screen.

// Encoded from the former scroll-sequence frames 21–762.
const VIDEO_SRC = "/videos/hero/dostan-plant.mp4";
const VIDEO_POSTER = "/videos/hero/dostan-plant-poster.webp";
const ASSET_COUNT = 2;

const noopSubscribe = () => () => {};

// Blocks every way of scrolling (wheel, touch, keys, scrollbar) while the
// loader is up.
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
  const contentRef = useRef(null);
  const videoRef = useRef(null);
  // True only during the initial page load (server render + hydration); the
  // loader belongs to the first site load, not to client-side navigation
  // back to Home.
  const isInitialLoad = useSyncExternalStore(
    noopSubscribe,
    () => false,
    () => true
  );
  const [showLoader, setShowLoader] = useState(isInitialLoad);
  // The entrance starts as the loader uncovers the hero (onReveal), before
  // its exit has fully finished; without a loader it starts straight away.
  const [introStarted, setIntroStarted] = useState(!isInitialLoad);
  const [shaderReady, setShaderReady] = useState(false);
  const [posterReady, setPosterReady] = useState(false);
  const loaded = Number(shaderReady) + Number(posterReady);

  // Start fetching the poster from the server-rendered <head>.
  preload(VIDEO_POSTER, { as: "image", fetchPriority: "high" });

  useEffect(() => {
    if (!showLoader) return;
    return lockScroll();
  }, [showLoader]);

  // Poster downloaded and decoded (a failed load doesn't hold the loader).
  useEffect(() => {
    const img = new Image();
    img.src = VIDEO_POSTER;
    let cancelled = false;
    img
      .decode()
      .catch(() => {})
      .finally(() => !cancelled && setPosterReady(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const handleShaderReady = useCallback(() => setShaderReady(true), []);
  const handleLoaderReveal = useCallback(() => setIntroStarted(true), []);
  const handleLoaderExitComplete = useCallback(() => {
    setIntroStarted(true);
    setShowLoader(false);
  }, []);

  // The video plays only while the hero is on screen, and not at all with
  // reduced motion (the poster stays as a still).
  useEffect(() => {
    const video = videoRef.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.pause();
      video.removeAttribute("autoplay");
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  // Entrance once the loader is gone (or straight away when arriving from
  // another page): heading lines rise out of their masks, then the copy
  // and the video follow. While the loader is up (including its exit, which
  // uncovers the hero) the same starting state is held by CSS — see
  // data-intro below — so the text is never seen before it animates in.
  // A layout effect, so the hidden start state is in place before the
  // browser paints the commit that drops data-intro.
  useLayoutEffect(() => {
    if (!introStarted) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from("[data-hero-line]", { yPercent: 110, duration: 1, stagger: 0.09 })
        .from("[data-hero-fade]", { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.08 }, 0.35)
        .from("[data-hero-video]", { autoAlpha: 0, scale: 0.96, duration: 1 }, 0.2);
    }, contentRef);
    return () => ctx.revert();
  }, [introStarted]);

  return (
    <section
      id="home"
      data-reveal-skip
      className="relative overflow-hidden bg-[#08090a] text-surface"
    >
      <HeroShader onReady={handleShaderReady} />

      {/* Below lg: the extra bottom padding keeps the wide intro text
          clear of the floating WhatsApp button (bottom-5, 56px tall). */}
      <div
        ref={contentRef}
        data-intro={introStarted ? undefined : "pending"}
        className="relative flex min-h-svh flex-col motion-safe:data-[intro=pending]:[&_[data-hero-fade]]:invisible motion-safe:data-[intro=pending]:[&_[data-hero-line]]:translate-y-[110%] motion-safe:data-[intro=pending]:[&_[data-hero-video]]:invisible px-[2rem] pb-[5.5rem] pt-[6.5rem] sm:pb-[5rem] sm:pt-[7rem] lg:pb-[3rem]"
      >
        {/* Upper right, under the navbar. */}
        <div className="flex justify-end lg:absolute lg:right-[2rem] lg:top-[7rem]">
          <div
            data-hero-video
            className="relative aspect-video w-[min(64vw,20rem)] overflow-hidden rounded-[0.7rem] bg-ink sm:w-[min(46vw,26rem)] lg:w-[min(34vw,60svh,30rem)]"
          >
            <video
              ref={videoRef}
              src={VIDEO_SRC}
              poster={VIDEO_POSTER}
              aria-label="DOSTAN ice cream plant, from engineering to delivery across India"
              autoPlay
              muted
              loop
              playsInline
              disablePictureInPicture
              disableRemotePlayback
              preload="auto"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Pushes the typography to the bottom of the screen. */}
        <div className="min-h-[3rem] flex-1 lg:min-h-0" />

        <div className="max-w-[68rem]">
          <p
            data-hero-fade
            className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-surface/55"
          >
            <span aria-hidden="true" className="size-1.5 bg-accent" />
            Food &amp; dairy processing machinery
          </p>
          <h1 className="mt-5 text-[clamp(2.6rem,min(6.6vw,11.5svh),6.75rem)] leading-[0.98] tracking-[-0.02em]">
            <span className="block overflow-hidden pb-[0.06em]">
              <span data-hero-line className="block">
                Engineered for
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <span data-hero-line className="block text-line">
                Reliable Production.
              </span>
            </span>
          </h1>
          <p
            data-hero-fade
            className="mt-6 max-w-[36rem] text-sm leading-relaxed text-surface/70 sm:text-base"
          >
            DOSTAN engineers reliable machinery and complete production
            solutions for ice cream, dairy and food processing — designed,
            manufactured, installed and supported under one roof.
          </p>
        </div>
      </div>

      {showLoader && (
        <HeroLoader
          loaded={loaded}
          total={ASSET_COUNT}
          ready={shaderReady && posterReady}
          error={false}
          failed={0}
          onRetry={() => {}}
          onReveal={handleLoaderReveal}
          onExitComplete={handleLoaderExitComplete}
        />
      )}
    </section>
  );
}
