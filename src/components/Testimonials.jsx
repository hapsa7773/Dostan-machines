"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

const TESTIMONIALS = [
  {
    quote:
      "The machine is very good, and the company's service is excellent. The staff who delivered and supported us were also very professional and helpful.",
    name: "Milkobites Icecream",
  },
  {
    quote:
      "I am really happy with my ice cream machine from DOSTAN Machines. Even after the purchase, their team continues to support us and help resolve any issues. Everyone is very cooperative, especially Deepak Sir and Kapil Sir.",
    name: "Debashis Mallik",
  },
  {
    quote:
      "I am from Ayodhya, Uttar Pradesh, and purchased a 300L ice cream plant from DOSTAN Machines. All the machines are working very well, and the DOSTAN team has been extremely supportive throughout.",
    name: "Anupam Yadav",
  },
  {
    quote:
      "Very good machines and very helpful people. The team is supportive and always willing to help in different ways. I came to know about DOSTAN through YouTube.",
    name: "Md Azad",
  },
  {
    quote:
      "DOSTAN Machines se judkar bahut achha laga. Bahut achhi company hai. Maine batch freezer liya tha, jo bahut achha chal raha hai.",
    name: "Arvind Singh",
  },
  {
    quote:
      "We have had a very positive experience working with DOSTAN Machines. Their team is professional, responsive, and committed to delivering quality products and excellent service.",
    name: "Mansi Singh",
  },
];

const pad = (n) => String(n).padStart(2, "0");

const initials = (name) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const arrowButtonClasses =
  "flex h-10 w-10 items-center justify-center rounded-[0.7rem] border border-line/30 transition-colors hover:border-accent hover:text-accent";

// Timing (seconds). The first reveal rises line by line as the section comes
// into view; a slide change moves the outgoing quote out against the arrow's
// direction and brings the new one in from the arrow's side.
const REVEAL = { y: 28, duration: 0.9, stagger: 0.08, ease: "power3.out" };
const LEAVE = { x: 40, duration: 0.35, stagger: 0.03, ease: "power2.in" };
const ENTER = { x: 56, duration: 0.7, stagger: 0.06, ease: "power3.out", overlap: 0.1 };
const CAPTION = { x: 24, duration: 0.6, ease: "power3.out" };

const parts = (figure) => ({
  quote: figure.querySelector("[data-quote]"),
  rule: figure.querySelector("[data-rule]"),
  name: figure.querySelector("[data-name]"),
});

// Typography-led layout (no client photos): the quote is the visual. Every
// quote sits in the same grid cell, so the block always takes the height of
// the longest one and nothing below jumps when the quote changes.
export default function Testimonials() {
  const [index, setIndex] = useState(0);
  const rootRef = useRef(null);
  // Set up by the effect below: go(next, direction) runs the transition.
  const goRef = useRef(null);

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const root = rootRef.current;
    const figures = [...root.querySelectorAll("[data-testimonial]")];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let current = 0;
    let revealed = reduced;
    let tl = null;
    // Lines are split only while they animate, then reverted, so a resize
    // never leaves stale line breaks behind.
    const splits = new Set();
    const splitLines = (quote) => {
      const split = SplitText.create(quote, { type: "lines" });
      splits.add(split);
      return split;
    };
    const revert = (split) => {
      split.revert();
      splits.delete(split);
    };

    // Incoming: lines in (rise on first reveal, from the arrow's side on a
    // slide change), then the accent rule draws and the name follows.
    function enter(figure, dir) {
      const { quote, rule, name } = parts(figure);
      const split = splitLines(quote);
      const from = dir ? { x: ENTER.x * dir } : { y: REVEAL.y };
      const t = dir ? ENTER : REVEAL;
      return gsap
        .timeline({ onComplete: () => revert(split) })
        .set(figure, { autoAlpha: 1 })
        .set([quote, rule], { autoAlpha: 1, x: 0 })
        // The name stays hidden until its own fade-in below — showing it here
        // made it flash in, vanish, then reveal a second time.
        .set(name, { autoAlpha: 0 })
        .from(split.lines, { ...from, autoAlpha: 0, duration: t.duration, stagger: t.stagger, ease: t.ease })
        .from(rule, { scaleX: 0, transformOrigin: "0% 50%", duration: 0.6, ease: "power3.inOut" }, "-=0.45")
        // fromTo, not from: on the first reveal the name starts hidden, and a
        // from() tween would take that hidden state as its end point.
        .fromTo(
          name,
          { ...(dir ? { x: CAPTION.x * dir, y: 0 } : { x: 0, y: 12 }), autoAlpha: 0 },
          { x: 0, y: 0, autoAlpha: 1, duration: CAPTION.duration, ease: CAPTION.ease },
          "<0.15"
        );
    }

    // Outgoing: lines and caption slide away against the arrow's direction
    // and fade, then the figure is hidden and reset.
    function leave(figure, dir) {
      const { quote, rule, name } = parts(figure);
      const split = splitLines(quote);
      return gsap
        .timeline({
          onComplete: () => {
            revert(split);
            gsap.set(figure, { autoAlpha: 0 });
            gsap.set([rule, name], { clearProps: "transform" });
          },
        })
        .to(split.lines, { x: -LEAVE.x * dir, autoAlpha: 0, duration: LEAVE.duration, stagger: LEAVE.stagger, ease: LEAVE.ease })
        .to([rule, name], { x: -CAPTION.x * dir, autoAlpha: 0, duration: 0.3, ease: LEAVE.ease }, 0);
    }

    gsap.set(figures, { autoAlpha: (i) => (i === 0 ? 1 : 0) });
    let trigger = null;
    if (!reduced) {
      const first = parts(figures[0]);
      gsap.set([first.quote, first.rule, first.name], { autoAlpha: 0 });
      trigger = ScrollTrigger.create({
        trigger: root,
        start: "top 75%",
        // Active anywhere past the start, so landing below the section
        // (e.g. a restored scroll position) still reveals it.
        end: "max",
        once: true,
        onEnter: () => {
          if (revealed) return;
          revealed = true;
          tl = enter(figures[current], 0);
        },
      });
    }

    goRef.current = (next, dir) => {
      if (next === current) return;
      // Rapid clicks: finish the running transition at once (its clean-up
      // included) so the next one always starts from a settled state.
      tl?.progress(1);
      const prev = current;
      current = next;
      setIndex(next);
      if (reduced) {
        gsap.set(figures[prev], { autoAlpha: 0 });
        gsap.set(figures[next], { autoAlpha: 1 });
        return;
      }
      revealed = true;
      tl = gsap
        .timeline()
        .add(leave(figures[prev], dir))
        .add(enter(figures[next], dir), `-=${ENTER.overlap}`);
    };

    return () => {
      goRef.current = null;
      tl?.kill();
      trigger?.kill();
      splits.forEach((split) => split.revert());
      gsap.set(figures, { clearProps: "all" });
      figures.forEach((figure) => {
        const { quote, rule, name } = parts(figure);
        gsap.set([quote, rule, name], { clearProps: "all" });
      });
    };
  }, []);

  const step = (dir) => {
    const next = (index + dir + TESTIMONIALS.length) % TESTIMONIALS.length;
    goRef.current?.(next, dir);
  };
  const goTo = (i) => goRef.current?.(i, i > index ? 1 : -1);

  return (
    <section
      ref={rootRef}
      id="testimonials"
      aria-roledescription="carousel"
      aria-label="Client testimonials"
      className="px-[2rem] py-[3.5rem] sm:py-[5rem] lg:py-[6rem]"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <div className="flex flex-col justify-between gap-8">
          <h1 className="text-3xl leading-tight sm:text-4xl lg:text-5xl">
            What Our Clients Say
          </h1>

          {/* Counter and arrows: text that changes with state stays out of
              the line-split text reveal. */}
          <div data-reveal-skip className="flex items-center justify-between gap-6 lg:justify-start">
            <span className="font-mono text-[0.7rem] tracking-[0.2em] text-ink/50" aria-hidden="true">
              <span className="text-accent">{pad(index + 1)}</span> / {pad(TESTIMONIALS.length)}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous testimonial"
                className={arrowButtonClasses}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next testimonial"
                className={arrowButtonClasses}
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none block select-none font-serif text-[5rem] leading-[0.6] text-accent sm:text-[7rem]"
          >
            &ldquo;
          </span>

          {/* The quotes animate with their own GSAP timeline (above), so the
              site-wide text reveal skips them. */}
          <div data-reveal-skip className="mt-4 grid" aria-live="polite">
            {TESTIMONIALS.map((testimonial, i) => (
              <figure
                key={testimonial.name}
                data-testimonial
                aria-hidden={i !== index}
                // Before the script runs only the first quote shows; after
                // that GSAP owns each figure's visibility.
                className={`col-start-1 row-start-1 flex flex-col gap-8 ${i === 0 ? "" : "invisible"}`}
              >
                <blockquote>
                  <p data-quote className="text-xl leading-snug sm:text-2xl lg:text-3xl">
                    {testimonial.quote}
                  </p>
                </blockquote>
                <figcaption className="flex items-center gap-4">
                  <span data-rule aria-hidden="true" className="h-px w-8 bg-accent" />
                  <span data-name className="flex items-center gap-3.5">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink font-mono text-[0.75rem] tracking-[0.08em] text-surface"
                    >
                      {initials(testimonial.name)}
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="text-base font-semibold leading-tight text-ink sm:text-lg">
                        {testimonial.name}
                      </span>
                      <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-ink/50">
                        DOSTAN Client
                      </span>
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 flex gap-2 sm:mt-12 sm:gap-4">
        {TESTIMONIALS.map((testimonial, i) => (
          <button
            key={testimonial.name}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Show testimonial ${i + 1} of ${TESTIMONIALS.length}`}
            aria-current={i === index}
            className="group min-w-0 flex-1 cursor-pointer py-3 text-left"
          >
            <span
              className={`block h-[2px] transition-colors ${
                i === index ? "bg-accent" : "bg-line/30 group-hover:bg-line/60"
              }`}
            />
            {/* Every client's name stays readable under its bar. */}
            <span
              data-reveal-skip
              className={`mt-3 hidden truncate text-xs font-medium transition-colors sm:block ${
                i === index ? "text-ink" : "text-ink/45 group-hover:text-ink/75"
              }`}
            >
              {testimonial.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
