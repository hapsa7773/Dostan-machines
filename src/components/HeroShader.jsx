"use client";

import { useEffect, useRef } from "react";

// Hero background: dark, polished pleats of curved glass. Each strip has
// its own curved surface normal, so it is lit like real glass — a shadowed
// groove beside each recessed gap, a crisp specular streak, soft sheen and brighter
// Fresnel edges — and stays visible even where no colour passes through.
// Industrial-red light flows through the glass: on every strip, travelling
// pulses (warm orange-red leading edge, restrained amber core, a tail
// cooling through industrial red and crimson to burgundy) move along its full length at their own
// speed and phase, bending into a crescent across the strip; which strips
// are lit drifts slowly sideways. Time-driven, independent of scroll.
//
// Look-at: with a mouse, the glass turns very slightly towards the cursor
// (tiny tilt and offset, the key light swings a touch and the light inside
// parallaxes a little more than the surface), damped, easing back to rest
// when the cursor leaves the hero. Touch input is ignored.
//
// One fullscreen triangle, one cheap fragment shader (no textures, no noise
// loops). Device resolution with DPR and pixel caps so the strip edges stay crisp;
// ~30 fps, paused while the hero is off screen; reduced motion renders one
// still frame with no pointer response. Without WebGL a pre-rendered still
// of the same shader is shown.

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;   // damped cursor offset, -1..1 (0 = rest)

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Iridescent ramp: 0 = warm leading edge, 1 = cool trailing tail.
vec3 irid(float k) {
  vec3 c = vec3(0.96, 0.36, 0.07);                                   // bright warm orange
  c = mix(c, vec3(1.00, 0.52, 0.14), smoothstep(0.00, 0.10, k));     // rich amber-orange glint
  c = mix(c, vec3(0.98, 0.34, 0.09), smoothstep(0.10, 0.30, k));     // glowing orange core
  c = mix(c, vec3(0.80, 0.11, 0.08), smoothstep(0.32, 0.54, k));     // industrial red
  c = mix(c, vec3(0.48, 0.04, 0.07), smoothstep(0.52, 0.76, k));     // dark crimson
  c = mix(c, vec3(0.23, 0.03, 0.05), smoothstep(0.74, 1.00, k));     // muted burgundy
  return c;
}

const float N = 5.45;        // strips per unit of height
const float E0 = 0.6;        // where the light's curve bottoms out across a strip
const float CURVE = 0.55;    // how strongly the light bends into a crescent

// One travelling pulse of refracted light. x is the wave's phase (0..1):
// a quick warm leading edge, a pale core, then a long tail cooling through
// pink and magenta to purple. Returns colour * intensity.
vec3 pulse(float f, float tail) {
  float x = fract(f);
  float a = smoothstep(0.0, 0.07, x) * exp(-max(x - 0.07, 0.0) / tail);
  return irid(clamp((x - 0.015) / (tail * 2.6), 0.0, 1.0)) * a;
}

void main() {
  float unit = min(uRes.y, uRes.x * 0.85);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / unit;   // y up
  vec2 uv = gl_FragCoord.xy / uRes;
  float hN = uRes.y / unit;
  float tall = smoothstep(1.0, 1.8, hN);
  float t = uTime;
  vec2 ptr = uPointer;

  // ---- look-at: the glass turns slightly towards the cursor ---------------
  float ang = -ptr.x * 0.03;
  p = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * p;
  p -= ptr * vec2(0.018, 0.012);

  // ---- strip field --------------------------------------------------------
  float w = 0.5 - p.y / hN;                          // 0 at the top, 1 at the bottom
  float s = p.x + (0.33 * w + 0.20 * w * w) * hN - (0.215 * hN - 0.215);
  s += 0.010 * sin(p.y * 2.7 + t * 0.23);
  float fs = s * N;
  float id = floor(fs);
  float u = fract(fs);                               // 0 = rim on the left, 1 = next rim
  float px = N * 1.3 / unit;

  // ---- glass material: each strip is a curved, polished pleat -------------
  // Local strip direction (it leans more towards the bottom), and a surface
  // normal that rolls across the strip like a shallow cylinder.
  float phi = atan(0.33 + 0.40 * w);
  vec2 across = vec2(cos(phi), -sin(phi));
  // Each strip is its own piece of glass: a slightly different curvature
  // and tone, so neighbours never read as one continuous sheet.
  float hs = hash(vec2(id, 1.93));
  float theta = mix(-1.15, 0.95, u) + (hs - 0.5) * 0.28;
  float tone = 0.80 + 0.40 * hash(vec2(id, 5.17));
  vec3 n = normalize(vec3(across * sin(theta), cos(theta)));
  // Key light from the upper left; it swings a little with the cursor so
  // the highlights slide across the strips.
  vec3 L = normalize(vec3(-0.55 + ptr.x * 0.08, 0.60 + ptr.y * 0.06, 0.75));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float ndl = max(dot(n, L), 0.0);
  float ndh = max(dot(n, H), 0.0);
  float spec = pow(ndh, 90.0);                       // crisp streak
  float sheen = pow(ndh, 10.0);                      // soft polish around it
  float fres = pow(1.0 - n.z, 3.0);                  // edges reflect more
  // Groove under the rim (the previous strip overlaps this one) and the
  // surface turning away before the next rim.
  float ao = smoothstep(0.0, 0.20, u) * (1.0 - 0.45 * smoothstep(0.80, 1.0, u));
  // Broad light falloff across the picture keeps it cinematic.
  float stage = 0.45 + 0.55 * smoothstep(-0.9, 0.5, p.y * 0.8 - s * 0.35 + 0.25);

  // Near-black charcoal glass with warm-neutral reflections.
  vec3 glassBase = vec3(0.044, 0.039, 0.040);
  vec3 col = glassBase * (0.30 + 1.30 * ndl) * ao * tone;
  col += vec3(0.27, 0.23, 0.22) * sheen * 0.30 * ao * stage * tone;
  col += vec3(0.80, 0.76, 0.73) * spec * 0.45 * stage * tone;
  col += vec3(0.20, 0.15, 0.14) * fres * 0.35 * stage;

  // ---- iridescent light flowing through the glass ------------------------
  // Light sits slightly deeper than the surface, so it parallaxes a touch
  // more with the cursor.
  float e = 1.0 - u;
  float de = e - E0;
  float v = p.y - ptr.y * 0.012 - (de < 0.0 ? CURVE : CURVE * 1.6) * de * de;
  float h1 = hash(vec2(id, 7.13));
  float h2 = hash(vec2(id, 3.71));
  // Two waves per strip travel along its full length at their own speed and
  // phase; the leading edge is warm, the tail cools to purple.
  // Pulses travel down the strips (the cool tail trails above the warm
  // edge, as light refracts through the curve).
  vec3 lightA = pulse(v * 0.62 + t * (0.040 + 0.030 * h1) + h1, 0.16);
  vec3 lightB = pulse(v * 0.38 + t * (0.022 + 0.018 * h2) + h2 + 0.5, 0.22);
  // Which strips are lit drifts slowly sideways across the glass.
  float sRim = (id + 1.0) / N;
  float drift = sin(sRim * 1.7 - t * 0.085 + 1.3 * sin(t * 0.041 + sRim * 0.8));
  float envH = 0.18 + 0.82 * smoothstep(-0.35, 0.95, drift);
  envH *= 0.75 + 0.25 * sin(t * 0.29 + h2 * 6.283);
  // The light fills the curved face of the strip, strongest where the glass
  // turns towards the next rim, and dims in the groove.
  float fill = (0.12 + 0.88 * smoothstep(0.98, 0.30, e)) * smoothstep(0.0, 0.10, u);
  vec3 light = (lightA * 1.15 + lightB * 0.75) * envH * fill;
  // Refraction: brighter where the surface faces the viewer less (edges).
  col += light * (0.85 + 0.6 * fres) * 1.6;
  // Warm spill: the light softly illuminates the surrounding glass of its
  // strip (wider, dimmer, picked up by the polish), so the orange glows
  // into the surface rather than sitting on it as a flat band.
  vec3 spill = (lightA * 1.15 + lightB * 0.75) * envH * smoothstep(0.0, 0.25, u);
  col += spill * (0.10 + 0.45 * sheen) * ao * vec3(1.0, 0.82, 0.62);

  // ---- separation: recessed gaps, not drawn lines ------------------------
  // Between neighbouring strips sits a narrow dark recess. The rounded edge
  // of the strip just before it catches a soft highlight (its own, varying
  // per strip and along its length, tinted by the light inside), and the
  // next strip shows a faint lip as it emerges from the gap.
  float r = min(u, 1.0 - u);
  float recess = exp(-pow(r / (1.7 * px), 2.0));
  col *= 1.0 - 0.92 * recess;
  float edgeLight = (0.35 + 0.65 * smoothstep(-0.6, 0.45, p.y + 0.35 * s)) * (0.6 + 0.4 * hs);
  float bevel = exp(-pow((e - 3.2 * px) / (1.5 * px), 2.0));
  col += (vec3(0.30, 0.27, 0.26) * edgeLight + light * 0.45) * bevel * 0.55;
  float lip = exp(-pow((u - 3.0 * px) / (1.2 * px), 2.0));
  col += vec3(0.16, 0.14, 0.14) * lip * edgeLight * 0.35;

  // Soft shoulder: bright orange rolls off smoothly instead of clipping.
  // Applied to the brightest channel and scaled uniformly, so the hue stays
  // amber-orange rather than drifting to yellow.
  float mx = max(col.r, max(col.g, col.b));
  float over = max(mx - 0.68, 0.0);
  col *= (mx - over + over / (1.0 + over * 1.8)) / max(mx, 1e-4);

  // Calm typography area, vignette, dither.
  float scrim = smoothstep(0.62, 0.04, uv.y) * mix(smoothstep(0.92, 0.3, uv.x), 1.0, tall);
  col *= 1.0 - 0.55 * scrim;
  vec2 c = uv - 0.5;
  col *= 1.0 - 0.7 * dot(c, c);
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;

  gl_FragColor = vec4(col, 1.0);
}
`;

// The rims are hairlines, so render at device resolution — but never above
// 1.5x DPR or ~2.6 megapixels (large 4K screens scale up slightly instead).
const MAX_DPR = 1.5;
const MAX_PIXELS = 2.6e6;
const FALLBACK = "/images/hero/glass-strips.webp";
const FRAME_MS = 1000 / 30;
// How quickly the glass follows the cursor (higher = snappier).
const POINTER_DAMPING = 2.5;

// Compile/link status is NOT queried here: asking for it straight away
// makes the main thread wait for the driver (~150–220 ms on Windows/ANGLE).
// The program is checked once it has finished (see waitForProgram).
function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

// Calls back once the program has finished compiling and linking. With
// KHR_parallel_shader_compile the driver works in the background and we poll
// its completion each frame instead of blocking; without it, the status query
// simply blocks as before. Returns a cancel function.
function waitForProgram(gl, program, done) {
  const ext = gl.getExtension("KHR_parallel_shader_compile");
  if (!ext) {
    done(gl.getProgramParameter(program, gl.LINK_STATUS));
    return () => {};
  }
  let raf = 0;
  const poll = () => {
    if (gl.getProgramParameter(program, ext.COMPLETION_STATUS_KHR)) {
      raf = 0;
      done(gl.getProgramParameter(program, gl.LINK_STATUS));
    } else {
      raf = requestAnimationFrame(poll);
    }
  };
  poll();
  return () => cancelAnimationFrame(raf);
}

// onReady fires once: after the first frame is drawn, or straight away if
// WebGL isn't available (the still fallback then fades in on its own).
export default function HeroShader({ onReady }) {
  const canvasRef = useRef(null);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ready = () => onReadyRef.current?.();
    // No WebGL (or the shader won't build): show a still of the same scene.
    const fallback = () => {
      canvas.style.background = `#08090a url(${FALLBACK}) center / cover no-repeat`;
      canvas.style.opacity = "1";
      ready();
    };
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return fallback();

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    const release = () => {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };

    // Set up drawing once the program is ready (see waitForProgram).
    let teardown = null;
    const cancelWait = waitForProgram(gl, program, (linked) => {
      if (!linked) {
        release();
        fallback();
        return;
      }
      teardown = start();
    });

    return () => {
      cancelWait();
      if (teardown) teardown();
      else release();
      // The context itself is kept: React Strict Mode re-runs this effect
      // on the same canvas in development, and a lost context won't return.
    };

    function start() {
      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      const uRes = gl.getUniformLocation(program, "uRes");
      const uTime = gl.getUniformLocation(program, "uTime");
      const uPointer = gl.getUniformLocation(program, "uPointer");

      const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      let reduced = reducedQuery.matches;
      let visible = true;
      let raf = 0;
      let lastDraw = 0;
      // Advances only while drawing, so the motion resumes where it paused.
      let time = 0;
      // Cursor offset (-1..1 across the hero): the target follows the mouse,
      // the drawn value eases towards it.
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

      const draw = () => {
        gl.uniform1f(uTime, time);
        gl.uniform2f(uPointer, pointer.x, pointer.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      const resize = () => {
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        let scale = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        scale = Math.min(scale, Math.sqrt(MAX_PIXELS / Math.max(1, cw * ch)));
        const w = Math.max(1, Math.round(cw * scale));
        const h = Math.max(1, Math.round(ch * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        // Always set: in development Strict Mode re-runs this effect with a
        // new program on an already-sized canvas.
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uRes, w, h);
        draw();
      };

      const frame = (now) => {
        raf = 0;
        if (!visible || reduced) return;
        if (now - lastDraw >= FRAME_MS) {
          const dt = Math.min(now - lastDraw, 100) / 1000;
          time += dt;
          const ease = 1 - Math.exp(-dt * POINTER_DAMPING);
          pointer.x += (pointer.tx - pointer.x) * ease;
          pointer.y += (pointer.ty - pointer.y) * ease;
          lastDraw = now;
          draw();
        }
        raf = requestAnimationFrame(frame);
      };
      const play = () => {
        if (raf || !visible || reduced) return;
        lastDraw = performance.now();
        raf = requestAnimationFrame(frame);
      };
      const stop = () => {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      };

      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) play();
        else stop();
      });
      observer.observe(canvas);

      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);

      const onMotion = () => {
        reduced = reducedQuery.matches;
        if (reduced) stop();
        else play();
      };
      reducedQuery.addEventListener("change", onMotion);

      // Mouse only: touch and pen never move the glass. Outside the hero the
      // target returns to rest, and the damping eases the glass back.
      const onPointerMove = (e) => {
        if (e.pointerType !== "mouse") return;
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
        pointer.tx = inside ? x * 2 - 1 : 0;
        pointer.ty = inside ? 1 - y * 2 : 0;
      };
      const onPointerLeave = () => {
        pointer.tx = 0;
        pointer.ty = 0;
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave);

      resize();
      play();
      // Shown only once it has drawn, so a failure anywhere above leaves the
      // hero's own dark background rather than an opaque black canvas.
      canvas.style.opacity = "1";
      ready();

      return () => {
        stop();
        observer.disconnect();
        resizeObserver.disconnect();
        reducedQuery.removeEventListener("change", onMotion);
        window.removeEventListener("pointermove", onPointerMove);
        document.documentElement.removeEventListener("pointerleave", onPointerLeave);
        gl.deleteBuffer(buffer);
        release();
      };
    }
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block h-full w-full opacity-0" />;
}
