"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { LibraryFieldEntry, LibraryFieldStatus } from "@/lib/queries/repurposing";

/**
 * The overview's opening: the approved-medicine library itself, one capsule
 * per medicine, scattered across the opening and then gathering into a single
 * great capsule beside the words.
 *
 * It is a chart, not a texture. Every capsule is one medicine, and its state
 * is the state the dashboard's funnel counts. One half of the great capsule
 * holds what was set aside, the other the repurposing candidates, so its seam
 * falls where the counts put it. Pointing at a capsule names it, and opening
 * it opens that medicine's dossier.
 *
 * The canvas is hidden from assistive technology: its counts are the legend
 * beneath it, in text, and every medicine is reachable through the search.
 */

const LABEL: Record<LibraryFieldStatus, string> = {
  candidate: "Repurposing candidate",
  antimicrobial: "Already an antimicrobial",
  review: "Needs review",
  below: "Below the listing mark",
};

/** Along the great capsule, end to end: what was set aside, then what stays. */
const ORDER: LibraryFieldStatus[] = ["below", "antimicrobial", "review", "candidate"];

/** Clear space kept around the words, in px. */
const PAD_X = 28;
const PAD_Y = 22;
/** How long the gathering takes, and how far its start is spread, in ms. */
const GATHER = 1100;
const SPREAD = 700;

/** Where a capsule is tested along its body, in quarters of its half length: the ends meet a word first. */
const ALONG = [-4, 4, 0, -2, 2, -3, 3, -1, 1];

/** One place: at rest (x, y), and where it starts (sx, sy). */
type Cap = { x: number; y: number; sx: number; sy: number; delay: number; wob: number };
type Rect = { l: number; t: number; r: number; b: number };

export function LibraryField({
  total,
  counts,
  threshold,
  children,
}: {
  total: number;
  counts: Record<LibraryFieldStatus, number>;
  threshold: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const candidates = counts.candidate;
  const [only, setOnly] = useState<LibraryFieldStatus | null>(null);
  const [named, setNamed] = useState<{ i: number; pinned: boolean; x: number; y: number; below: boolean } | null>(null);
  const [meds, setMeds] = useState<LibraryFieldEntry[] | null>(null);
  // What the drawing loop reads; React state would restart it.
  const live = useRef({ only, over: null as LibraryFieldStatus | null, meds, hot: -1, wake: () => {}, hit: (() => -1) as (x: number, y: number) => number, at: (() => null) as (i: number) => Cap | null });

  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/library", { signal: ac.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: LibraryFieldEntry[] | null) => d && setMeds(d.sort((a, b) => ORDER.indexOf(a[2]) - ORDER.indexOf(b[2]))))
      // Without it the field stays a plain library; the legend holds the counts.
      .catch(() => {});
    return () => ac.abort();
  }, []);

  useEffect(() => {
    live.current.only = only;
    live.current.meds = meds;
    live.current.wake();
  }, [only, meds]);

  useEffect(() => {
    const box = root.current;
    const cv = canvas.current;
    const g = cv?.getContext("2d");
    if (!box || !cv || !g) return;

    const css = getComputedStyle(document.documentElement);
    const color = (n: string) => css.getPropertyValue(`--color-${n}`).trim();
    const C = { ink: color("ink"), rule: color("rule-strong"), indigo: color("computational"), ochre: color("accent") };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    let W = 0;
    let H = 0;
    let cw = 0;
    let cell = 0;
    let ratio = 1;
    let stamps: Record<string, HTMLCanvasElement> = {};
    let stale = true;
    let last = 0;
    // How lit each group is; eased, so moving between groups never cuts.
    const lit: Record<string, number> = { below: 1, antimicrobial: 1, review: 1, candidate: 1 };
    let tilt = 0;
    let caps: Cap[] = [];
    let frame = 0;
    let turnedAt = 0;
    let pointer: { x: number; y: number } | null = null;
    const S = live.current;

    /** The boxes of the words themselves, so the field follows their ragged edge. */
    const words = (): Rect[] => {
      const o = cv.getBoundingClientRect();
      const out: Rect[] = [];
      for (const el of box.querySelectorAll("[data-clear]")) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = el.getAttribute("data-clear") === "box" ? [el.getBoundingClientRect()] : [...range.getClientRects()];
        for (const r of rects) {
          if (r.width > 0) out.push({ l: r.left - o.left - PAD_X, t: r.top - o.top - PAD_Y, r: r.right - o.left + PAD_X, b: r.bottom - o.top + PAD_Y });
        }
      }
      return out;
    };

    let laidOut = "";
    const layout = () => {
      const width = document.documentElement.clientWidth;
      const height = box.clientHeight;
      const rects = words();
      // A font or a late size report that moved nothing asks for the same field again.
      const key = [width, height, window.devicePixelRatio, ...rects.flatMap((r) => [r.l, r.t, r.r, r.b])].join();
      if (key === laidOut) return;
      laidOut = key;
      W = width;
      H = height;
      // Not laid out yet (a hidden or collapsing page): wait for the next size.
      if (W < 200 || H < 200) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      // The largest tilted capsule that clears the words and the edges.
      const wide = W >= 768;
      tilt = wide ? -0.56 : -0.86;
      const [ux, uy] = [Math.cos(tilt), Math.sin(tilt)];
      const half = 0.56; // half the straight body, in diameters
      const M = 14;
      /** 0 when it fits, else how far it must move before it could. */
      const blocked = (cx: number, cy: number, D: number) => {
        for (const k of ALONG) {
          const px = cx + ux * half * D * (k / 4);
          const py = cy + uy * half * D * (k / 4);
          if (px - D / 2 < M || px + D / 2 > W - M || py - D / 2 < M || py + D / 2 > H - M) return 1;
          let short = 0;
          for (const r of rects) {
            short = Math.max(short, D / 2 - Math.hypot(Math.max(r.l - px, 0, px - r.r), Math.max(r.t - py, 0, py - r.b)));
          }
          if (short > 0) return short;
        }
        return 0;
      };
      const place = (D: number) => {
        const fits: [number, number][] = [];
        for (let x = W - M - D / 2; x > D / 2; x -= 8) {
          for (let y = D / 2; y < H; ) {
            const short = blocked(x, y, D);
            if (!short) fits.push([x, y]);
            y += 8 * Math.max(1, Math.ceil(short / 8));
          }
        }
        // Of the places it fits, the one nearest the middle of them all.
        return fits.length ? { x: fits.reduce((s, f) => s + f[0], 0) / fits.length, y: fits.reduce((s, f) => s + f[1], 0) / fits.length, D } : null;
      };
      // Whatever clears at one size clears at every smaller one: halve the gap.
      let at: { x: number; y: number; D: number } | null = null;
      for (let lo = 60, hi = Math.min(W, H) - 2 * M; hi - lo > 4; ) {
        const D = (lo + hi) / 2;
        const found = place(D);
        if (found) [at, lo] = [found, D];
        else hi = D;
      }
      if (!at) return;

      // Fill it row by row along its own axis, at the largest cell that still
      // gives every medicine a place; spare places are given up at the rim.
      const seam = at.D * 0.03;
      const R = at.D / 2;
      const body = half * at.D - seam;
      const fill = (each: (u: number, v: number, rim: number) => void) => {
        const ch = cw * 0.6;
        const nu = Math.ceil((body + R) / cw);
        const nv = Math.ceil(R / ch);
        for (let i = -nu; i < nu; i++) {
          for (let j = -nv; j <= nv; j++) {
            const u = (i + 0.5) * cw;
            const v = j * ch;
            const rim = R - Math.hypot(Math.max(0, Math.abs(u) - body), v) - ch * 0.5;
            if (rim > 0) each(u, v, rim);
          }
        }
      };
      // The search only counts; the places are made once, at the size it finds.
      // No cell can be larger than an equal share of the capsule's area.
      for (cw = Math.sqrt((Math.PI * R * R + 4 * body * R) / (total * 0.6)); cw > 3; cw -= 0.05) {
        let n = 0;
        fill(() => n++);
        if (n >= total) break;
      }
      let places: { u: number; v: number; rim: number }[] = [];
      fill((u, v, rim) => places.push({ u, v, rim }));
      places = places.sort((a, b) => b.rim - a.rim).slice(0, total).sort((a, b) => a.u - b.u || a.v - b.v);
      const aside = total - candidates;
      caps = places.map((p, i) => {
        const u = p.u + (i < aside ? -seam : seam);
        // A fixed scatter over the whole opening (golden-ratio sequences), so
        // every visit starts from the same loose library.
        const sx = ((i * 0.754877666) % 1) * W;
        const sy = ((i * 0.569840291) % 1) * H;
        return { x: at!.x + u * ux - p.v * uy, y: at!.y + u * uy + p.v * ux, sx, sy, delay: (i / total) * SPREAD, wob: 0 };
      });
      // Each state is drawn once and then stamped, so a frame of 1,761 moving
      // capsules costs 1,761 image copies and no path work.
      const w = cw * 0.84;
      const h = w * 0.45;
      const line = Math.max(0.7, cw * 0.06);
      cell = Math.ceil(w + 4);
      const scale = dpr * 2;
      stamps = {};
      for (const s of [null, ...ORDER]) {
        const c = document.createElement("canvas");
        c.width = c.height = cell * scale;
        const q = c.getContext("2d")!;
        q.scale(scale, scale);
        q.translate(cell / 2, cell / 2);
        const tone = s === "candidate" ? C.indigo : s === "antimicrobial" ? C.ochre : s === "review" ? C.ink : C.rule;
        if (s === "candidate" || s === "antimicrobial") {
          q.fillStyle = tone;
          q.beginPath();
          q.roundRect(0, -h / 2, w / 2, h, [0, h / 2, h / 2, 0]);
          q.fill();
        }
        q.strokeStyle = tone;
        q.lineWidth = line;
        q.setLineDash(s === "review" ? [line * 2, line * 1.6] : []);
        q.beginPath();
        q.roundRect(-w / 2, -h / 2, w, h, h / 2);
        q.moveTo(0, -h / 2);
        q.lineTo(0, h / 2);
        q.stroke();
        stamps[s ?? "plain"] = c;
      }
      ratio = dpr;
    };

    const capsule = (x: number, y: number, angle: number, s: LibraryFieldStatus | null, alpha: number) => {
      const cos = Math.cos(angle) * ratio;
      const sin = Math.sin(angle) * ratio;
      g.globalAlpha = alpha;
      g.setTransform(cos, sin, -sin, cos, x * ratio, y * ratio);
      g.drawImage(stamps[s ?? "plain"], -cell / 2, -cell / 2, cell, cell);
    };

    const draw = (now: number) => {
      frame = 0;
      // Measured in the frame that paints it, so several causes cost one layout.
      if (stale) {
        stale = false;
        layout();
      }
      if (!caps.length) return;
      const list = S.meds;
      if (list && !turnedAt) turnedAt = now;
      let moving = false;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, W, H);
      const near = Math.max(70, cw * 5);
      const dt = Math.min(48, now - last);
      last = now;
      const chosen = S.over ?? S.only;
      for (const s of ORDER) {
        const goal = !chosen || s === chosen ? 1 : 0;
        lit[s] = still.matches || Math.abs(goal - lit[s]) < 0.004 ? goal : lit[s] + (goal - lit[s]) * (1 - Math.exp(-dt / 110));
        if (lit[s] !== goal) moving = true;
      }
      for (let i = 0; i < caps.length; i++) {
        const c = caps[i];
        const s = list?.[i]?.[2] ?? null;
        let t = 0;
        if (s) {
          t = still.matches ? 1 : Math.min(1, Math.max(0, (now - turnedAt - 200 - c.delay) / GATHER));
          if (t < 1) moving = true;
        }
        const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
        // Capsules near the pointer lean away from it and settle back.
        let want = 0;
        if (pointer && !still.matches) {
          const dx = c.x - pointer.x;
          const d = Math.hypot(dx, c.y - pointer.y);
          if (d < near) want = (1 - d / near) * 0.9 * (dx < 0 ? -1 : 1);
        }
        c.wob += (want - c.wob) * 0.16;
        if (Math.abs(want - c.wob) > 0.004) moving = true;
        else c.wob = want;
        capsule(
          c.sx + (c.x - c.sx) * eased,
          c.sy + (c.y - c.sy) * eased,
          tilt * eased + c.wob,
          t > 0 ? s : null,
          (0.14 + 0.86 * (s ? lit[s] : 1)) * (0.3 + 0.7 * eased),
        );
      }
      g.globalAlpha = 1;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (S.hot >= 0 && caps[S.hot]) {
        g.strokeStyle = C.ink;
        g.lineWidth = 1.5;
        g.setLineDash([]);
        g.beginPath();
        g.arc(caps[S.hot].x, caps[S.hot].y, Math.max(cw * 0.62, 7), 0, Math.PI * 2);
        g.stroke();
      }
      if (moving) wake();
      else last = performance.now();
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    S.wake = wake;
    S.at = (i) => caps[i] ?? null;
    S.hit = (x, y) => {
      let best = -1;
      let near = Math.max(cw * 0.6, 7);
      caps.forEach((c, i) => {
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < near) [best, near] = [i, d];
      });
      return best;
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const o = cv.getBoundingClientRect();
      pointer = { x: e.clientX - o.left, y: e.clientY - o.top };
      wake();
    };
    const leave = () => {
      pointer = null;
      wake();
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    const resized = () => {
      // The field runs to both edges of the window, past the page's own column.
      // Measured rather than 100vw, which counts the scrollbar and overflows.
      // Set at once: a canvas still at the old width would widen the page.
      cv.style.width = `${document.documentElement.clientWidth}px`;
      cv.style.left = `${-box.getBoundingClientRect().left}px`;
      stale = true;
      wake();
    };
    const ro = new ResizeObserver(resized);
    ro.observe(box);
    ro.observe(document.documentElement);
    document.fonts.ready.then(resized);
    return () => {
      cancelAnimationFrame(frame);
      frame = -1;
      ro.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, [total, candidates]);

  const point = (e: React.PointerEvent | React.MouseEvent, pinned: boolean) => {
    const o = canvas.current!.getBoundingClientRect();
    const inset = root.current!.getBoundingClientRect().left - o.left;
    const i = live.current.hit(e.clientX - o.left, e.clientY - o.top);
    const c = live.current.at(i);
    const show = c && live.current.meds?.[i] ? i : -1;
    if (show === live.current.hot && !pinned) return show;
    live.current.hot = show;
    live.current.wake();
    setNamed(c && show >= 0 ? { i, pinned, x: Math.min(Math.max(c.x, 120), o.width - 120) - inset, y: c.y, below: c.y < 80 } : null);
    return show;
  };
  const forget = () => {
    live.current.hot = -1;
    live.current.wake();
    setNamed(null);
  };

  const light = (key: LibraryFieldStatus | null) => {
    live.current.over = key;
    live.current.wake();
  };

  const touch = useRef(false);
  const med = named && meds ? meds[named.i] : null;
  const keys: { key: LibraryFieldStatus; text: string }[] = [
    { key: "candidate", text: "repurposing candidates" },
    { key: "antimicrobial", text: "already antimicrobials" },
    { key: "review", text: "needing review" },
    { key: "below", text: `with no score ${threshold}` },
  ];

  return (
    <div className="amr-field">
      <div ref={root} className="amr-field-stage" onPointerLeave={() => !named?.pinned && forget()}>
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="amr-field-canvas"
          data-pointing={med ? "" : undefined}
          onPointerDown={(e) => {
            touch.current = e.pointerType !== "mouse";
          }}
          onPointerMove={(e) => e.pointerType === "mouse" && point(e, false)}
          onClick={(e) => {
            const i = point(e, touch.current);
            // A mouse already sees the name; a finger gets it first, as a link.
            if (!touch.current && i >= 0) router.push(`/investigate/${live.current.meds![i][0]}`);
          }}
        />
        {children}
        {named && med ? (
          <Link
            href={`/investigate/${med[0]}`}
            prefetch={false}
            tabIndex={-1}
            aria-hidden="true"
            className="amr-field-tip"
            data-pinned={named.pinned ? "" : undefined}
            data-below={named.below ? "" : undefined}
            style={{ left: named.x, top: named.y }}
          >
            <span className="block font-display text-[15px] font-semibold leading-tight">{med[1]}</span>
            <span className="mt-0.5 block font-mono text-[11px] opacity-75">
              {LABEL[med[2]]}
              {named.pinned ? " · open →" : ""}
            </span>
          </Link>
        ) : null}
      </div>

      {/* The key: one capsule per group, in the finish the field draws it in.
          Pointing at one lights its medicines above; pressing keeps them lit. */}
      <div className="amr-field-legend">
        <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
          <span className="font-display text-[17px] font-semibold tracking-[-0.01em] text-ink">Approved-medicine library</span>
          <span className="text-[14px] text-ink-2">
            One capsule, one medicine: {total.toLocaleString("en-GB")} from the FDA Orange Book.
          </span>
        </p>
        <ul className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-3">
          {keys.map((k) => (
            <li key={k.key}>
              <button
                type="button"
                className="amr-field-key"
                data-group={k.key}
                aria-pressed={only === k.key}
                onClick={() => setOnly(only === k.key ? null : k.key)}
                onPointerEnter={(e) => e.pointerType === "mouse" && light(k.key)}
                onPointerLeave={() => light(null)}
              >
                <span className="amr-field-key-n">{counts[k.key].toLocaleString("en-GB")}</span>
                <span className="amr-field-key-t">{k.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
