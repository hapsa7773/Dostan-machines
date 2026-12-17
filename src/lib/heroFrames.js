// Hero frame sequence store — a module-level singleton, so the loaded
// frames survive Hero unmounting (navigating away and back to Home reuses
// them: no repeat requests, no second loader).
//
// TWO PHASES
// 1. Critical: the frames the hero needs to open smoothly — the opening
//    stretch (CRITICAL_LEADING frames) plus a keyframe every
//    KEYFRAME_STRIDE frames across the whole sequence, so any scroll
//    position already has a real frame close by. Each is downloaded,
//    decoded (HTMLImageElement.decode()) and validated. The loader waits
//    for this set only (`criticalReady`) — ~67 frames instead of all 742.
// 2. Background: every other frame, loaded in the background after that.
//    These are validated on `load` (downloaded, exact source size) without
//    a forced decode: decoding hundreds of 1080p frames up front costs CPU
//    and memory the browser would throw away again; playback decodes just
//    ahead of the scroll instead (warmFrames).
//
// Requests run through a fixed-size worker pool (CONCURRENCY in flight).
// Order: the critical set first, then — whenever the hero reports where
// playback is (setFocus) — the frames just ahead of it, then everything
// else in playback order. A frame is requested once and its image reused;
// repeat visits come from the HTTP cache (see next.config.mjs).
//
// A failed download, an HTTP error page, a truncated or corrupt file and a
// stalled request are retried with backoff; a frame that still fails is
// FAILED, never counted as loaded. Playback draws the nearest loaded frame
// in its place (getNearestFrame), so a gap never shows as a blank.

// The played sequence: frame_0021.webp … frame_0762.webp. Frames 1–20 are
// intentionally not part of the animation, and neither are 763–795: by 762
// the truck and its light trails have left the shot, and the rest is an
// empty road fading to a fully black final frame — which read as a blank
// screen at the end of the hero.
export const FIRST_FRAME = 21;
export const LAST_FRAME = 762;
export const FRAME_COUNT = LAST_FRAME - FIRST_FRAME + 1;
// Source resolution of every frame; anything else fails validation.
export const FRAME_WIDTH = 1920;
export const FRAME_HEIGHT = 1080;

// Critical set: the opening stretch, plus one keyframe per stride.
const CRITICAL_LEADING = 36;
const KEYFRAME_STRIDE = 24;
// Requests in flight. Browsers cap HTTP/1.1 at 6 per host and queue the
// rest; HTTP/2 serves all of them over one connection.
const CONCURRENCY = 10;
// While playing, frames this far ahead of the playhead are fetched first.
const FOCUS_AHEAD = 48;
// Delay before each retry (ms): 3 retries after the initial request.
const RETRY_DELAYS = [500, 1000, 2000];
// A single attempt that hasn't finished by then is abandoned and retried
// (a stalled connection would otherwise hold its slot forever).
const ATTEMPT_TIMEOUT_MS = 20000;

const IDLE = 0;
const LOADING = 1;
const READY = 2;
const FAILED = 3;

const isDev = process.env.NODE_ENV !== "production";

// Retries carry a query string so a bad cached response can't be reused.
export const framePath = (index, attempt = 0) =>
  `/frames/frame_${String(index + FIRST_FRAME).padStart(4, "0")}.webp${attempt ? `?retry=${attempt}` : ""}`;

// Load order: critical frames (leading stretch, then keyframes), then the
// rest in playback order.
const isCritical = new Uint8Array(FRAME_COUNT);
const ORDER = [];
for (let i = 0; i < Math.min(CRITICAL_LEADING, FRAME_COUNT); i++) {
  isCritical[i] = 1;
  ORDER.push(i);
}
for (let i = KEYFRAME_STRIDE; i < FRAME_COUNT; i += KEYFRAME_STRIDE) {
  if (!isCritical[i]) {
    isCritical[i] = 1;
    ORDER.push(i);
  }
}
// The last frame is where the hero comes to rest — always have it.
if (!isCritical[FRAME_COUNT - 1]) {
  isCritical[FRAME_COUNT - 1] = 1;
  ORDER.push(FRAME_COUNT - 1);
}
const CRITICAL_TOTAL = ORDER.length;
for (let i = 0; i < FRAME_COUNT; i++) if (!isCritical[i]) ORDER.push(i);

const status = new Uint8Array(FRAME_COUNT); // all IDLE
const images = new Array(FRAME_COUNT); // set only when READY
let readyCount = 0;
let criticalReadyCount = 0;
let criticalFailedCount = 0;
let failedCount = 0;
let inFlight = 0;
let cursor = 0; // position in ORDER: everything before it has been picked up
let workers = 0;
let focus = { index: -1, direction: 1 };
const listeners = new Set(); // React (useSyncExternalStore)
const frameListeners = new Set(); // playback: told about each READY frame

const SERVER_SNAPSHOT = Object.freeze({
  loaded: 0,
  total: CRITICAL_TOTAL,
  failed: 0,
  criticalReady: false,
  complete: false,
  error: false,
});
let snapshot = SERVER_SNAPSHOT;
let publishTimer = null;

const criticalSettled = () => criticalReadyCount + criticalFailedCount === CRITICAL_TOTAL;

// React only cares about the critical phase (the loader's progress) and
// state changes after it; background progress doesn't re-render anything.
function buildSnapshot() {
  return Object.freeze({
    loaded: criticalReadyCount,
    total: CRITICAL_TOTAL,
    failed: criticalFailedCount,
    criticalReady: criticalReadyCount === CRITICAL_TOTAL,
    complete: readyCount === FRAME_COUNT,
    // Every critical frame has had all its attempts and some are missing
    // (the loader offers a retry). Background failures don't block the
    // site: playback shows the nearest loaded frame instead.
    error: criticalSettled() && criticalFailedCount > 0,
  });
}

function sameSnapshot(a, b) {
  return (
    a.loaded === b.loaded &&
    a.failed === b.failed &&
    a.criticalReady === b.criticalReady &&
    a.complete === b.complete &&
    a.error === b.error
  );
}

// Progress changes up to ~10× per burst; listeners hear about it at most
// every 50ms — except milestones and errors, which go out at once — and
// only when something they render actually changed.
function publish(immediate = false) {
  if (immediate) {
    clearTimeout(publishTimer);
    publishTimer = null;
  } else if (publishTimer) {
    return;
  }
  const flush = () => {
    publishTimer = null;
    const next = buildSnapshot();
    if (sameSnapshot(next, snapshot)) return;
    snapshot = next;
    listeners.forEach((fn) => fn());
  };
  if (immediate) flush();
  else publishTimer = setTimeout(flush, 50);
}

function attemptLoad(index, attempt, decode) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    if ("fetchPriority" in img) img.fetchPriority = isCritical[index] ? "high" : "low";
    let settled = false;
    const finish = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      img.onload = img.onerror = null;
      if (err) reject(err);
      else if (img.naturalWidth !== FRAME_WIDTH || img.naturalHeight !== FRAME_HEIGHT) {
        reject(new Error(`unexpected size ${img.naturalWidth}×${img.naturalHeight}`));
      } else resolve(img);
    };
    const timer = setTimeout(() => {
      img.src = ""; // abort the request
      finish(new Error(`timed out after ${ATTEMPT_TIMEOUT_MS}ms`));
    }, ATTEMPT_TIMEOUT_MS);
    img.src = framePath(index, attempt);
    if (decode) {
      // decode() rejects for network errors, non-image responses (404
      // pages) and corrupt data; resolving means the pixels are decoded and
      // drawable without a main-thread decode.
      img.decode().then(
        () => finish(),
        (err) => finish(err instanceof Error ? err : new Error(String(err)))
      );
    } else {
      img.onload = () => finish();
      img.onerror = () => finish(new Error("load failed"));
    }
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function loadFrame(index) {
  const critical = isCritical[index] === 1;
  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
    try {
      const img = await attemptLoad(index, attempt, critical);
      images[index] = img;
      status[index] = READY;
      readyCount += 1;
      if (critical) criticalReadyCount += 1;
      frameListeners.forEach((fn) => fn(index));
      return;
    } catch (err) {
      if (isDev) console.warn(`[hero frames] ${framePath(index, attempt)} failed (attempt ${attempt + 1}/${RETRY_DELAYS.length + 1}):`, err.message);
      if (attempt < RETRY_DELAYS.length) await wait(RETRY_DELAYS[attempt]);
    }
  }
  status[index] = FAILED;
  failedCount += 1;
  if (critical) criticalFailedCount += 1;
}

// Next frame to request: critical frames first, then frames just ahead of
// the playhead, then the rest in playback order.
function nextIdle() {
  while (cursor < ORDER.length && status[ORDER[cursor]] !== IDLE) cursor += 1;
  if (cursor < CRITICAL_TOTAL) return ORDER[cursor];
  if (focus.index >= 0) {
    for (let k = 0; k <= FOCUS_AHEAD; k++) {
      const i = focus.index + k * focus.direction;
      if (i < 0 || i >= FRAME_COUNT) break;
      if (status[i] === IDLE) return i;
    }
  }
  return cursor < ORDER.length ? ORDER[cursor] : -1;
}

async function worker() {
  workers += 1;
  // Workers pause (finishing their current frame) while no Hero is mounted.
  while (listeners.size > 0) {
    const index = nextIdle();
    if (index === -1) break;
    status[index] = LOADING;
    inFlight += 1;
    await loadFrame(index);
    inFlight -= 1;
    const milestone =
      readyCount === FRAME_COUNT ||
      (isCritical[index] && criticalSettled()) ||
      (inFlight === 0 && nextIdle() === -1);
    publish(milestone || status[index] === FAILED);
  }
  workers -= 1;
}

function ensureWorkers() {
  while (workers < CONCURRENCY && nextIdle() !== -1) worker();
}

export function subscribe(listener) {
  listeners.add(listener);
  ensureWorkers();
  return () => listeners.delete(listener);
}

export const getSnapshot = () => snapshot;
export const getServerSnapshot = () => SERVER_SNAPSHOT;

// Called with each frame index as it becomes READY (outside React).
export function onFrameReady(listener) {
  frameListeners.add(listener);
  return () => frameListeners.delete(listener);
}

// Where playback is and which way it's heading, so the frames just ahead
// are fetched next.
export function setFocus(index, direction) {
  focus = { index, direction: direction < 0 ? -1 : 1 };
}

// Queue every FAILED frame again (fresh retry budget).
export function retryFailed() {
  let any = false;
  for (let i = 0; i < FRAME_COUNT; i++) {
    if (status[i] === FAILED) {
      status[i] = IDLE;
      any = true;
    }
  }
  if (!any) return;
  failedCount = 0;
  criticalFailedCount = 0;
  cursor = 0; // nextIdle skips past everything already handled
  publish(true);
  ensureWorkers();
}

// The decoded frame, or null if it isn't READY.
export function getFrame(index) {
  if (index < 0 || index >= FRAME_COUNT || status[index] !== READY) return null;
  return images[index];
}

// The READY frame nearest `index` (the frame itself if READY; on a tie, the
// earlier one, so playback never shows a frame from further ahead), with
// its index — or null if none is READY yet.
export function getNearestFrame(index) {
  if (getFrame(index)) return { index, img: images[index] };
  for (let d = 1; d < FRAME_COUNT; d++) {
    const before = index - d;
    const after = index + d;
    if (before < 0 && after >= FRAME_COUNT) break;
    if (status[before] === READY && before >= 0) return { index: before, img: images[before] };
    if (status[after] === READY && after < FRAME_COUNT) return { index: after, img: images[after] };
  }
  return null;
}

// Browsers may drop decoded pixels of off-screen images under memory
// pressure (all 742 decoded frames would be ~6 GB), and background frames
// aren't decoded on arrival at all. The compressed data stays in memory, so
// a frame always draws; an async decode of the frames just ahead keeps
// playback from decoding on the main thread.
export function warmFrames(from, direction, count) {
  for (let k = 1; k <= count; k++) {
    const img = getFrame(from + k * direction);
    img?.decode().catch(() => {});
  }
}
