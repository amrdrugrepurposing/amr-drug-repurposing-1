import type { ReactNode } from "react";

import { StructureFigure } from "@/components/molecular/StructureFigure";
import type { MedicalReading } from "@/lib/interpretation";

export interface HeaderFact {
  label: string;
  value: string;
}

/**
 * Section A. Name, what the medicine already is (an existing antimicrobial or
 * a screened candidate), how much evidence of each kind exists, what it is
 * approved for, and the structure. The facts are counts, never a combined score.
 *
 * From lg the name runs over the first two columns, so a long one has room,
 * and the approved use sits beneath it between the identity and the drawing.
 * At md identity and drawing share the row and the approved use runs beneath
 * both; on a phone the source order is the reading order: identity, approved
 * use, structure.
 */
export function MedicineIntelligenceHeader({
  moleculeId,
  name,
  reading,
  productLine,
  hasStructure,
  facts,
  approvedUse,
}: {
  moleculeId: string;
  name: string;
  reading: MedicalReading;
  productLine: string;
  hasStructure: boolean;
  facts: HeaderFact[];
  approvedUse: ReactNode;
}) {
  return (
    <header
      id="identity"
      className="grid scroll-mt-28 gap-x-10 gap-y-7 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:grid-rows-[auto_1fr_auto] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)_minmax(0,1.05fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8 xl:gap-x-12"
    >
      <div className="min-w-0 md:col-start-1 md:row-start-1 lg:col-span-2">
        <p className="m-0 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Section A</p>
        <h1 className="m-0 mt-3 break-words font-display text-[clamp(32px,4.6vw,60px)] font-semibold leading-[1.03] tracking-[-0.03em] text-ink">
          {name}
        </h1>
      </div>
      <div className="min-w-0 md:col-start-1 md:row-start-2">
        <p className="m-0 font-display text-[15px] font-semibold text-ink">{reading.roleLabel}</p>
        <p className="m-0 mt-2 max-w-[58ch] text-[15px] leading-[1.6] text-ink-2">{reading.summary}</p>
        <p className="m-0 mt-3 max-w-[58ch] text-[13px] leading-relaxed text-muted">{productLine}</p>
        <dl className="m-0 mt-6 flex flex-wrap gap-x-7 gap-y-4 border-t border-rule pt-4">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-[12px] text-muted">{f.label}</dt>
              <dd className="m-0 mt-0.5 font-mono text-[18px] font-medium tabular-nums text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {approvedUse}
      <div className="min-w-0 max-md:max-w-[440px] md:col-start-2 md:row-span-2 md:row-start-1 lg:col-start-3">
        <StructureFigure moleculeId={moleculeId} hasStructure={hasStructure} label={name} priority />
      </div>
    </header>
  );
}
