import Link from "next/link";

// Menu action button (navbar "Get a Quote"): a square arrow block and a label
// block, each fully rounded, separated by a small gap and joined by a short
// bridge across the middle of that gap. Both blocks use the site's
// red-to-ink gradient with white text.
//
// Hover (pointer devices) / keyboard focus: the arrow block travels from the
// left edge to the right edge, passing *behind* the label, while the label
// shifts left into the space it left — ending as [label][arrow], with the
// arrow turned to point to the top-right corner. Leaving plays the same path
// in reverse. Touch devices get the static button (Tailwind's `hover:` only
// applies where real hover exists).
//
// How the travel works with any label width:
// - The arrow block sits at the left of a full-width track. Translating the
//   track by `100% - block size` (a percentage of the track, i.e. of the
//   button) lands the block exactly at the right edge.
// - The label is offset by one block plus the gap, and shifts back by the same
//   fixed amount.
// - The label is stacked above the track (`isolate` keeps that local), so
//   the block is hidden while it crosses underneath.
// - The bridge belongs to the arrow block: one on its right side (shown at
//   rest) and one on its left (shown once it has moved right). Each tucks
//   under the label, and the one facing outward fades out so it never sticks
//   past the button's edge.
// Only transforms and opacity animate, so the movement stays on the compositor.

const SIZES = {
  sm: "[--btn-h:2.5rem] text-[0.75rem]",
  md: "[--btn-h:2.75rem] text-[0.8rem]",
  lg: "[--btn-h:3.25rem] text-[0.85rem]",
};

const TIMING = "duration-[650ms] ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none";
const MOVE = `transition-[translate] ${TIMING}`;

// The previous button gradient, applied to each block.
const SURFACE = "bg-gradient-to-br from-[#D71920] to-[#111315]";

const rootClasses =
  "group/btn relative isolate inline-flex h-[var(--btn-h)] max-w-full shrink-0 cursor-pointer items-stretch whitespace-nowrap font-mono uppercase leading-none tracking-[0.08em] text-surface outline-none [--btn-gap:0.2rem] [--btn-r:0.45rem] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent aria-disabled:cursor-not-allowed aria-disabled:opacity-50 disabled:cursor-not-allowed disabled:opacity-50";

const trackClasses = `pointer-events-none absolute inset-y-0 left-0 z-0 w-full ${MOVE} group-hover/btn:translate-x-[calc(100%_-_var(--btn-h))] group-focus-visible/btn:translate-x-[calc(100%_-_var(--btn-h))] group-disabled/btn:translate-x-0 group-aria-disabled/btn:translate-x-0`;

const blockClasses = `relative flex h-full w-[var(--btn-h)] items-center justify-center rounded-[var(--btn-r)] ${SURFACE}`;

// The bridge: 40% of the height, centred, spanning the gap and running a
// little under the label. Its colours continue each block's gradient at the
// point where it meets that block.
const BRIDGE = "absolute top-[30%] h-[40%] w-[calc(var(--btn-gap)_+_var(--btn-r))] transition-opacity duration-150 motion-reduce:transition-none";
const bridgeRightClasses = `${BRIDGE} left-[calc(100%_-_1px)] bg-gradient-to-r from-[#74161a] to-[#a6181d] opacity-100 delay-[500ms] group-hover/btn:opacity-0 group-hover/btn:delay-0 group-focus-visible/btn:opacity-0 group-focus-visible/btn:delay-0 group-disabled/btn:opacity-100 group-aria-disabled/btn:opacity-100`;
const bridgeLeftClasses = `${BRIDGE} right-[calc(100%_-_1px)] bg-gradient-to-r from-[#431518] to-[#74161a] opacity-0 group-hover/btn:opacity-100 group-hover/btn:delay-[500ms] group-focus-visible/btn:opacity-100 group-focus-visible/btn:delay-[500ms] group-disabled/btn:opacity-0 group-aria-disabled/btn:opacity-0`;

// The arrow icon points top-right; at rest it is turned to point right, and it
// turns back to the top-right corner as it reaches the right.
const iconClasses = `flex rotate-45 transition-[rotate] ${TIMING} group-hover/btn:rotate-0 group-focus-visible/btn:rotate-0 group-disabled/btn:rotate-45 group-aria-disabled/btn:rotate-45`;

const labelClasses = `relative z-10 ml-[calc(var(--btn-h)_+_var(--btn-gap))] flex min-w-0 flex-1 items-center justify-center gap-2 rounded-[var(--btn-r)] ${SURFACE} px-5 ${MOVE} group-hover/btn:-translate-x-[calc(var(--btn-h)_+_var(--btn-gap))] group-focus-visible/btn:-translate-x-[calc(var(--btn-h)_+_var(--btn-gap))] group-disabled/btn:translate-x-0 group-aria-disabled/btn:translate-x-0`;

function ArrowIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 19.5 15-15m0 0H8.25m11.25 0v11.25" />
    </svg>
  );
}

const isPlainAnchor = (href) => /^(https?:|mailto:|tel:|#)/.test(href);

/**
 * @param href      Renders a link (Next <Link> for internal paths, <a> for
 *                  external, mailto:, tel: and in-page links); without it, a
 *                  <button>.
 * @param icon      Replaces the arrow (e.g. a spinner while sending).
 * @param fullWidth Stretches to the container (the label block grows).
 */
export default function Button({
  href,
  children,
  size = "md",
  icon,
  fullWidth = false,
  className = "",
  type = "button",
  ...props
}) {
  const classes = `${rootClasses} ${SIZES[size]} ${fullWidth ? "w-full" : ""} ${className}`;
  const content = (
    <>
      <span aria-hidden="true" className={trackClasses}>
        <span className={blockClasses}>
          <span className={bridgeLeftClasses} />
          {icon ?? <span className={iconClasses}><ArrowIcon /></span>}
          <span className={bridgeRightClasses} />
        </span>
      </span>
      <span className={labelClasses}>{children}</span>
    </>
  );

  if (href) {
    if (isPlainAnchor(href) || props.download !== undefined || props.target === "_blank") {
      return (
        <a href={href} className={classes} {...props}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} {...props}>
      {content}
    </button>
  );
}
