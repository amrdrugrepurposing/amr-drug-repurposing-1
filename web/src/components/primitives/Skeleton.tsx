import type { ReactNode } from "react";

import { Mark } from "@/components/shell/Mark";

/**
 * Placeholders shown while a page's data is still being fetched.
 *
 * They hold the shape of what is coming so the layout does not jump when the
 * real content lands, and they carry no numbers: a skeleton on this site must
 * never be mistaken for a figure. The whole region is announced once as busy
 * rather than as a pile of empty boxes.
 *
 * The shimmer is a CSS animation, so `prefers-reduced-motion: reduce` already
 * removes it through the global rule in globals.css.
 */
export function SkeletonBar({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`amr-skeleton block rounded-control bg-sunken ${className}`} />;
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="amr-card border border-rule bg-raised p-4">
      <SkeletonBar className="h-3 w-24" />
      <SkeletonBar className="mt-3 h-5 w-2/3" />
      <div className="mt-4 grid gap-2">
        {Array.from({ length: lines }).map((_, i) => (
          <SkeletonBar key={i} className={i === lines - 1 ? "h-2.5 w-2/3" : "h-2.5"} />
        ))}
      </div>
    </div>
  );
}

/**
 * A whole page of placeholders: a heading block, then a grid of cards.
 * `label` says what is loading, for anyone using a screen reader.
 */
export function PageSkeleton({
  label,
  cards = 4,
  children,
}: {
  label: string;
  cards?: number;
  children?: ReactNode;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mx-auto max-w-shell px-4 py-8 md:px-8 md:py-12 lg:px-12"
    >
      <span className="sr-only">{label}</span>
      {/* The mark, and the one word that says what is happening: a loading
          page that shows only grey bars reads as a broken page. */}
      <p className="m-0 mb-7 flex items-center gap-2.5">
        <Mark size={28} className="amr-mark-loading" />
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Loading</span>
      </p>
      <SkeletonBar className="h-3 w-32" />
      <SkeletonBar className="mt-5 h-[clamp(34px,5.4vw,64px)] w-[min(100%,18ch)]" />
      <SkeletonBar className="mt-5 h-3 w-[min(100%,52ch)]" />
      <SkeletonBar className="mt-2 h-3 w-[min(100%,44ch)]" />
      {children ?? (
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: cards }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}
    </div>
  );
}
