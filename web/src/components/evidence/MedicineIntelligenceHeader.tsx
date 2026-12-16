import type { ReactNode } from "react";

import { StructureFigure } from "@/components/molecular/StructureFigure";
import type { MedicalReading } from "@/lib/interpretation";

export interface HeaderFact {
  label: string;
  value: string;
}

/**
 * Section A. Name, what the medicine already is (an existing antimicrobial or
 * a screened candidate), the structure, and how much evidence of each kind
 * exists. The facts are counts, never a combined score.
 */
export function MedicineIntelligenceHeader({
  moleculeId,
  name,
  reading,
  productLine,
  hasStructure,
  facts,
  children,
}: {
  moleculeId: string;
  name: string;
  reading: MedicalReading;
  productLine: string;
  hasStructure: boolean;
  facts: HeaderFact[];
  children?: ReactNode;
}) {
  return (
    <header className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,clamp(340px,34vw,480px))] md:gap-14">
      <div className="min-w-0">
        <h1 className="m-0 break-words font-display text-[clamp(32px,4.6vw,56px)] font-semibold leading-[1.03] tracking-[-0.03em] text-ink">
          {name}
        </h1>
        <p className="m-0 mt-4 font-display text-[15px] font-semibold text-ink">{reading.roleLabel}</p>
        <p className="m-0 mt-2 max-w-[58ch] text-[15px] leading-[1.6] text-ink-2">{reading.summary}</p>
        <p className="m-0 mt-3 max-w-[58ch] text-[13px] leading-relaxed text-muted">{productLine}</p>
        <dl className="m-0 mt-8 flex flex-wrap gap-x-10 gap-y-4">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-[12px] text-muted">{f.label}</dt>
              <dd className="m-0 mt-0.5 font-mono text-[18px] font-medium tabular-nums text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
        {children}
      </div>
      <StructureFigure moleculeId={moleculeId} hasStructure={hasStructure} label={name} priority />
    </header>
  );
}
