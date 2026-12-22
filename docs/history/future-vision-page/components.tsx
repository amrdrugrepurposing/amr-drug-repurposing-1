import type { ReactNode } from "react";

import { FEATURE_STATUS_LABEL, type FeatureStatus } from "@/lib/evidence";
import type { FutureItem, RoadmapStage } from "@/lib/future";

const SHAPE: Record<FeatureStatus, ReactNode> = {
  implemented: <circle cx="6" cy="6" r="4.5" fill="currentColor" />,
  "in-development": (
    <>
      <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 1.5a4.5 4.5 0 0 1 0 9z" fill="currentColor" />
    </>
  ),
  planned: <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />,
  "research-concept": <path d="M6 1 11 6 6 11 1 6z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 1.6" />,
  "requires-validation": <path d="M6 1.2 11 10.5H1z" fill="none" stroke="currentColor" strokeWidth="1.4" />,
};

/** Status as a small shape and a word, so it never rests on colour alone. */
export function StatusChip({ status }: { status: FeatureStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] text-muted">
      <svg viewBox="0 0 12 12" width="9" height="9" aria-hidden="true" style={{ color: status === "implemented" ? "var(--color-ink)" : "var(--color-muted)" }}>
        {SHAPE[status]}
      </svg>
      {FEATURE_STATUS_LABEL[status]}
    </span>
  );
}

/** One capability: a title, one line, and its status last. */
export function FeatureCard({
  item,
  feature = false,
  wide = false,
}: {
  item: FutureItem;
  feature?: boolean;
  /** Spans both phone columns: used to break the bento's rhythm. */
  wide?: boolean;
}) {
  return (
    <li
      className={`flex list-none flex-col gap-1.5 p-5 sm:p-6 ${
        feature
          ? "amr-card amr-card-lead col-span-2 sm:col-span-2 sm:p-8"
          : `amr-card ${wide ? "col-span-2 sm:col-span-1" : ""}`
      }`}
    >
      <p
        className={`m-0 font-display font-semibold leading-tight tracking-[-0.02em] text-ink ${
          feature ? "text-[clamp(22px,2.6vw,32px)]" : "text-[16px] sm:text-[18px]"
        }`}
      >
        {item.title}
      </p>
      <p className={`m-0 leading-snug text-ink-2 ${feature ? "max-w-[40ch] text-[15px] sm:text-[16px]" : "text-[13px] sm:text-[14px]"}`}>
        {item.body}
      </p>
      <div className="mt-auto pt-3">
        <StatusChip status={item.status} />
      </div>
    </li>
  );
}

/** A grid of capability tiles. `lead` makes the first tile a double-width feature. */
export function ItemGrid({ items, lead = false, cols = 3 }: { items: FutureItem[]; lead?: boolean; cols?: 2 | 3 | 4 }) {
  const grid = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[cols];
  // On a phone the tiles are a two-column bento: every third ordinary tile
  // runs full width, so the column does not read as one stack of equal boxes.
  // From `sm` up the original grid takes over unchanged.
  const offset = lead ? 1 : 0;
  return (
    <ul className={`amr-bento m-0 grid list-none gap-3 p-0 sm:gap-4 ${grid}`}>
      {items.map((i, idx) => (
        <FeatureCard
          key={i.title}
          item={i}
          feature={lead && idx === 0}
          wide={!(lead && idx === 0) && (idx - offset) % 3 === 2}
        />
      ))}
    </ul>
  );
}

/** The road as one rail: a line, a dot per stage, the title and a word. */
export function Roadmap({ stages }: { stages: RoadmapStage[] }) {
  return (
    <ol className="m-0 grid list-none gap-y-8 p-0 sm:grid-cols-2 lg:grid-cols-6 lg:gap-y-0">
      {stages.map((s, idx) => (
        <li key={s.id} className="relative pr-5 pt-6" data-status={s.status}>
          <span aria-hidden="true" className="absolute left-0 right-0 top-[5px] block h-px bg-rule-strong" />
          <span
            aria-hidden="true"
            className={`absolute left-0 top-0 block h-[11px] w-[11px] rounded-full border-2 border-ink ${s.status === "implemented" ? "bg-ink" : "bg-paper"}`}
          />
          <p className="m-0 font-display text-[16px] font-semibold leading-tight tracking-[-0.01em] text-ink">{s.title}</p>
          <p className="m-0 mt-1 text-[13px] leading-snug text-ink-2">{s.summary}</p>
          <div className="mt-2">
            <StatusChip status={s.status} />
          </div>
          <span className="sr-only">Stage {idx + 1}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * A frame for a conceptual interface. It is always labelled, and its content
 * is outlines and captions only: no figures, no scores, no molecule data.
 */
export function ConceptFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="amr-card-lead m-0 overflow-hidden rounded-[20px]">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 px-6 pt-5">
        <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</span>
        <span className="rounded-full bg-sunken px-3 py-1 text-[12px] text-ink-2">Future Product Concept. It does not exist yet.</span>
      </figcaption>
      <div className="p-6">{children}</div>
    </figure>
  );
}

/** A labelled outline block used inside a ConceptFrame. */
export function Outline({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`flex items-center justify-center rounded-[12px] bg-sunken px-3 py-4 text-center text-[12.5px] text-muted ${className}`}>
      {label}
    </div>
  );
}
