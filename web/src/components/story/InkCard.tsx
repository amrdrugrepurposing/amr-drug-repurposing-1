import type { ReactNode } from "react";

import { Mark } from "@/components/shell/Mark";

/**
 * The ink title card that opens the long editorial pages (methodology and
 * credits): paper type on ink, a faint dot field, and the page's own
 * drawing on the right. Its text rises in on arrival (story.css, reduced
 * motion respected).
 */
export function InkCard({ kicker, figure, children }: { kicker: string; figure?: ReactNode; children: ReactNode }) {
  return (
    <section className="amr-ink-card amr-ink-hero relative grid items-center gap-10 overflow-hidden rounded-feature bg-ink px-6 py-12 text-paper md:px-12 md:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12 lg:px-16 lg:py-20">
      <div className="relative">
        <p className="m-0 font-mono text-[11px] uppercase tracking-[0.18em] text-paper/60">{kicker}</p>
        {children}
      </div>
      {figure ? <div className="relative">{figure}</div> : null}
    </section>
  );
}

/** The project's mark, clipped to its disc, for use inside a drawing. */
export function MarkDisc({ x, y, size, className, clip }: { x: number; y: number; size: number; className?: string; clip: string }) {
  return (
    <svg className={className} x={x} y={y} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <clipPath id={clip}>
        <circle cx={size / 2} cy={size / 2} r={size / 2} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Mark size={size} />
      </g>
    </svg>
  );
}

/**
 * Methodology: many medicines pass three gates (a model, docking, the
 * evidence check) and few remain as leads. A schematic: the dot counts are
 * drawn, not measured.
 */
export function Sieve() {
  const GATES = [
    { x: 168, label: "Model" },
    { x: 278, label: "Docking" },
    { x: 388, label: "Evidence" },
  ];
  // Columns of dots between the gates, thinning out: 6x8, then 3x5, 2x3, 1.
  const field: { x: number; y: number; c: number }[] = [];
  const block = (x0: number, cols: number, rows: number, c: number) => {
    const step = 22;
    const y0 = 172 - ((rows - 1) * step) / 2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) field.push({ x: x0 + i * 20, y: y0 + j * step, c });
  };
  block(24, 6, 8, 0);
  block(196, 3, 5, 1);
  block(306, 2, 3, 2);
  return (
    <svg
      viewBox="0 0 480 320"
      className="amr-sieve block h-auto w-full"
      role="img"
      aria-label="Schematic: many approved medicines pass a model, docking and an evidence check, and a few remain as leads for the laboratory. Drawn, not measured."
    >
      {GATES.map((g, i) => (
        <g key={g.label} className="amr-sieve-gate" style={{ ["--i" as string]: i }}>
          <line x1={g.x} y1="72" x2={g.x} y2="272" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="3 5" />
          <text className="amr-ink-label" x={g.x} y="52" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="13" fill="currentColor" fillOpacity="0.7" letterSpacing="0.5">
            {g.label}
          </text>
        </g>
      ))}
      {field.map((d, k) => (
        <circle
          key={k}
          className="amr-sieve-dot"
          cx={d.x}
          cy={d.y}
          r="3.2"
          fill="currentColor"
          fillOpacity={0.3 + d.c * 0.18}
          style={{ ["--i" as string]: d.c }}
        />
      ))}
      <g className="amr-sieve-lead">
        <circle cx="436" cy="172" r="15" fill="none" stroke="var(--ink-ochre)" strokeOpacity="0.5" />
        <circle cx="436" cy="172" r="6" fill="var(--ink-ochre)" />
      </g>
    </svg>
  );
}
