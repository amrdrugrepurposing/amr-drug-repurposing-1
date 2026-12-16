import type { ReactNode } from "react";

import { Reveal } from "@/components/story/Reveal";

type NavItem = { id: string; letter: string; label: string };

/**
 * One calm section: a large heading, one sentence, then the content. No rules
 * or side columns. Space does the separating.
 *
 * Given the page's chapter list, the heading carries a small marker, "03 / 08
 * Ecosystem", repeating the number the chapter rail shows: a reader who
 * scrolled here knows where they are without looking up.
 */
export function PageSection({
  id,
  title,
  lead,
  nav,
  children,
}: {
  id: string;
  title: string;
  lead?: string;
  nav?: NavItem[];
  children: ReactNode;
}) {
  const at = nav?.find((n) => n.id === id);
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="min-w-0 scroll-mt-36">
      {/* A numbered chapter arrives as one: its marker's rule draws, the title
          lifts and the body follows (story.css, "Chapters"). */}
      <Reveal className={at ? "amr-chap" : ""}>
      {at && nav ? <ChapterMarker n={Number(at.letter)} of={nav.length} label={at.label} /> : null}
      <h2 id={`${id}-h`} className="amr-chap-title m-0 max-w-[24ch] font-display text-[clamp(28px,3.6vw,46px)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
        {title}
      </h2>
      {lead ? <p className="amr-chap-title m-0 mt-4 max-w-[52ch] font-body text-[17px] leading-[1.55] text-ink-2">{lead}</p> : null}
      {/* min-w-0: a wide child (a scrolling table) must shrink inside a grid,
          or the page itself grows and scrolls sideways. */}
      <div className="amr-chap-body mt-8 min-w-0">{children}</div>
      </Reveal>
    </section>
  );
}

/**
 * "03 / 08 — Ecosystem": the chapter number in ochre, the count, a short rule
 * and the chapter's name. Shared by every numbered long page so a reader meets
 * one system across the site.
 */
export function ChapterMarker({ n, of, label }: { n: number; of: number; label: string }) {
  const pad = (v: number) => String(v).padStart(2, "0");
  return (
    <p className="m-0 mb-4 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
      <span className="tabular-nums">
        <span className="text-accent">{pad(n)}</span> / {pad(of)}
      </span>
      <span aria-hidden="true" className="h-px w-7 bg-rule-strong" />
      <span>{label}</span>
    </p>
  );
}
