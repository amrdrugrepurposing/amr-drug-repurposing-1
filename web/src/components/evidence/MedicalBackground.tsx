import type { ReactNode } from "react";

import type { ExistingUse } from "@/lib/existing-use";
import { readMedicalBackground } from "@/lib/interpretation";
import { StateNote } from "@/components/investigate";
import { EvidenceProvenance } from "./EvidenceProvenance";

const STATUS_LINE: Record<string, string> = {
  antibacterial: "Classified as an existing antimicrobial.",
  other_anti_infective:
    "Classified as another kind of anti-infective (for example an antifungal, antiviral or antiparasitic medicine).",
  not_anti_infective: "Not classified as an anti-infective.",
  unclassified:
    "Neither a WHO ATC code nor an FDA pharmacologic class was found for it, so whether it is already an antimicrobial is not established. It needs review and is not counted as a repurposing candidate.",
};

/**
 * Section E. Verified, referenced medical facts only: approved indications,
 * WHO therapeutic group, FDA pharmacologic class, and what the classification
 * means for this project. No mechanism, dosing or off-label guidance appears
 * here, and none is generated.
 */
export function MedicalBackground({
  use,
  name,
  extra,
}: {
  use: ExistingUse | undefined;
  name: string;
  extra?: ReactNode;
}) {
  if (!use || (!use.status && !use.indications.length && !use.atcGroups.length && !use.fdaClasses.length)) {
    return (
      <StateNote kind="unchecked" head="Not yet checked">
        The approved use of {name} has not been looked up in the classification sources yet.
      </StateNote>
    );
  }
  const reading = readMedicalBackground(use);
  return (
    <div className="grid gap-4">
      <p className="m-0 max-w-[68ch] font-body text-[15px] leading-[1.55] text-ink">
        <strong className="font-semibold">{reading.roleLabel}.</strong> {reading.summary}
      </p>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          {use.indications.length > 0 ? (
            <>
              <p className="m-0 text-[12px] text-muted">Approved for (as recorded)</p>
              <ul className="m-0 mt-1.5 flex list-none flex-wrap gap-1.5 p-0">
                {use.indications.slice(0, 10).map((i) => (
                  <li key={i} className="rounded-tag border border-rule bg-paper px-2 py-0.5 text-[12px] text-ink-2">
                    {i.charAt(0).toUpperCase() + i.slice(1)}
                  </li>
                ))}
                {use.indications.length > 10 ? (
                  <li className="px-1 py-0.5 text-[12px] text-muted">and {use.indications.length - 10} more</li>
                ) : null}
              </ul>
              <p className="m-0 mt-2 text-[12px] leading-snug text-muted">
                These are existing approved uses. Approval for them is not approval for treating infection.
              </p>
            </>
          ) : (
            <StateNote kind="none" head="No approved indication recorded">
              ChEMBL records no approved indication for {name}. Its therapeutic class is shown instead.
            </StateNote>
          )}
        </div>
        <dl className="m-0 grid content-start gap-2.5 text-[12.5px]">
          {use.atcGroups.length > 0 ? (
            <div>
              <dt className="text-[12px] text-muted">WHO therapeutic group (ATC)</dt>
              <dd className="m-0 mt-0.5 text-ink">
                {use.atcGroups.slice(0, 5).map((g) => g.charAt(0) + g.slice(1).toLowerCase()).join("; ")}
              </dd>
            </div>
          ) : null}
          {use.fdaClasses.length > 0 ? (
            <div>
              <dt className="text-[12px] text-muted">FDA pharmacologic class</dt>
              <dd className="m-0 mt-0.5 text-ink">{use.fdaClasses.join("; ")}</dd>
            </div>
          ) : null}
          {use.status ? (
            <div>
              <dt className="text-[12px] text-muted">Anti-infective classification</dt>
              <dd className="m-0 mt-0.5 leading-snug text-ink-2">
                {STATUS_LINE[use.status]}
                {use.basis && use.status !== "not_anti_infective" ? (
                  <span className="mt-0.5 block font-mono text-[11px] text-muted">{use.basis}</span>
                ) : null}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
      <EvidenceProvenance
        sources={[
          { name: "ChEMBL approved indications (from FDA and DailyMed labels)", href: use.indicationSource },
          { name: "WHO ATC classification, via ChEMBL", href: null },
          {
            name: "FDA pharmacologic class (openFDA label)",
            href: use.labelSetId
              ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(use.labelSetId)}`
              : null,
          },
        ]}
      />
      {extra}
    </div>
  );
}
