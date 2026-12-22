"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { LibraryFieldEntry, LibraryFieldStatus } from "@/lib/queries/repurposing";

/**
 * The overview's opening: the approved-medicine library itself, one capsule
 * per medicine, set around the headline the way type wraps a picture.
 *
 * It is a chart, not a texture. Every capsule is one medicine, grouped by the
 * states the dashboard's funnel counts, so each group's area is its share of
 * the library. The candidates are the ones that turn: an old medicine, a new
 * question. Pointing
 * at a capsule names it, and opening it opens that medicine's dossier.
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

/** Column by column from the words outward: what was set aside, then what stays. */
const ORDER: LibraryFieldStatus[] = ["below", "antimicrobial", "review", "candidate"];

/** The angle a candidate turns to: the site's turned capsule. */
const TURN = -0.6;
/** Clear space kept around the words, in px. */
const PAD_X = 22;
const PAD_Y = 14;

type Cap = { x: number; y: number; delay: number; wob: number };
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
  const [only, setOnly] = useState<LibraryFieldStatus | null>(null);
  const [named, setNamed] = useState<{ i: number; pinned: boolean; x: number; y: number; below: boolean } | null>(null);
  const [meds, setMeds] = useState<LibraryFieldEntry[] | null>(null);
  // What the drawing loop reads; React state would restart it.
  const live = useRef({ only, meds, hot: -1, wake: () => {}, hit: (() => -1) as (x: number, y: number) => number, at: (() => null) as (i: number) => Cap | null });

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
    const C = { ink: color("ink"), rule: color("rule-strong"), indigo: color("computational"), ochre: color("accent"), paper: color("paper") };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    let W = 0;
    let H = 0;
    let cw = 0;
    let ch = 0;
    let ox = 0;
    let cols = 0;
    let caps: Cap[] = [];
    let slot = new Int32Array(0);
    let frame = 0;
    let turnedAt = 0;
    let pointer: { x: number; y: number } | null = null;
    const S = live.current;

    /** The boxes of the words themselves, so the field follows their ragged edge. */
    const words = (): Rect[] => {
      const o = box.getBoundingClientRect();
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

    const layout = () => {
      W = box.clientWidth;
      H = box.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Nothing sits above, below or left of the words on a wide screen: the
      // field starts where the text ends and runs clean to the far edge.
      const wide = W >= 768;
      const rects = words();
      const clear = rects.map((r, i) => ({
        ...r,
        l: 0,
        t: i === 0 ? 0 : r.t,
        b: wide && i === rects.length - 1 ? H : r.b,
      }));
      // The largest cell at which every medicine still has a place.
      for (cw = 44; cw > 5; cw -= 0.25) {
        ch = cw * 0.62;
        cols = Math.floor(W / cw);
        const rows = Math.floor(H / ch);
        ox = (W - cols * cw) / 2;
        caps = [];
        slot = new Int32Array(cols * rows).fill(-1);
        // Down each column, then on to the next; on a phone, along each row.
        for (let j = 0; j < cols * rows && caps.length < total; j++) {
          const col = wide ? Math.floor(j / rows) : j % cols;
          const row = wide ? j % rows : Math.floor(j / cols);
          const x = ox + (col + 0.5) * cw;
          const y = (row + 0.5) * ch;
          if (clear.some((r) => x > r.l && x < r.r && y > r.t && y < r.b)) continue;
          slot[row * cols + col] = caps.length;
          caps.push({ x, y, delay: (x / W) * 700 + (y / H) * 300, wob: 0 });
        }
        if (caps.length === total) break;
      }
      wake();
    };

    const capsule = (x: number, y: number, angle: number, s: LibraryFieldStatus | null, alpha: number) => {
      const w = cw * 0.74;
      const h = w * 0.45;
      const line = Math.max(0.8, cw * 0.055);
      g.globalAlpha = alpha;
      g.translate(x, y);
      g.rotate(angle);
      const tone = s === "candidate" ? C.indigo : s === "antimicrobial" ? C.ochre : s === "below" ? C.rule : C.ink;
      if (s === "candidate" || s === "antimicrobial") {
        g.fillStyle = tone;
        g.beginPath();
        g.roundRect(0, -h / 2, w / 2, h, [0, h / 2, h / 2, 0]);
        g.fill();
      }
      g.strokeStyle = tone;
      g.lineWidth = line;
      g.setLineDash(s === "review" ? [line * 2, line * 1.6] : []);
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, h / 2);
      g.moveTo(0, -h / 2);
      g.lineTo(0, h / 2);
      g.stroke();
      g.rotate(-angle);
      g.translate(-x, -y);
    };

    const draw = (now: number) => {
      frame = 0;
      const list = S.meds;
      if (list && !turnedAt) turnedAt = now;
      let moving = false;
      g.clearRect(0, 0, W, H);
      const reach = Math.max(70, cw * 5);
      for (let i = 0; i < caps.length; i++) {
        const c = caps[i];
        const s = list?.[i]?.[2] ?? null;
        let t = 0;
        if (s) {
          t = still.matches ? 1 : Math.min(1, Math.max(0, (now - turnedAt - 250 - c.delay) / 620));
          if (t < 1) moving = true;
        }
        const eased = 1 - (1 - t) ** 3;
        // Capsules near the pointer lean away from it and settle back.
        let want = 0;
        if (pointer && !still.matches) {
          const dx = c.x - pointer.x;
          const d = Math.hypot(dx, c.y - pointer.y);
          if (d < reach) want = (1 - d / reach) * 0.9 * (dx < 0 ? -1 : 1);
        }
        c.wob += (want - c.wob) * 0.16;
        if (Math.abs(want - c.wob) > 0.004) moving = true;
        else c.wob = want;
        const lit = !S.only || s === S.only;
        const angle = (s === "candidate" ? TURN * eased : 0) + c.wob;
        capsule(c.x, c.y, angle, t > 0 ? s : null, (lit ? 1 : 0.14) * (t > 0 ? 0.35 + 0.65 * eased : 0.35));
      }
      g.globalAlpha = 1;
      if (S.hot >= 0 && caps[S.hot]) {
        g.strokeStyle = C.ink;
        g.lineWidth = 1.5;
        g.setLineDash([]);
        g.beginPath();
        g.arc(caps[S.hot].x, caps[S.hot].y, cw * 0.62, 0, Math.PI * 2);
        g.stroke();
      }
      if (moving) wake();
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    S.wake = wake;
    S.at = (i) => caps[i] ?? null;
    S.hit = (x, y) => {
      const col = Math.floor((x - ox) / cw);
      const row = Math.floor(y / ch);
      return col < 0 || col >= cols || row < 0 ? -1 : (slot[row * cols + col] ?? -1);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const o = box.getBoundingClientRect();
      pointer = { x: e.clientX - o.left, y: e.clientY - o.top };
      wake();
    };
    const leave = () => {
      pointer = null;
      wake();
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    const ro = new ResizeObserver(layout);
    ro.observe(box);
    document.fonts.ready.then(layout);
    return () => {
      cancelAnimationFrame(frame);
      frame = -1;
      ro.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, [total]);

  const point = (e: React.PointerEvent | React.MouseEvent, pinned: boolean) => {
    const o = canvas.current!.getBoundingClientRect();
    const i = live.current.hit(e.clientX - o.left, e.clientY - o.top);
    const c = live.current.at(i);
    const show = c && live.current.meds?.[i] ? i : -1;
    if (show === live.current.hot && !pinned) return show;
    live.current.hot = show;
    live.current.wake();
    setNamed(c && show >= 0 ? { i, pinned, x: Math.min(Math.max(c.x, 120), o.width - 120), y: c.y, below: c.y < 80 } : null);
    return show;
  };
  const forget = () => {
    live.current.hot = -1;
    live.current.wake();
    setNamed(null);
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

      <div className="amr-field-legend">
        <p className="m-0 text-[14px] leading-snug text-ink-2">
          <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink">Approved-medicine library</span>
          <span className="mt-1.5 block">
            One capsule, one medicine: {total.toLocaleString("en-GB")} from the FDA Orange Book.
          </span>
        </p>
        <ul className="m-0 grid list-none grid-cols-2 gap-x-6 p-0 lg:grid-cols-4">
          {keys.map((k) => (
            <li key={k.key}>
              <button
                type="button"
                className="amr-field-key"
                aria-pressed={only === k.key}
                onClick={() => setOnly(only === k.key ? null : k.key)}
              >
                <Glyph s={k.key} />
                <span>
                  <span className={`block font-display text-[24px] font-semibold tabular-nums leading-none tracking-[-0.025em] ${k.key === "candidate" ? "text-computational" : "text-ink"}`}>
                    {counts[k.key].toLocaleString("en-GB")}
                  </span>
                  <span className="mt-1 block text-[13px] leading-snug text-ink-2">{k.text}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The capsule each legend entry stands for, as the field draws it. */
function Glyph({ s }: { s: LibraryFieldStatus }) {
  const tone = { candidate: "computational", antimicrobial: "accent", review: "ink", below: "rule-strong" }[s];
  const filled = s === "candidate" || s === "antimicrobial";
  return (
    <svg viewBox="0 0 32 24" width="32" height="24" aria-hidden="true" className="shrink-0">
      <g transform={s === "candidate" ? "rotate(-34 16 12)" : undefined} stroke={`var(--color-${tone})`} strokeWidth="1.6" fill="none">
        {filled ? <path d="M16 6.5h6a5.5 5.5 0 0 1 0 11h-6Z" fill={`var(--color-${tone})`} /> : null}
        <rect x="4" y="6.5" width="24" height="11" rx="5.5" strokeDasharray={s === "review" ? "3 2.4" : undefined} />
        <path d="M16 6.5v11" />
      </g>
    </svg>
  );
}
