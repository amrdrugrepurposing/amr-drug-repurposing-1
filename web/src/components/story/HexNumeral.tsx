"use client";

import { useEffect, useRef } from "react";

/** How many structures one hexagon stands for. */
export const PER_HEX = 10;

/** A hexagon's corners, point upwards, on a unit circle. */
const CORNERS = Array.from({ length: 6 }, (_, k) => [Math.cos((k / 6) * Math.PI * 2 + Math.PI / 6), Math.sin((k / 6) * Math.PI * 2 + Math.PI / 6)] as const);

/**
 * A figure set in the thing it counts: the numeral's own letterforms, filled
 * with hexagons, each one standing for ten structures and coloured by source.
 * The parts run left to right in the order given, so the reader sees how much
 * of the figure each source makes up.
 *
 * The text itself is always in the page; the canvas only covers it once drawn.
 */
export function HexNumeral({ text, parts }: { text: string; parts: { key: string; value: number; color: string }[] }) {
  const word = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spec = JSON.stringify(parts);

  useEffect(() => {
    const el = word.current;
    const cv = canvas.current;
    const g = cv?.getContext("2d");
    if (!el || !cv || !g) return;
    const list: { key: string; value: number; color: string }[] = JSON.parse(spec);
    const root = getComputedStyle(document.documentElement);
    const owner = list.flatMap((p) => Array<number>(Math.round(p.value / PER_HEX)).fill(list.indexOf(p)));
    const tones = list.map((p) => root.getPropertyValue(`--color-${p.color}`).trim());
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const section = el.closest("section");
    let pts: { x: number; y: number }[] = [];
    let pitch = 0;
    let stamps: HTMLCanvasElement[] = [];
    let W = 0;
    let H = 0;
    let frame = 0;
    let start = 0;
    let only = -1;
    let last = 0;
    // How lit each source is, 0 to 1. Each eases to its goal from wherever it
    // is, so moving between rows never cuts or restarts.
    const lit = list.map(() => 1);

    const layout = () => {
      W = el.offsetWidth;
      H = el.offsetHeight;
      if (W < 40) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The letterforms, as a stencil.
      const s = document.createElement("canvas");
      s.width = W;
      s.height = H;
      const p = s.getContext("2d", { willReadFrequently: true })!;
      const css = getComputedStyle(el);
      p.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      if ("letterSpacing" in p) p.letterSpacing = css.letterSpacing;
      p.textBaseline = "alphabetic";
      const m = p.measureText(text);
      p.fillText(text, 0, (H + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      const ink = p.getImageData(0, 0, W, H).data;
      const isInk = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H && ink[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 127;
      // The largest lattice on which every hexagon still falls inside a letter.
      // The inked area says roughly how large that is; the search starts there.
      let area = 0;
      for (let i = 3; i < ink.length; i += 4) if (ink[i] > 127) area++;
      for (pitch = Math.sqrt(area / (owner.length * 0.866)) * 1.03; pitch > 1.5; pitch -= 0.03) {
        pts = [];
        const row = pitch * 0.866;
        for (let j = 0; j * row < H; j++) {
          const y = (j + 0.5) * row;
          for (let x = (j % 2 ? 0.5 : 1) * pitch; x < W; x += pitch) if (isInk(x, y)) pts.push({ x, y });
        }
        if (pts.length >= owner.length) break;
      }
      // The few places left over are given up at the letters' edges, where a
      // missing hexagon does not read as a hole.
      const inside = (q: { x: number; y: number }) =>
        CORNERS.filter(([dx, dy]) => isInk(q.x + dy * pitch, q.y + dx * pitch)).length;
      pts = pts
        .map((q) => ({ q, n: inside(q) }))
        .sort((a, b) => b.n - a.n)
        .slice(0, owner.length)
        .map((e) => e.q)
        .sort((a, b) => a.x - b.x || a.y - b.y);
      // One hexagon per source, drawn once and stamped: no path work per frame.
      stamps = tones.map((tone) => {
        const c = document.createElement("canvas");
        c.width = c.height = Math.ceil(pitch * 1.06 * dpr * 2);
        const q = c.getContext("2d")!;
        const R = c.width / 2;
        q.fillStyle = tone;
        CORNERS.forEach(([dx, dy]) => q.lineTo(R + R * dx, R + R * dy));
        q.fill();
        return c;
      });
      wake();
    };

    const draw = (now: number) => {
      frame = 0;
      if (!start) return;
      el.dataset.drawn = "";
      g.clearRect(0, 0, W, H);
      let moving = false;
      const dt = Math.min(48, now - last);
      last = now;
      lit.forEach((v, i) => {
        const goal = only < 0 || i === only ? 1 : 0;
        lit[i] = still.matches || Math.abs(goal - v) < 0.004 ? goal : v + (goal - v) * (1 - Math.exp(-dt / 110));
        if (lit[i] !== goal) moving = true;
      });
      const since = now - start;
      for (let i = 0; i < pts.length; i++) {
        const q = pts[i];
        const t = still.matches ? 1 : Math.min(1, Math.max(0, (since - (q.x / W) * 900) / 520));
        if (t < 1) moving = true;
        if (t === 0) continue;
        const e = 1 - (1 - t) ** 3;
        const on = lit[owner[i]];
        const r = pitch * (0.3 + 0.23 * on) * e;
        g.globalAlpha = 0.22 + 0.78 * on;
        g.drawImage(stamps[owner[i]], q.x - r, q.y - (1 - e) * 26 - r, r * 2, r * 2);
      }
      g.globalAlpha = 1;
      if (moving) wake();
      else last = performance.now();
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    // Pointing at a source in the legend leaves only its hexagons lit.
    const over = (e: Event) => {
      const key = (e.target as Element).closest?.("[data-part]")?.getAttribute("data-part");
      const next = list.findIndex((p) => p.key === key);
      if (next !== only) {
        only = next;
        wake();
      }
    };
    section?.addEventListener("pointerover", over);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || start) return;
        start = performance.now();
        wake();
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    const ro = new ResizeObserver(layout);
    document.fonts.ready.then(() => ro.observe(el));
    return () => {
      cancelAnimationFrame(frame);
      frame = -1;
      io.disconnect();
      ro.disconnect();
      section?.removeEventListener("pointerover", over);
    };
  }, [spec, text]);

  return (
    <span className="amr-hexnum">
      <span ref={word} className="amr-hexnum-word">
        {text}
      </span>
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  );
}
