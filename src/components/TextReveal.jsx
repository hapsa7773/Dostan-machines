"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

// Site-wide line-by-line text reveal. Every h1/h2 inside <main> takes part
// automatically, plus any element marked `data-reveal` (used sparingly, on
// lead paragraphs), plus the footer's headings, links and text. Opt a
// subtree out with `data-reveal-skip`. Elements inside a
// `data-reveal-group` share one scroll trigger and reveal in sequence.
//
// - On a route change, text already in view reveals immediately — lines
//   rise out of a mask, ~0.4s overall — so the new page arrives with motion
//   but no blank screen or delay.
// - Text further down reveals once, line by line, as it approaches the
//   viewport (ScrollTrigger).
// - On the very first load, text already on screen is left untouched (it's
//   painted before hydration, so hiding it would flash); below-the-fold text
//   still reveals on scroll.
//
// Home page: every heading and paragraph in <main> takes part (see
// revealHome below) with one consistent masked line rise.
const TARGETS =
  "main h1, main h2, main [data-reveal], footer h2, footer p, footer a, footer [data-reveal]";
const SKIP = "[data-reveal-skip]";
// Anything starting within this fraction of the viewport height (measured
// from the top of the page) counts as "in view" on arrival.
const IN_VIEW = 0.9;

const LINE = { yPercent: 100, autoAlpha: 0, ease: "power3.out" };
const ROUTE = { duration: 0.4, stagger: 0.04, gap: 0.05, maxDelay: 0.2 };
const SCROLL = { duration: 0.7, stagger: 0.07, start: "top 88%", groupGap: 0.04, groupMaxDelay: 0.5 };
// `data-reveal="chars"` (the footer wordmark): letters rise one by one out
// of the line mask instead of whole lines.
const CHARS = { duration: 0.8, stagger: 0.035, ease: "power4.out" };

// Home page: the masked line rise.
const HOME_PATHS = new Set(["/"]);
const HOME_TARGETS =
  "main h1, main h2, main h3, main h4, main h5, main h6, main p, main [data-reveal]";
const HOME = {
  yPercent: 110,
  duration: 0.9,
  ease: "power3.out",
  // Per line — and it carries on across the blocks of one batch, so a
  // section's heading and intro read as a single cascade.
  stagger: 0.08,
  // A later block in a batch never waits longer than this to start.
  maxDelay: 0.4,
  start: "top 88%",
  // Blocks crossing `start` within this window reveal as one batch.
  batchInterval: 0.05,
};
// Text React keeps rewriting (`data-reveal="block"`) can't be split, so it
// rises as one piece behind a clip-path that does the mask's job. The bottom
// inset tracks the translation exactly (110% down -> inset 110% - 10%), so
// the clip window stays fixed where the text ends up. 10% of slack on every
// side keeps ascenders/descenders and italics from being shaved.
const BLOCK_FROM = { yPercent: HOME.yPercent, clipPath: "inset(-10% -10% 100% -10%)" };
const BLOCK_TO = { yPercent: 0, clipPath: "inset(-10% -10% -10% -10%)" };

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function byDocumentOrder(a, b) {
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

export default function TextReveal() {
  const pathname = usePathname();
  // Same value on mount (including Strict Mode's second effect run), so
  // only real navigations count as route changes.
  const prevPathnameRef = useRef(pathname);

  // Layout effect: on a route change the new page is committed but not yet
  // painted, so its text is hidden before it can ever show un-animated.
  useLayoutEffect(() => {
    const isRouteChange = prevPathnameRef.current !== pathname;
    prevPathnameRef.current = pathname;
    if (prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger, SplitText);
    const main = document.querySelector("main");
    if (!main) return;
    const homePage = HOME_PATHS.has(pathname);

    const splits = [];
    const ctx = gsap.context(() => {
      const found = [
        ...document.querySelectorAll(homePage ? `${HOME_TARGETS}, ${TARGETS}` : TARGETS),
      ]
        // Not rendered (display: none — e.g. the footer layout for the other
        // breakpoint) can't be measured or split, so it's left alone.
        .filter((el) => !el.closest(SKIP) && el.textContent.trim() && el.getClientRects().length);
      // Never split an element twice (e.g. a marked paragraph inside a
      // heading) — the outermost one owns the reveal.
      const targets = found.filter((el) => !found.some((o) => o !== el && o.contains(el)));

      // Positions are taken relative to <main>, not the viewport: during a
      // route change the window may still hold the previous page's scroll.
      const mainTop = main.getBoundingClientRect().top;
      const fold = window.innerHeight * IN_VIEW;
      const isInView = (el) => el.getBoundingClientRect().top - mainTop < fold;

      if (homePage) {
        revealHome(targets.filter((el) => main.contains(el)));
      }

      let routeIndex = 0;
      const groupIndex = new Map();

      targets.forEach((el) => {
        if (homePage && main.contains(el)) return;
        const inView = isInView(el);
        if (inView && !isRouteChange) return;

        let timing;
        if (inView) {
          timing = {
            duration: ROUTE.duration,
            stagger: ROUTE.stagger,
            delay: Math.min(routeIndex++ * ROUTE.gap, ROUTE.maxDelay),
          };
        } else {
          const group = el.closest("[data-reveal-group]");
          const index = group ? (groupIndex.get(group) ?? 0) : 0;
          if (group) groupIndex.set(group, index + 1);
          timing = {
            duration: SCROLL.duration,
            stagger: SCROLL.stagger,
            delay: Math.min(index * SCROLL.groupGap, SCROLL.groupMaxDelay),
            scrollTrigger: { trigger: group ?? el, start: SCROLL.start, once: true },
          };
        }

        // Justified text can't be split into per-line blocks without losing
        // its justification, and flex rows (icon links, stacked blocks)
        // don't split cleanly — those rise in as one block instead.
        const style = getComputedStyle(el);
        if (style.textAlign === "justify" || style.display.includes("flex")) {
          gsap.from(el, { y: 16, autoAlpha: 0, ease: LINE.ease, ...timing, stagger: 0 });
          return;
        }

        const byChar = el.dataset.reveal === "chars";
        let played = false;
        splits.push(
          SplitText.create(el, {
            type: byChar ? "lines,chars" : "lines",
            mask: "lines",
            // Re-splits when fonts load or the width changes, so lines stay
            // correct on resize/rotation. Once played, re-splits stay static.
            autoSplit: true,
            onSplit: (self) => {
              if (played) return;
              return gsap.from(byChar ? self.chars : self.lines, {
                ...LINE,
                ...timing,
                ...(byChar && CHARS),
                onComplete: () => {
                  played = true;
                },
              });
            },
          })
        );
      });

      // Home page. Each heading/paragraph is split into lines, each line
      // masked by an overflow-clipped wrapper and raised from 110% below.
      // Blocks crossing the trigger line together (a section's heading and
      // intro as the section scrolls in, a row of cards) are batched and
      // play as one cascade; text further down a section reveals as it
      // arrives. After a block has played its split is reverted, so the
      // page goes back to its original, lighter DOM.
      function revealHome(homeTargets) {
        const items = new Map();

        homeTargets.forEach((el) => {
          const inView = isInView(el);
          if (inView && !isRouteChange) return;
          const item = prepare(el);
          item.inView = inView;
          // Two blocks sharing a parent: the second measures from itself.
          if (items.has(item.trigger)) item.trigger = el;
          items.set(item.trigger, item);
        });

        const all = [...items.values()];
        // Route change: what's already on screen reveals straight away.
        cascade(all.filter((item) => item.inView));

        const later = all.filter((item) => !item.inView);
        if (later.length) {
          ScrollTrigger.batch(
            later.map((item) => item.trigger),
            {
              start: HOME.start,
              once: true,
              interval: HOME.batchInterval,
              onEnter: (triggers) =>
                cascade(triggers.sort(byDocumentOrder).map((t) => items.get(t))),
            }
          );
        }
      }

      // Lines keep the same 0.08s rhythm from one block to the next, with
      // each block's start capped so long batches don't drag.
      function cascade(batch) {
        let offset = 0;
        batch.forEach((item) => {
          if (!item) return;
          item.play(Math.min(offset, HOME.maxDelay));
          offset += item.lineCount() * HOME.stagger;
        });
      }

      function prepare(el) {
        const style = getComputedStyle(el);
        // One piece: live React text, and flex/grid containers whose
        // children don't split into lines cleanly.
        if (el.dataset.reveal === "block" || /flex|grid/.test(style.display)) {
          const tween = gsap.fromTo(el, BLOCK_FROM, {
            ...BLOCK_TO,
            duration: HOME.duration,
            ease: HOME.ease,
            paused: true,
            clearProps: "transform,clipPath",
          });
          return {
            // The element itself is moved; measure from its untouched parent.
            trigger: el.parentElement ?? el,
            lineCount: () => 1,
            play: (delay) => tween.delay(delay).restart(true),
          };
        }

        const justified = style.textAlign === "justify";
        const state = { tween: null, started: false, done: false };
        const split = SplitText.create(el, {
          type: "lines",
          mask: "lines",
          // Re-splits when fonts load or the width changes (resize,
          // rotation) until the reveal has played, so lines always match
          // the current layout.
          autoSplit: true,
          onSplit: (self) => {
            if (state.done) return;
            // One block per line would leave each line ragged; justify all
            // but the last so justified copy looks the same while split.
            if (justified) {
              self.lines.forEach((line, i) => {
                if (i < self.lines.length - 1) line.style.textAlignLast = "justify";
              });
            }
            // Room for descenders, still narrower than the 10% gap a line
            // starts below its mask.
            self.masks.forEach((mask) => {
              mask.style.overflowClipMargin = "0.08em";
            });
            state.tween = gsap.from(self.lines, {
              yPercent: HOME.yPercent,
              duration: HOME.duration,
              ease: HOME.ease,
              stagger: HOME.stagger,
              // Hidden until its batch plays — unless a re-split lands
              // mid-reveal, in which case SplitText resumes it at the same
              // point.
              paused: !state.started,
              onComplete: () => {
                state.done = true;
                // Back to the original markup: fewer nodes, no resize work.
                split.revert();
              },
            });
            return state.tween;
          },
        });
        splits.push(split);

        return {
          trigger: el,
          lineCount: () => split.lines.length || 1,
          play: (delay) => {
            state.started = true;
            state.tween?.delay(delay).restart(true);
          },
        };
      }
    });

    return () => {
      ctx.revert();
      splits.forEach((split) => split.revert());
    };
  }, [pathname]);

  return null;
}
