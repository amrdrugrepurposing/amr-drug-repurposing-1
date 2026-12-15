import type { ReactNode } from "react";

/**
 * One calm section: a large heading, one sentence, then the content. No rules,
 * numbers or side columns. Space does the separating.
 */
export function PageSection({ id, title, lead, children }: { id: string; title: string; lead?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="min-w-0 scroll-mt-36">
      <h2 id={`${id}-h`} className="m-0 max-w-[24ch] font-display text-[clamp(28px,3.6vw,46px)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
        {title}
      </h2>
      {lead ? <p className="m-0 mt-4 max-w-[52ch] font-body text-[17px] leading-[1.55] text-ink-2">{lead}</p> : null}
      {/* min-w-0: a wide child (a scrolling table) must shrink inside a grid,
          or the page itself grows and scrolls sideways. */}
      <div className="mt-8 min-w-0">{children}</div>
    </section>
  );
}
