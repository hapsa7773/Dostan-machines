"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { STRIPE_COLOR, createStrips, stripCount } from "@/lib/stripes";

// Site-wide page transition: horizontal strips, in three steps, all flowing
// upward.
//
// 1. Grow — clicking an internal link starts it: each full-width strip grows
//    up from its own bottom edge to full height, in a wave rising from the
//    bottom strip to the top.
// 2. Cover — once every strip is full the outgoing page is hidden, and only
//    then does it navigate (App Router `router.push`).
// 3. Rise away — once the new route has committed and had two frames to lay
//    out, each strip collapses into its own top edge, lifting away in the
//    same rising wave and uncovering the new page; then the overlay hides.
//
// Performance:
// - Only `transform` (scaleY) is animated, always as a 3D matrix
//   (force3D: true), so every strip stays on its own GPU layer for the whole
//   run — no re-raster when a tween ends (GSAP's default drops back to 2D
//   on completion, which flickers in Safari).
// - Strips exist only while a transition runs: they're built on demand
//   (count from the viewport height) and removed afterwards, along with
//   their layers and `will-change`.
// - The overlay is `contain: strict`, so page reflows never involve it.
// - Total timing is the same for any strip count (stagger by `amount`).
// - The target route is prefetched as the cover starts, so it's usually
//   ready by the time the screen is covered.
//
// One delegated click listener covers both <Link> and plain <a> links. It
// ignores new-tab / modified clicks, downloads, external, mailto: and tel:
// links, and anything that stays on the same page (incl. #section anchors).
// Browser back/forward is left to the browser (instant) — and one pressed
// mid-transition uncovers the page at once. Reduced-motion users navigate
// normally, without the wipe.

// Soft expo curve: accelerates gently and settles slowly. The wave's total
// spread is fixed, so the timing is the same whatever the strip count.
const COVER = { duration: 0.62, spread: 0.455, ease: "expo.inOut" };
const REVEAL = { duration: 0.68, spread: 0.455, ease: "expo.inOut" };
// Reveal anyway if the new route hasn't committed by then (e.g. a failed
// navigation), so the site can never be left covered.
const FAILSAFE_MS = 6000;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function StripeTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const overlayRef = useRef(null);
  // null when idle; { pathname, covered, routeReady, strips, failsafe }
  // while a transition runs.
  const pendingRef = useRef(null);
  const tlRef = useRef(null);

  function finish() {
    tlRef.current = null;
    pendingRef.current = null;
    const overlay = overlayRef.current;
    if (!overlay) return;
    overlay.style.visibility = "hidden";
    overlay.style.pointerEvents = "none";
    overlay.replaceChildren(); // strips and their layers go away
  }

  function reveal() {
    const pending = pendingRef.current;
    if (!pending) return;
    clearTimeout(pending.failsafe);
    tlRef.current?.kill();
    window.lenis?.start();
    // Step 3: each strip collapses into its own top edge — lifting away.
    // (Interrupted before the cover completed — Back pressed — the strips
    // shrink back to their bottom edges instead of jumping to the top.)
    tlRef.current = gsap
      .timeline({ onComplete: finish })
      .set(pending.strips, { transformOrigin: pending.covered ? "50% 0%" : "50% 100%" })
      .to(pending.strips, {
        scaleY: 0,
        duration: REVEAL.duration,
        ease: REVEAL.ease,
        stagger: { amount: REVEAL.spread, from: "end" },
        force3D: true,
      });
  }

  // Reveal once the route has committed and laid out. Normally that's the
  // target route after the cover; any other route change (Back/Forward
  // pressed mid-transition) uncovers straight away instead of waiting on
  // the failsafe.
  useEffect(() => {
    const pending = pendingRef.current;
    if (!pending) return;
    const isTarget = pending.pathname === pathname;
    if (isTarget && !pending.covered) {
      pending.routeReady = true; // committed during the cover (rare)
      return;
    }
    let raf2;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (pendingRef.current === pending) reveal();
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
    // reveal only reads refs; this must run on route changes alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    const overlay = overlayRef.current;

    function start(href, targetPathname) {
      // Prefetch now; the cover takes ~1s, usually enough for it to land.
      router.prefetch(href);
      const strips = createStrips(stripCount(overlay.clientHeight || window.innerHeight), { color: STRIPE_COLOR });
      overlay.replaceChildren(...strips);
      const pending = { pathname: targetPathname, covered: false, routeReady: false, strips };
      pendingRef.current = pending;
      pending.failsafe = setTimeout(() => {
        if (pendingRef.current === pending) reveal();
      }, FAILSAFE_MS);
      window.lenis?.stop();

      overlay.style.visibility = "visible";
      overlay.style.pointerEvents = "auto";
      // Steps 1–2: flat strips pinned at their bottom edges grow until the
      // screen is covered.
      gsap.set(strips, { scaleY: 0, transformOrigin: "50% 100%", force3D: true, willChange: "transform" });
      tlRef.current = gsap
        .timeline({
          onComplete: () => {
            if (pendingRef.current !== pending) return;
            pending.covered = true;
            router.push(href);
            if (pending.routeReady) reveal();
          },
        })
        .to(strips, {
          scaleY: 1,
          duration: COVER.duration,
          ease: COVER.ease,
          stagger: { amount: COVER.spread, from: "end" },
          force3D: true,
        });
    }

    // Registered after SmoothScroll's own capture listener (it's mounted
    // earlier in the layout), so that one still sees every click first.
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol)) return;
      // Same page (incl. #section anchors and query-only changes): no wipe.
      if (url.pathname === window.location.pathname) return;
      if (reducedMotion()) return;

      e.preventDefault();
      if (pendingRef.current) return; // a transition is already running
      start(url.pathname + url.search + url.hash, url.pathname);
    }

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimeout(pendingRef.current?.failsafe);
      tlRef.current?.kill();
      tlRef.current = null;
      pendingRef.current = null;
      overlay.replaceChildren();
    };
    // router is stable for the app's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
      // Hidden until a transition runs; `contain: strict` keeps page
      // layout/paint from ever involving the overlay (and vice versa).
      style={{ visibility: "hidden", contain: "strict" }}
    />
  );
}
