import type { ReactNode } from "react";

import type { EvidenceClass } from "@/lib/evidence";
import { EvidenceStatus } from "./EvidenceMark";

/**
 * One lettered section of a medicine dossier: a rule, the letter, the title,
 * and the kind of evidence the section holds, named in words and drawn as a
 * shape. The letter gives the page a citable structure ("see section F").
 */
export function DossierSection({
  id,
  letter,
  title,
  kind,
  kindLabel,
  lead,
  children,
}: {
  id: string;
  letter: string;
  title: string;
  kind?: EvidenceClass;
  kindLabel?: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24 border-t border-ink pt-5 md:pt-6">
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <header className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <p className="m-0 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Section {letter}</p>
          <h2 id={`${id}-h`} className="m-0 font-display text-[clamp(22px,2.4vw,30px)] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
            {title}
          </h2>
          {kind ? (
            <span>
              <EvidenceStatus kind={kind} label={kindLabel} />
            </span>
          ) : null}
          {lead ? <p className="m-0 max-w-[40ch] text-[13px] leading-relaxed text-ink-2">{lead}</p> : null}
        </header>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

/** A quiet anchor list for the dossier, so a long page can be crossed in one move. */
export function DossierNav({ items }: { items: { id: string; letter: string; label: string }[] }) {
  return (
    <nav aria-label="Sections of this dossier" className="-mx-1 overflow-x-auto">
      <ol className="m-0 flex list-none gap-1 p-1">
        {items.map((i) => (
          <li key={i.id} className="shrink-0">
            <a
              href={`#${i.id}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-rule bg-raised px-3 font-display text-[12.5px] font-medium text-ink-2 no-underline hover:border-rule-strong hover:text-ink"
            >
              <span className="font-mono text-[10px] text-muted">{i.letter}</span>
              {i.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
