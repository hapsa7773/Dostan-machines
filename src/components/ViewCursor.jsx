"use client";

import { useEffect, useRef } from "react";

// A red "View Machines" button that follows the mouse over its parent tile.
// Place it inside a `relative overflow-hidden` element: it listens to that
// parent, eases towards the pointer each frame, and scales in on enter and
// out on leave. Mouse only (touch has no hover). With reduced motion it
// jumps straight to the pointer instead of easing.
const EASE = 0.18;

export default function ViewCursor({ label = "View Machines" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pos = { x: 0, y: 0, tx: 0, ty: 0 };
    let raf = 0;
    let active = false;

    const place = () => {
      el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
    };

    const tick = () => {
      pos.x += (pos.tx - pos.x) * EASE;
      pos.y += (pos.ty - pos.y) * EASE;
      place();
      if (active || Math.abs(pos.tx - pos.x) > 0.3 || Math.abs(pos.ty - pos.y) > 0.3) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    // Follow the pointer, but keep the whole button inside the tile (a small
    // margin from its edges) so it is never cut off.
    const MARGIN = 10;
    const target = (e) => {
      const r = host.getBoundingClientRect();
      const hw = el.offsetWidth / 2 + MARGIN;
      const hh = el.offsetHeight / 2 + MARGIN;
      const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(Math.max(v, lo), hi));
      pos.tx = clamp(e.clientX - r.left, hw, r.width - hw);
      pos.ty = clamp(e.clientY - r.top, hh, r.height - hh);
    };

    const onEnter = (e) => {
      if (e.pointerType !== "mouse") return;
      target(e);
      // Start from the entry point, so it never sweeps in from a corner.
      pos.x = pos.tx;
      pos.y = pos.ty;
      place();
      active = true;
      el.dataset.show = "true";
      if (!reduced && !raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse" || !active) return;
      target(e);
      if (reduced) {
        pos.x = pos.tx;
        pos.y = pos.ty;
        place();
      } else if (!raf) {
        raf = requestAnimationFrame(tick);
      }
    };

    const onLeave = () => {
      active = false;
      el.dataset.show = "false";
    };

    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-show="false"
      className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
    >
      <span className="block scale-75 whitespace-nowrap bg-accent px-2.5 py-1.5 text-[0.7rem] font-normal leading-none text-white opacity-0 shadow-[0_10px_20px_-12px_rgb(17_19_21/0.6)] transition-[opacity,scale] duration-300 ease-out [[data-show=true]>&]:scale-100 [[data-show=true]>&]:opacity-100">
        {label}
      </span>
    </span>
  );
}
