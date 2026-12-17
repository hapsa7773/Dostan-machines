// Shared horizontal-strip building blocks for the page transition and the
// hero loader's exit, so both use identical strips.

// Solid brand red.
export const STRIPE_COLOR = "#d71920";

// Strip count follows the viewport height: ~64px strips (14 on a 900px
// screen), within limits for very short and very tall screens.
const STRIP_TARGET_PX = 64;
const MIN_STRIPS = 8;
const MAX_STRIPS = 18;

export const stripCount = (height) =>
  Math.max(MIN_STRIPS, Math.min(MAX_STRIPS, Math.round(height / STRIP_TARGET_PX)));

// Creates `count` full-width strips that together cover their (positioned)
// container, each showing its slice of `background` — a full-screen image
// (gradient) and/or colour. Percent-based, so they stay correct if the
// viewport changes mid-animation (e.g. a mobile address bar). Returns the
// strip elements, not yet attached.
export function createStrips(count, background) {
  const strips = [];
  for (let i = 0; i < count; i++) {
    const strip = document.createElement("div");
    const s = strip.style;
    s.position = "absolute";
    s.left = "0";
    s.width = "100%";
    s.top = `${(i * 100) / count}%`;
    // +1px overlap so no hairline gaps appear between strips.
    s.height = `calc(${100 / count}% + 1px)`;
    if (background.image) {
      s.backgroundImage = background.image;
      s.backgroundSize = `100% ${count * 100}%`;
      s.backgroundPosition = `0 ${(i / (count - 1)) * 100}%`;
      s.backgroundRepeat = "no-repeat";
    }
    if (background.color) s.backgroundColor = background.color;
    s.backfaceVisibility = "hidden";
    strips.push(strip);
  }
  return strips;
}
