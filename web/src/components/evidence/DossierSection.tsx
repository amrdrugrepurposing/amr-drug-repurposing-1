import type { ReactNode } from "react";

import type { EvidenceClass } from "@/lib/evidence";
import { EvidenceStatus } from "./EvidenceMark";

/**
 * One lettered section of a medicine dossier: a rule, the letter, the title,
 * and the kind of evidence the section holds, named in words and drawn as a
 * shape. The letter gives the page a citable structure ("see section F").
 *
 * A `folded` section keeps its heading, its evidence class and its lead in
 * view and opens its body on request. The body is in the served HTML either
 * way, so it is searchable, linkable and printable; only its visibility
 * changes. Folding a section never means its evidence is missing.
 */
export function DossierSection({
  id,
  letter,
  title,
  kind,
  kindLabel,
  lead,
  folded = false,
  children,
}: {
  id: string;
  letter: string;
  title: string;
  kind?: EvidenceClass;
  kindLabel?: string;
  lead?: ReactNode;
  /** Start closed, with a control to open it. */
  folded?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 border-t border-ink pt-6 md:pt-8">
      <div className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
        <header className="flex flex-col gap-3.5 lg:sticky lg:top-28 lg:self-start">
          <p className="m-0 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Section {letter}</p>
          <h2 id={`${id}-h`} className="m-0 font-display text-[clamp(22px,2.4vw,31px)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
            {title}
          </h2>
          {kind ? (
            <span>
              <EvidenceStatus kind={kind} label={kindLabel} />
            </span>
          ) : null}
          {lead ? <p className="m-0 max-w-[40ch] text-[13px] leading-relaxed text-ink-2">{lead}</p> : null}
        </header>
        <div className="min-w-0">
          {folded ? (
            <details className="amr-fold rounded-card border border-rule bg-raised">
              <summary className="amr-fold-summary">
                <span className="amr-fold-chevron" aria-hidden="true" />
                <span className="amr-fold-show">Show {title.toLowerCase()}</span>
                <span className="amr-fold-hide">Hide {title.toLowerCase()}</span>
              </summary>
              <div className="border-t border-rule-soft px-4 py-5 md:px-5">{children}</div>
            </details>
          ) : (
            children
          )}
        </div>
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
              className="amr-dossier-chip inline-flex min-h-11 items-center gap-2 rounded-full border border-rule bg-raised px-3.5 font-display text-[12.5px] font-medium text-ink-2 no-underline"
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
