// Click handler for in-page section links (e.g. "/#product-categories").
// Native hash-anchor jumps aren't tracked by Lenis, so when the browser
// jumps to an anchor on its own, Lenis just adopts wherever that landed as
// its new resting position — with nothing telling it to animate the rest
// of the way. Routing the scroll through lenis.scrollTo() instead keeps
// Lenis in control the whole time, so it always ends up smooth.
export function handleAnchorClick(event, href) {
  if (!href) return;

  const hashIndex = href.indexOf("#");
  if (hashIndex === -1) return;

  const path = href.slice(0, hashIndex) || "/";
  const hash = href.slice(hashIndex + 1);
  const isSamePage = path === window.location.pathname;

  if (!isSamePage) return;

  const target = document.getElementById(hash);
  if (!target) return;

  event.preventDefault();
  history.pushState(null, "", href);

  if (window.lenis) {
    scrollWhenUnlocked(target);
  } else {
    target.scrollIntoView({ behavior: "smooth" });
  }
}

// The mobile menu stops Lenis while it's open, and restarting Lenis resets
// any scroll already under way — so a link tapped inside the menu waits for
// the menu to close (a frame or two) before it scrolls.
const MAX_WAIT_FRAMES = 60;

function scrollWhenUnlocked(target, frame = 0) {
  const lenis = window.lenis;
  if (!lenis) return;
  if (lenis.isStopped && frame < MAX_WAIT_FRAMES) {
    requestAnimationFrame(() => scrollWhenUnlocked(target, frame + 1));
    return;
  }
  lenis.scrollTo(scrollTarget(target), { offset: 0, force: true });
}

// The footer sits sticky behind the page (see Footer), so its measured
// position is where it is pinned, not where it ends up — scrolling to it
// means scrolling to the very bottom.
export function scrollTarget(el) {
  return el.closest("footer") ? "bottom" : el;
}
