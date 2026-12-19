"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

// x / y: the node's top-left corner as a percentage of the network canvas
// (the reference layout). Each visit to the section shuffles these into a
// random arrangement; they are the fallback if no clean arrangement fits.
// Order here is also the reading order of the stacked layout used below the
// xl breakpoint.
const NODES = [
  { id: "individual", label: "Individual Machines", x: 16.3, y: 53 },
  { id: "complete", label: "Complete Processing Systems", x: 37.3, y: 32 },
  {
    id: "tailored",
    label: "Tailored To Your Process",
    x: 39.5,
    y: 61,
    description:
      "Solutions developed around your product, capacity, layout, and specific production requirements.",
  },
  { id: "requirements", label: "Production Requirements", x: 53.3, y: 79 },
  {
    id: "reliability",
    label: "Build For Reliability",
    x: 48.8,
    y: 1.3,
    description:
      "Robust machinery designed for consistent performance and continuous production.",
  },
  {
    id: "expertise",
    label: "Technical Expertise",
    x: 68.2,
    y: 24.4,
    description:
      "Engineering knowledge and practical experience that turn complex production requirements into workable solutions.",
  },
  {
    id: "turnkey",
    label: "Turnkey Execution",
    x: 33.1,
    y: 82.4,
    description:
      "From initial planning to installation, commissioning, and operator support—we manage the complete execution.",
  },
  {
    id: "scalable",
    label: "Scalable Production",
    x: 69.6,
    y: 81.2,
    description:
      "Systems designed to support your current operation while allowing room for future expansion.",
  },
];

const EDGES = [
  ["reliability", "complete"],
  ["reliability", "tailored"],
  ["reliability", "expertise"],
  ["complete", "expertise"],
  ["complete", "individual"],
  ["expertise", "tailored"],
  ["individual", "tailored"],
  ["individual", "turnkey"],
  ["tailored", "turnkey"],
  ["tailored", "requirements"],
  ["tailored", "scalable"],
  ["turnkey", "requirements"],
  ["turnkey", "scalable"],
];

// Magnetic pull: only nodes whose centre is within RADIUS px of the pointer
// react, each moving PULL of the way towards it, capped at MAX_OFFSET px.
const RADIUS = 230;
const PULL = 0.3;
const MAX_OFFSET = 24;

// Where the ray from a box's centre along (dx, dy) leaves the box.
function exitDistance(halfW, halfH, dx, dy) {
  const tx = dx === 0 ? Infinity : halfW / Math.abs(dx);
  const ty = dy === 0 ? Infinity : halfH / Math.abs(dy);
  return Math.min(tx, ty);
}

// Does the segment p→q pass through rectangle r (Liang–Barsky clip)?
function segmentHitsRect(p, q, r) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  let t0 = 0;
  let t1 = 1;
  const checks = [
    [-dx, p.x - r.l],
    [dx, r.r - p.x],
    [-dy, p.y - r.t],
    [dy, r.b - p.y],
  ];
  for (const [pp, qq] of checks) {
    if (pp === 0) {
      if (qq < 0) return false;
    } else {
      const t = qq / pp;
      if (pp < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
      if (t0 > t1) return false;
    }
  }
  return true;
}

const overlaps = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

// A random arrangement of node boxes ({w, h, lw, lh}: node size and label
// size) inside a W×H canvas that keeps clear of the headline and of each
// other. Several candidates are drawn and the tidiest is kept: fewest lines
// running through an unrelated label, then shortest total line length.
// Returns top-left positions as canvas percentages, or null if no fit.
function randomLayout(sizes, W, H, headline, spacing = 28) {
  const GAP = spacing + MAX_OFFSET; // room for the magnet without collisions
  const pad = (r, g) => ({ l: r.l - g, t: r.t - g, r: r.r + g, b: r.b + g });
  const blockedByHeadline = pad(headline, GAP);
  let best = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const placed = [];
    let ok = true;
    for (const s of sizes) {
      let spot = null;
      for (let tries = 0; tries < 250 && !spot; tries++) {
        const x = Math.random() * (W - s.w);
        const y = Math.random() * (H - s.h);
        const r = { l: x, t: y, r: x + s.w, b: y + s.h };
        if (overlaps(r, blockedByHeadline)) continue;
        if (placed.some((o) => overlaps(r, pad(o.rect, GAP)))) continue;
        spot = r;
      }
      if (!spot) {
        ok = false;
        break;
      }
      placed.push({
        rect: spot,
        label: { l: spot.l, t: spot.t, r: spot.l + s.lw, b: spot.t + s.lh },
      });
    }
    if (!ok) continue;

    const centre = (i) => ({
      x: (placed[i].label.l + placed[i].label.r) / 2,
      y: (placed[i].label.t + placed[i].label.b) / 2,
    });
    let crossings = 0;
    let length = 0;
    EDGE_INDEXES.forEach(([a, b]) => {
      const p = centre(a);
      const q = centre(b);
      length += Math.hypot(q.x - p.x, q.y - p.y);
      placed.forEach((o, k) => {
        if (k !== a && k !== b && segmentHitsRect(p, q, o.label)) crossings++;
      });
    });
    const score = crossings * 10000 + length;
    if (!best || score < best.score) best = { score, placed };
  }
  return best
    ? best.placed.map((o) => ({ x: (o.rect.l / W) * 100, y: (o.rect.t / H) * 100 }))
    : null;
}

const NODE_INDEX = Object.fromEntries(NODES.map((n, i) => [n.id, i]));
const EDGE_INDEXES = EDGES.map(([a, b]) => [NODE_INDEX[a], NODE_INDEX[b]]);

// Scroll handoff to the next section. The section pins on top while the
// next section scrolls up underneath it (pinSpacing: false):
// - hold: first an empty spacer (HOLD_VH tall) passes under the pinned
//   section, so it simply stays put for a moment, network still live;
// - dissolve: over the next viewport height of scroll the next section
//   rises from the bottom into place, and a noise dissolve, rising from
//   the bottom with it, turns the section transparent to reveal it. The
//   pin releases with the next section exactly in place and this one
//   fully gone — no blank screen in between.
const HOLD_VH = 50; // spacer height, in svh
const DISSOLVE_SVH = 100; // scroll distance of the dissolve, in svh

const DISSOLVE_VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// Fractal value noise, biased by height so the front rises from the bottom
// with a soft, organic edge. uMode 0 renders the section's mask (opaque
// where the section still shows); uMode 1 renders a thin band of the brand
// red just ahead of the front, on the part of the section still showing.
const DISSOLVE_FRAGMENT = `
precision mediump float;
uniform vec2 uRes;
uniform float uProgress;
uniform float uMode;
uniform vec3 uEdge;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float n = fbm(uv * vec2(uRes.x / uRes.y, 1.0) * 3.0);
  float field = n * 0.5 + uv.y * 0.5;           // ~0.1 .. 0.9, low at the bottom
  float front = uProgress * 1.3 - 0.15;         // sweeps past the whole range
  float w = 0.05;
  float gone = smoothstep(front + w, front - w, field);
  float a;
  vec3 col;
  if (uMode < 0.5) {
    a = 1.0 - gone;
    col = vec3(1.0);
  } else {
    a = (1.0 - gone) * smoothstep(1.4 * w, 0.0, abs(field - front)) * 0.45;
    col = uEdge;
  }
  gl_FragColor = vec4(col * a, a);              // premultiplied
}
`;

const cssColorToRgb = (css) => {
  const probe = document.createElement("canvas").getContext("2d");
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
};

// Mask resolution (width in px). The front is soft noise, so a small mask
// scaled up to the section reads the same as a full-size one and is cheap
// to hand to CSS on every scroll step.
const MASK_WIDTH = 256;
// Pre-rendered mode (phones): a few dozen masks are kept decoded in memory,
// so they are smaller (~10 MB in all); the soft front still reads the same.
const FRAME_MASK_WIDTH = 144;
const FRAME_COUNT = 40;

// Draws into `canvas` (shown stretched over the section) and returns
// { draw(progress) -> mask data URL, resize(), destroy(), failed(),
// prepare() }, or
// null without WebGL.
//
// The program is compiled and linked here, but nothing that needs the
// result (status, attribute/uniform locations) is touched until the first
// visible frame: querying it straight away made the main thread wait for the
// driver (~50–700 ms on Windows) during page load. By the time the section
// is reached the driver has finished in the background. If linking failed,
// failed() turns true and the caller falls back to a plain fade.
function createDissolve(canvas, edgeCss, frames = 0) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, DISSOLVE_VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, DISSOLVE_FRAGMENT));
  gl.linkProgram(program);

  // Set up on first use: null = not yet, then true (ready) or false (failed).
  let ready = null;
  let buffer = null;
  let uRes, uProgress, uMode;
  const init = () => {
    if (ready !== null) return ready;
    ready = !!gl.getProgramParameter(program, gl.LINK_STATUS);
    if (!ready) return false;
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    uRes = gl.getUniformLocation(program, "uRes");
    uProgress = gl.getUniformLocation(program, "uProgress");
    uMode = gl.getUniformLocation(program, "uMode");
    gl.uniform3fv(gl.getUniformLocation(program, "uEdge"), cssColorToRgb(edgeCss));
    return true;
  };

  const pass = (mode) => {
    gl.uniform1f(uMode, mode);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const setup = (p) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uProgress, p);
  };

  // Pre-rendered mode (`frames` > 0, used on phones): the dissolve runs in
  // `frames` steps whose masks are rendered, encoded and decoded ahead of
  // time (prepare()), in idle slices before the section is reached. While
  // scrolling, a step change only swaps in a ready, already-decoded mask and
  // redraws the small red edge. Encoding a PNG on every scroll step and
  // having it decoded a frame later was what made the dissolve lag and
  // flicker on phones. Until a step's mask is ready it is rendered live.
  const quantise = (p) => (frames ? Math.round(p * frames) / frames : p);
  let cache = null; // step index -> decoded mask URL
  let images = []; // keeps the decoded masks alive
  let job = 0;
  let wanted = false;
  const idle =
    window.requestIdleCallback ??
    ((cb) => setTimeout(() => cb({ timeRemaining: () => 8 }), 16));

  let last = 0;
  let shown = null; // { p, mask } last drawn
  const draw = (raw) => {
    last = raw;
    const p = quantise(raw);
    if (p <= 0 || !init()) {
      shown = null;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return null;
    }
    // Same step as already on screen: nothing to redraw.
    if (frames && shown && shown.p === p && (shown.cached || !cache?.[Math.round(p * frames)]))
      return shown.mask;
    // The step's mask, or failing that the nearest ready one (up to two
    // steps away) — rendering live mid-scroll is what we're avoiding.
    let cached = null;
    let at = p;
    if (frames && cache) {
      const k = Math.round(p * frames);
      for (const d of [0, -1, 1, -2, 2]) {
        if (cache[k + d]) {
          cached = cache[k + d];
          at = (k + d) / frames;
          break;
        }
      }
    }
    setup(at);
    let mask = cached;
    if (!mask) {
      // Mask first, read straight back (same task, so the buffer is
      // intact), then the red edge, which is what the canvas displays.
      pass(0);
      mask = canvas.toDataURL("image/png");
    }
    pass(1);
    shown = { p, mask, cached: !!cached };
    return mask;
  };

  const prepare = () => {
    wanted = true;
    if (!frames || cache || !init()) return;
    const id = ++job;
    cache = [];
    let k = 1;
    const step = (deadline) => {
      if (id !== job) return;
      do {
        setup(k / frames);
        pass(0);
        const url = canvas.toDataURL("image/png");
        const img = new Image();
        img.src = url;
        images.push(img);
        const index = k;
        img.decode().then(
          () => {
            if (id === job) cache[index] = url;
          },
          () => {}
        );
        k++;
      } while (k <= frames && deadline.timeRemaining() > 4);
      // Put back what the canvas should be showing (same task, so the
      // masks drawn above never reach the screen).
      shown = null;
      draw(last);
      if (k <= frames) idle(step);
    };
    idle(step);
  };

  const resize = () => {
    const ratio = canvas.clientHeight / Math.max(1, canvas.clientWidth);
    const width = frames ? FRAME_MASK_WIDTH : MASK_WIDTH;
    canvas.width = width;
    canvas.height = Math.max(1, Math.round(width * ratio));
    // Masks depend on the canvas shape: render them again.
    job++;
    cache = null;
    images = [];
    shown = null;
    if (wanted) prepare();
    return draw(last);
  };
  // The context itself is left alive: a canvas hands back the same context
  // on the next getContext(), so losing it would break a remount (e.g.
  // React Strict Mode's second effect run).
  const destroy = () => {
    job++;
    images = [];
    cache = null;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (buffer) gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
  const failed = () => ready === false;
  return { draw, resize, destroy, failed, prepare };
}

export default function EndToEndSolutions() {
  const sectionRef = useRef(null);
  const overlayRef = useRef(null);
  const holdRef = useRef(null);
  const tailRef = useRef(null);
  const canvasRef = useRef(null);
  const headlineRef = useRef(null);
  const headingRef = useRef(null);
  const hintRef = useRef(null);
  const ghostRef = useRef(null);
  // Dissolve progress (0–1), written by the pin effect, read by the demo.
  const dissolveRef = useRef(0);
  const nodeRefs = useRef({});
  const lineRefs = useRef([]);

  useEffect(() => {
    gsap.registerPlugin(SplitText);
    const canvas = canvasRef.current;
    const networkMq = window.matchMedia("(min-width: 1280px)");
    const magneticMq = window.matchMedia(
      "(min-width: 1280px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );

    const nodes = NODES.map((n) => ({ id: n.id, el: nodeRefs.current[n.id] }));
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    nodes.forEach((n) => {
      n.toX = gsap.quickTo(n.el, "x", { duration: 0.8, ease: "power3.out" });
      n.toY = gsap.quickTo(n.el, "y", { duration: 0.8, ease: "power3.out" });
    });

    // Current box of a node's red label in canvas coordinates: its laid-out
    // position (offsetLeft/Top ignore transforms) plus the node's live GSAP
    // offset. Lines attach to the label only, so they run through the
    // transparent description text rather than stopping short of it.
    // (The node is absolutely positioned, so the label's offsets are
    // relative to the node and the node's own offset is added on.)
    const box = (node) => {
      const el = node.el;
      const label = el.firstElementChild;
      const w = label.offsetWidth;
      const h = label.offsetHeight;
      return {
        cx: el.offsetLeft + label.offsetLeft + w / 2 + gsap.getProperty(el, "x"),
        cy: el.offsetTop + label.offsetTop + h / 2 + gsap.getProperty(el, "y"),
        hw: w / 2,
        hh: h / 2,
      };
    };

    // One shared per-frame pass: every line is re-derived from the current
    // node boxes and trimmed to their edges, so lines can never lag or
    // detach while nodes move, resize or re-flow.
    const updateLines = () => {
      EDGES.forEach(([a, b], i) => {
        const line = lineRefs.current[i];
        if (!line) return;
        const A = box(byId[a]);
        const B = box(byId[b]);
        const dx = B.cx - A.cx;
        const dy = B.cy - A.cy;
        const tA = exitDistance(A.hw, A.hh, dx, dy);
        const tB = exitDistance(B.hw, B.hh, dx, dy);
        if (tA + tB >= 1) {
          line.setAttribute("visibility", "hidden"); // boxes overlap
          return;
        }
        line.setAttribute("visibility", "visible");
        // A line is only as visible as the fainter of its two nodes, so it
        // fades in with them during the pop-in.
        line.style.opacity = Math.min(
          gsap.getProperty(byId[a].el, "opacity"),
          gsap.getProperty(byId[b].el, "opacity")
        );
        line.setAttribute("x1", (A.cx + dx * tA).toFixed(1));
        line.setAttribute("y1", (A.cy + dy * tA).toFixed(1));
        line.setAttribute("x2", (B.cx - dx * tB).toFixed(1));
        line.setAttribute("y2", (B.cy - dy * tB).toFixed(1));
      });
    };

    // Run the line pass only while the section is on screen in the
    // network (xl) layout.
    let visible = false;
    let ticking = false;
    const syncTicker = () => {
      const want = visible && networkMq.matches;
      if (want && !ticking) gsap.ticker.add(updateLines);
      if (!want && ticking) gsap.ticker.remove(updateLines);
      ticking = want;
    };

    const release = () =>
      nodes.forEach((n) => {
        n.toX(0);
        n.toY(0);
      });

    // New random arrangement (network layout only). Falls back to the
    // reference positions in NODES if no clean fit is found.
    const shuffleLayout = () => {
      if (!networkMq.matches) return;
      const c = canvas.getBoundingClientRect();
      const h = headlineRef.current.getBoundingClientRect();
      const sizes = nodes.map(({ el }) => ({
        w: el.offsetWidth,
        h: el.offsetHeight,
        lw: el.firstElementChild.offsetWidth,
        lh: el.firstElementChild.offsetHeight,
      }));
      const headline = {
        l: h.left - c.left,
        t: h.top - c.top,
        r: h.right - c.left,
        b: h.bottom - c.top,
      };
      // The canvas is capped to the viewport height, so on short windows
      // there's less room: retry with tighter spacing before falling back.
      const spots =
        [28, 16, 6].reduce(
          (found, spacing) =>
            found ?? randomLayout(sizes, c.width, c.height, headline, spacing),
          null
        ) ?? NODES;
      nodes.forEach(({ el }, i) => {
        el.style.setProperty("--x", `${spots[i].x}%`);
        el.style.setProperty("--y", `${spots[i].y}%`);
      });
    };

    // Nodes start hidden and pop in, one by one in random order, each time
    // the section comes into view; they hide again once it has fully left,
    // so the next visit gets a fresh layout and a fresh pop-in.
    const els = nodes.map((n) => n.el);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    gsap.set(els, { autoAlpha: 0, scale: 0.6 });

    // Heading: letters slide in from the left out of per-letter masks, one
    // after another, arriving in Dostan red and easing back to their own
    // colour (muted grey / off-white). The heading opts out of the
    // site-wide TextReveal (data-reveal-skip) so the two never compete.
    // Words are split too so the heading still wraps between words only.
    const split = SplitText.create(headingRef.current, {
      type: "words,chars",
      mask: "chars",
    });
    const chars = split.chars;
    gsap.set(chars, { xPercent: -110 });
    const accent = getComputedStyle(document.documentElement)
      .getPropertyValue("--color-accent")
      .trim();

    let shown = false;
    let popTween = null;
    let headingTl = null;
    // Idle demo hooks, assigned once the demo is set up further down.
    let scheduleDemo = () => {};
    let cancelDemo = () => {};
    const reveal = () => {
      shown = true;
      release();
      shuffleLayout();
      if (reducedMotion.matches) {
        gsap.set(els, { autoAlpha: 1, scale: 1 });
        gsap.set(chars, { xPercent: 0 });
        scheduleDemo();
        return;
      }
      headingTl = gsap
        .timeline()
        .to(chars, {
          xPercent: 0,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.04,
        })
        .from(
          chars,
          {
            color: accent,
            duration: 0.7,
            ease: "power1.inOut",
            stagger: 0.04,
            clearProps: "color",
          },
          0.35
        );
      popTween = gsap.to(els, {
        autoAlpha: 1,
        scale: 1,
        duration: 0.7,
        delay: 0.25,
        ease: "back.out(1.7)",
        stagger: { each: 0.12, from: "random" },
      });
      scheduleDemo();
    };
    const conceal = () => {
      shown = false;
      popTween?.kill();
      headingTl?.kill();
      cancelDemo();
      release();
      gsap.set(els, { autoAlpha: 0, scale: 0.6 });
      gsap.set(chars, { xPercent: -110, clearProps: "color" });
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (!visible && shown) conceal();
        if (visible && !shown && entry.intersectionRatio >= 0.3) reveal();
        syncTicker();
      },
      { threshold: [0, 0.3] }
    );
    io.observe(canvas);

    // Magnetic pull towards a point in canvas coordinates — driven by the
    // real pointer, or by the idle demo's ghost cursor.
    const magnetAt = (px, py) => {
      nodes.forEach((n) => {
        const el = n.el;
        const rx = px - (el.offsetLeft + el.offsetWidth / 2);
        const ry = py - (el.offsetTop + el.offsetHeight / 2);
        const dist = Math.hypot(rx, ry);
        if (dist >= RADIUS) {
          n.toX(0);
          n.toY(0);
          return;
        }
        const falloff = 1 - dist / RADIUS;
        let ox = rx * PULL * falloff;
        let oy = ry * PULL * falloff;
        const len = Math.hypot(ox, oy);
        if (len > MAX_OFFSET) {
          ox = (ox / len) * MAX_OFFSET;
          oy = (oy / len) * MAX_OFFSET;
        }
        n.toX(ox);
        n.toY(oy);
      });
    };

    // Real pointer. The first deliberate movement hands control over from
    // the idle demo for the rest of the page visit. Movement is measured
    // between events, because scrolling over a resting cursor also emits
    // pointer events at an unchanged position — those mustn't count.
    let userInteracted = false;
    let lastPointer = null;
    const onMove = (e) => {
      if (!magneticMq.matches) return;
      const moved =
        lastPointer &&
        Math.hypot(e.clientX - lastPointer.x, e.clientY - lastPointer.y) > 3;
      lastPointer = { x: e.clientX, y: e.clientY };
      if (!userInteracted) {
        if (!moved) return;
        userInteracted = true;
        stopDemo(true);
      }
      const rect = canvas.getBoundingClientRect();
      magnetAt(e.clientX - rect.left, e.clientY - rect.top);
    };
    const onLeave = () => {
      lastPointer = null;
      if (userInteracted) release();
    };

    // Hover emphasis: the hovered node, its lines and its direct neighbours.
    const setActive = (id, on) => {
      const flag = (el) =>
        on ? el.setAttribute("data-active", "") : el.removeAttribute("data-active");
      const related = (el) =>
        on ? el.setAttribute("data-related", "") : el.removeAttribute("data-related");
      flag(byId[id].el);
      EDGES.forEach(([a, b], i) => {
        if (a !== id && b !== id) return;
        flag(lineRefs.current[i]);
        related(byId[a === id ? b : a].el);
      });
    };
    const enterHandlers = nodes.map((n) => {
      const enter = () => setActive(n.id, true);
      const leave = () => setActive(n.id, false);
      n.el.addEventListener("pointerenter", enter);
      n.el.addEventListener("pointerleave", leave);
      return () => {
        n.el.removeEventListener("pointerenter", enter);
        n.el.removeEventListener("pointerleave", leave);
      };
    });

    // Idle demo (pointer devices, network layout): after the pop-in, a
    // ghost cursor glides from node to node doing what a visitor's cursor
    // would — pulling each node with the same magnet and lighting up its
    // connections with the same hover emphasis — under a short hint. It
    // ends for good on the visitor's first real movement in the section,
    // pauses while the section dissolves away, and restarts on each new
    // visit until then.
    const ghost = ghostRef.current;
    const ghostRing = ghost.firstElementChild;
    const hint = hintRef.current;
    gsap.set(ghost, { autoAlpha: 0, xPercent: -50, yPercent: -50 });
    gsap.set(hint, { autoAlpha: 0 });
    let demoCall = null;
    let demoTween = null;
    let demoNode = null;
    let lastDemoId = null;

    const canDemo = () =>
      shown && !userInteracted && magneticMq.matches && !reducedMotion.matches;
    const labelCentre = ({ el }) => {
      const label = el.firstElementChild;
      return {
        x: el.offsetLeft + label.offsetLeft + label.offsetWidth / 2,
        y: el.offsetTop + label.offsetTop + label.offsetHeight / 2,
      };
    };
    const clearDemoNode = () => {
      if (demoNode) setActive(demoNode.id, false);
      demoNode = null;
    };
    const demoStep = () => {
      demoCall = null;
      if (!canDemo()) return;
      // Hold still while the section is dissolving into the next one.
      if (dissolveRef.current > 0) {
        demoCall = gsap.delayedCall(0.8, demoStep);
        return;
      }
      // Any node but the one just visited.
      const pool = nodes.filter((n) => n.id !== lastDemoId);
      const target = pool[Math.floor(Math.random() * pool.length)];
      lastDemoId = target.id;
      // Settle near one end of the label (still on it): the magnet is
      // weakest dead centre, so this is where the pull reads clearly.
      const c = labelCentre(target);
      const reach = target.el.firstElementChild.offsetWidth / 2 - 14;
      const to = {
        x: c.x + (Math.random() < 0.5 ? -reach : reach),
        y: c.y + gsap.utils.random(-4, 4),
      };
      const from = { x: gsap.getProperty(ghost, "x"), y: gsap.getProperty(ghost, "y") };
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      demoTween = gsap.to(ghost, {
        x: to.x,
        y: to.y,
        duration: gsap.utils.clamp(1.1, 2.2, distance / 450),
        ease: "power2.inOut",
        onUpdate: () => magnetAt(gsap.getProperty(ghost, "x"), gsap.getProperty(ghost, "y")),
        onComplete: () => {
          demoNode = target;
          setActive(target.id, true);
          // A small "press" on arrival.
          gsap.fromTo(
            ghostRing,
            { scale: 1 },
            { scale: 0.75, duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 }
          );
          demoCall = gsap.delayedCall(1.4, () => {
            clearDemoNode();
            demoStep();
          });
        },
      });
    };
    const startDemo = () => {
      demoCall = null;
      if (!canDemo()) return;
      // Set off from just below the hint, so the two read together.
      const h = hint.getBoundingClientRect();
      const c = canvas.getBoundingClientRect();
      gsap.set(ghost, {
        x: h.left - c.left + h.width / 2,
        y: h.bottom - c.top + 28,
      });
      gsap.to(ghost, { autoAlpha: 1, duration: 0.5 });
      demoStep();
    };
    const stopDemo = (hideHint) => {
      demoCall?.kill();
      demoTween?.kill();
      demoCall = null;
      demoTween = null;
      clearDemoNode();
      gsap.to(ghost, { autoAlpha: 0, duration: 0.3 });
      if (hideHint) gsap.to(hint, { autoAlpha: 0, duration: 0.4 });
    };
    // Called from reveal(): the hint follows the heading, the demo the pop-in.
    scheduleDemo = () => {
      if (userInteracted || !magneticMq.matches) return;
      gsap.to(hint, { autoAlpha: 1, duration: 0.6, delay: reducedMotion.matches ? 0 : 1.3 });
      demoCall = gsap.delayedCall(2.4, startDemo);
    };
    cancelDemo = () => {
      stopDemo(false);
      gsap.killTweensOf([ghost, hint]);
      gsap.set([ghost, hint], { autoAlpha: 0 });
    };

    const onLayoutChange = () => {
      release();
      if (shown) shuffleLayout();
      syncTicker();
    };

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    networkMq.addEventListener("change", onLayoutChange);
    magneticMq.addEventListener("change", onLayoutChange);

    return () => {
      io.disconnect();
      if (ticking) gsap.ticker.remove(updateLines);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      cancelDemo();
      networkMq.removeEventListener("change", onLayoutChange);
      magneticMq.removeEventListener("change", onLayoutChange);
      enterHandlers.forEach((off) => off());
      popTween?.kill();
      headingTl?.kill();
      split.revert();
      gsap.killTweensOf(els);
      gsap.set(els, { clearProps: "transform,opacity,visibility" });
    };
  }, []);

  // Pin + dissolve reveal of the next section (see HOLD_VH above).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const section = sectionRef.current;
    const overlay = overlayRef.current;
    const hold = holdRef.current;

    const edgeCss = getComputedStyle(document.documentElement)
      .getPropertyValue("--color-accent")
      .trim();
    // Phones and touch screens use the pre-rendered dissolve (see
    // createDissolve): same look, no per-step PNG encoding or decoding.
    const phone = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    const dissolve = createDissolve(overlay, edgeCss, phone ? FRAME_COUNT : 0);

    // Render the steps in idle time, so they are ready before the dissolve
    // starts: a few seconds after the page settles, or sooner once the
    // section is within three screens of the viewport.
    let prepIo = null;
    let prepTimer = null;
    if (phone && dissolve) {
      const start = () => {
        clearTimeout(prepTimer);
        prepIo.disconnect();
        dissolve.prepare();
      };
      prepIo = new IntersectionObserver(([entry]) => entry.isIntersecting && start(), {
        rootMargin: "0px 0px 300% 0px",
      });
      prepIo.observe(section);
      prepTimer = setTimeout(start, 3000);
    }

    // Only touch the style when the mask actually changes (a repeated step
    // hands back the same URL).
    let maskUrl = null;
    const setMask = (url) => {
      if (url === maskUrl) return;
      maskUrl = url;
      const value = url ? `url(${url})` : "";
      section.style.maskImage = value;
      section.style.webkitMaskImage = value;
    };
    section.style.maskSize = section.style.webkitMaskSize = "100% 100%";
    section.style.maskRepeat = section.style.webkitMaskRepeat = "no-repeat";

    let current = -1;
    const setProgress = (p) => {
      // Skip sub-pixel steps; always land exactly on the ends.
      if (Math.abs(p - current) < 0.003 && p !== 0 && p !== 1) return;
      current = p;
      dissolveRef.current = p;
      // No WebGL (or the dissolve shader failed): a plain fade instead.
      const mask = dissolve ? dissolve.draw(p) : null;
      if (!dissolve || dissolve.failed()) section.style.opacity = 1 - p;
      else {
        setMask(mask);
        // Fully dissolved: opacity rather than visibility alone, since the
        // SVG lines set visibility="visible" on themselves and would
        // otherwise still paint.
        section.style.opacity = p >= 1 ? "0" : "";
      }
      // Nothing left to hit-test either.
      section.style.visibility = p >= 1 ? "hidden" : "";
    };
    dissolve?.resize();
    setProgress(0);

    // Pinned by its bottom edge with CSS sticky (the section is at least a
    // viewport tall, so all of it stays in view): it sticks once its bottom
    // reaches the viewport's, while the hold spacer and then the next
    // section scroll up underneath it. The wrapper carries a viewport-tall
    // dissolve spacer that keeps it stuck during the dissolve, cancelled by
    // an equal negative margin so the next section rises into it — the page
    // layout is exactly as without the pin.
    //
    // Sticky rather than a GSAP pin: the browser positions a sticky element
    // on the compositor, in step with every scroll, whether Lenis drives it
    // (wheel) or it is native (touch). A transform pin trails native touch
    // scrolling by a frame, so on phones the section shook and showed a
    // gap below it; a position: fixed pin is recorded as a full-viewport
    // layout shift (CLS 1.0). Sticky does neither.
    //
    // The offset is measured against the large viewport (lvh), which stays
    // the same while a phone's address bar slides in and out. Measured
    // against the current viewport (innerHeight) it changed with the bar,
    // so every bar movement mid-scroll re-positioned the stuck section and
    // made it jump. With the bar showing, the section's bottom padding sits
    // behind the bar instead. It only depends on the section's own height.
    const wrapper = section.parentElement;
    const tail = tailRef.current;
    const stick = () => {
      const h = section.offsetHeight;
      section.style.top = `min(0px, calc(100vh - ${h}px))`; // fallback
      section.style.top = `min(0px, calc(100lvh - ${h}px))`;
    };
    section.style.position = "sticky";
    wrapper.style.marginBottom = `-${DISSOLVE_SVH}svh`;
    stick();

    // Progress only. Measured on the hold spacer, which (unlike the stuck
    // section) never moves within the page: its top enters the viewport
    // bottom exactly when the section sticks.
    const trigger = ScrollTrigger.create({
      trigger: hold,
      start: "top bottom",
      end: () => `+=${hold.offsetHeight + tail.offsetHeight}`,
      invalidateOnRefresh: true,
      onRefresh: stick,
      onUpdate: (self) =>
        setProgress(
          gsap.utils.clamp(
            0,
            1,
            (self.scroll() - self.start - hold.offsetHeight) / tail.offsetHeight
          )
        ),
    });
    ScrollTrigger.refresh();

    const ro = new ResizeObserver(() => {
      stick();
      if (dissolve) setMask(dissolve.resize());
    });
    ro.observe(overlay);

    return () => {
      ro.disconnect();
      prepIo?.disconnect();
      clearTimeout(prepTimer);
      trigger.kill();
      dissolve?.destroy();
      dissolveRef.current = 0;
      setMask(null);
      for (const prop of ["maskSize", "webkitMaskSize", "maskRepeat", "webkitMaskRepeat", "opacity", "visibility", "position", "top"])
        section.style[prop] = "";
      wrapper.style.marginBottom = "";
    };
  }, []);

  // The wrapper is the sticky section's containing block: the section stays
  // stuck until the wrapper's bottom (end of the dissolve spacer) arrives.
  return (
    <div>
      <section
        ref={sectionRef}
        id="end-to-end-solutions"
        className="relative z-10 flex min-h-screen flex-col justify-center bg-ink px-[2rem] py-[3.5rem] sm:py-[5rem] lg:py-[6rem] text-surface xl:pb-[3rem] xl:pt-[7rem]"
      >
        <canvas
          ref={overlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        />
        <div
          ref={canvasRef}
          className="flex flex-col gap-12 xl:relative xl:block xl:h-[min(calc((100vw_-_4rem)*750/1556),calc(100svh_-_10rem))] xl:[container-type:inline-size]"
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible xl:block"
          >
            {EDGES.map(([a, b], i) => (
              <line
                key={`${a}-${b}`}
                ref={(el) => (lineRefs.current[i] = el)}
                visibility="hidden"
                className="stroke-line/40 transition-[stroke] duration-300 data-[active]:stroke-line"
                strokeWidth="1"
              />
            ))}
          </svg>

          {/* Idle demo ghost cursor: a ring with the brand-red centre. */}
          <div
            ref={ghostRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute left-0 top-0 z-10 hidden xl:block"
          >
            <span className="block size-7 rounded-full border-[1.5px] border-surface/85 bg-surface/15" />
            <span className="absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
          </div>

          {/* Central headline: static, never moved by the pointer. */}
          <div
            ref={headlineRef}
            className="flex flex-col gap-4 xl:pointer-events-none xl:absolute xl:left-1/2 xl:top-[38%] xl:w-[41cqw] xl:-translate-x-1/2 xl:items-center xl:text-center">
            <h1
              ref={headingRef}
              data-reveal-skip
              className="text-3xl leading-tight sm:text-4xl lg:text-5xl xl:text-[clamp(2.25rem,3.1cqw,3.5rem)]">
              <span className="text-line">End To End</span> Solution
            </h1>
            <p
              data-reveal
              className="text-lg leading-tight text-surface/60 sm:max-w-md xl:max-w-none xl:text-[clamp(1rem,1.16cqw,1.25rem)]"
            >
              From individual machines to complete processing systems, DOSTAN
              delivers engineered solutions designed around your production
              requirements.
            </p>
            {/* Pointer hint for the idle demo — not a <p>, so the site-wide
                TextReveal leaves it to the demo's own fade. */}
            <div
              ref={hintRef}
              aria-hidden="true"
              className="invisible hidden items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-surface/45 xl:flex"
            >
              <span className="relative flex size-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-accent/70" />
                <span className="relative size-1.5 rounded-full bg-accent" />
              </span>
              Move your cursor across the network
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 xl:contents">
            {NODES.map((node) => (
              <div
                key={node.id}
                ref={(el) => (nodeRefs.current[node.id] = el)}
                style={{ "--x": `${node.x}%`, "--y": `${node.y}%` }}
                className={`group/node xl:absolute xl:left-[var(--x)] xl:top-[var(--y)] xl:text-[clamp(11px,0.9cqw,14px)] ${
                  node.description ? "xl:w-[17cqw]" : "xl:w-max"
                }`}
              >
                <span className="inline-block bg-accent px-[0.7em] py-[0.45em] font-mono text-sm uppercase tracking-[0.06em] text-surface transition-[filter] duration-300 group-data-[active]/node:brightness-115 xl:text-[1em]">
                  {node.label}
                </span>
                {node.description && (
                  <p className="mt-[0.9em] text-sm leading-snug text-surface/60 transition-colors duration-300 group-data-[active]/node:text-surface/85 group-data-[related]/node:text-surface/75 xl:text-[1em]">
                    {node.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* Hold: scrolls up under the pinned section before the next section
          follows it in (see HOLD_VH). Not needed without the pin. */}
      <div
        ref={holdRef}
        aria-hidden="true"
        style={{ height: `${HOLD_VH}svh` }}
        className="motion-reduce:hidden"
      />
      {/* Dissolve: the next section rises over this spacer (the wrapper's
          negative margin pulls it up) while the section stays stuck. */}
      <div
        ref={tailRef}
        aria-hidden="true"
        style={{ height: `${DISSOLVE_SVH}svh` }}
        className="motion-reduce:hidden"
      />
    </div>
  );
}
