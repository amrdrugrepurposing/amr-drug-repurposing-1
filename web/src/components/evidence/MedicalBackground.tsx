import type { ExistingUse } from "@/lib/existing-use";
import { StateNote } from "@/components/investigate";
import { EvidenceStatus } from "./EvidenceMark";
import { EvidenceProvenance } from "./EvidenceProvenance";

const STATUS_LINE: Record<string, string> = {
  antibacterial: "Classified as an existing antimicrobial.",
  other_anti_infective:
    "Classified as another kind of anti-infective (for example an antifungal, antiviral or antiparasitic medicine).",
  not_anti_infective: "Not classified as an anti-infective.",
  unclassified:
    "Neither a WHO ATC code nor an FDA pharmacologic class was found for it, so whether it is already an antimicrobial is not established. It needs review and is not counted as a repurposing candidate.",
};

/** How many recorded uses the header lists before the rest move to the full record. */
const SHOWN = 5;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** ATC groups arrive in capitals. */
const atcText = (groups: string[]) => groups.map((g) => g.charAt(0) + g.slice(1).toLowerCase()).join("; ");

const isEmpty = (use: ExistingUse | undefined): use is undefined =>
  !use || (!use.status && !use.indications.length && !use.atcGroups.length && !use.fdaClasses.length);

/**
 * Section A, beside the medicine's name: what it is approved for today, as
 * recorded. Only ChEMBL's approved indications (from FDA and DailyMed labels)
 * are listed as uses. A WHO or FDA class is a classification, so it is offered
 * under its own name when no indication is recorded, never as a use. "Could not
 * load", "not yet checked" and "none recorded" stay three different statements.
 */
export function ApprovedUse({ use, name, failed }: { use: ExistingUse | undefined; name: string; failed: boolean }) {
  return (
    <section id="background" aria-labelledby="background-h" className="min-w-0 scroll-mt-28 border-t border-rule-strong pt-5 md:col-span-2 md:row-start-3 lg:col-span-1 lg:col-start-2 lg:row-start-2 lg:border-l lg:border-t-0 lg:border-rule lg:pl-7 lg:pt-0">
      <EvidenceStatus kind="documented" />
      <h2 id="background-h" className="m-0 mt-3 font-display text-[21px] font-semibold leading-tight tracking-[-0.02em] text-ink">
        Approved medical use
      </h2>
      <div className="mt-3">
        <Uses use={use} name={name} failed={failed} />
      </div>
    </section>
  );
}

function Uses({ use, name, failed }: { use: ExistingUse | undefined; name: string; failed: boolean }) {
  if (failed) {
    return (
      <p className="m-0 text-[13px] leading-relaxed text-ink-2">
        Could not load the approved-use records right now. This is a loading problem, not a finding.
      </p>
    );
  }
  if (isEmpty(use)) {
    return (
      <StateNote kind="unchecked" head="Not yet checked">
        The approved use of {name} has not been looked up in the classification sources yet.
      </StateNote>
    );
  }
  if (use.indications.length === 0) {
    const group = use.atcGroups.length
      ? { label: "WHO therapeutic group (ATC)", text: atcText(use.atcGroups.slice(0, 3)) }
      : use.fdaClasses.length
        ? { label: "FDA pharmacologic class", text: use.fdaClasses.slice(0, 3).join("; ") }
        : null;
    return (
      <>
        <StateNote kind="none" head="None recorded">
          No approved-use information is recorded in the available sources. That describes these records: {name} is an
          FDA-approved product, and its own label states what it is approved for.
        </StateNote>
        {group ? (
          <dl className="m-0 mt-4 border-t border-rule pt-3">
            <dt className="text-[12px] text-muted">{group.label}</dt>
            <dd className="m-0 mt-0.5 text-[14px] leading-snug text-ink">{group.text}</dd>
            <dd className="m-0 mt-1 text-[12px] leading-snug text-muted">A classification, not an approved use.</dd>
          </dl>
        ) : null}
      </>
    );
  }
  const more = use.indications.length - SHOWN;
  return (
    <>
      <ul className="m-0 list-none gap-x-10 border-t border-rule p-0 md:max-lg:columns-2">
        {use.indications.slice(0, SHOWN).map((i) => (
          <li key={i} className="break-inside-avoid border-b border-rule-soft py-2 text-[15px] leading-snug text-ink [overflow-wrap:anywhere]">
            {capital(i)}
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <p className="m-0 mt-1">
          {/* A link into the closed record below: the browser opens it. */}
          <a href="#approved-uses-more" className="inline-flex min-h-11 items-center text-[13px] font-medium">
            and {more} more recorded {more === 1 ? "use" : "uses"}
          </a>
        </p>
      ) : null}
      <p className={`m-0 text-[12px] leading-relaxed text-muted ${more > 0 ? "" : "mt-3"}`}>
        Approved for, as recorded by ChEMBL from FDA and DailyMed labels. Approval for an existing use is not approval
        for a new one.
      </p>
    </>
  );
}

/**
 * The rest of the documented record, folded beneath the header: the uses the
 * header had no room for, the classifications and what decided them, and every
 * source. It repeats nothing the header already lists. No mechanism, dosing or
 * off-label guidance appears here, and none is generated.
 */
export function MedicalRecord({ use }: { use: ExistingUse | undefined }) {
  if (isEmpty(use)) return null;
  const rest = use.indications.slice(SHOWN);
  const what = rest.length
    ? `${rest.length} more recorded ${rest.length === 1 ? "use" : "uses"}, classification and sources`
    : "classification and sources";
  return (
    <details className="amr-fold rounded-card border border-rule bg-raised">
      <summary className="amr-fold-summary">
        <span className="amr-fold-chevron" aria-hidden="true" />
        <span className="amr-fold-show">Show {what}</span>
        <span className="amr-fold-hide">Hide {what}</span>
      </summary>
      <div className="grid gap-6 border-t border-rule-soft px-4 py-5 md:px-5">
        {rest.length ? (
          <div id="approved-uses-more" className="scroll-mt-28">
            <p className="m-0 text-[12px] text-muted">Also approved for (as recorded)</p>
            <ul className="m-0 mt-1.5 list-none gap-x-8 p-0 sm:columns-2 lg:columns-3">
              {rest.map((i) => (
                <li key={i} className="break-inside-avoid border-b border-rule-soft py-1.5 text-[13px] leading-snug text-ink-2">
                  {capital(i)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <dl className="m-0 grid content-start gap-x-8 gap-y-4 text-[13px] md:grid-cols-3">
          {use.atcGroups.length > 0 ? (
            <div>
              <dt className="text-[12px] text-muted">WHO therapeutic group (ATC)</dt>
              <dd className="m-0 mt-0.5 leading-snug text-ink">{atcText(use.atcGroups)}</dd>
            </div>
          ) : null}
          {use.fdaClasses.length > 0 ? (
            <div>
              <dt className="text-[12px] text-muted">FDA pharmacologic class</dt>
              <dd className="m-0 mt-0.5 leading-snug text-ink">{use.fdaClasses.join("; ")}</dd>
            </div>
          ) : null}
          {use.status ? (
            <div>
              <dt className="text-[12px] text-muted">Anti-infective classification</dt>
              <dd className="m-0 mt-0.5 leading-snug text-ink-2">
                {STATUS_LINE[use.status]}
                {use.basis && use.status !== "not_anti_infective" ? (
                  <span className="mt-0.5 block font-mono text-[11px] text-muted [overflow-wrap:anywhere]">{use.basis}</span>
                ) : null}
              </dd>
            </div>
          ) : null}
        </dl>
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
      </div>
    </details>
  );
}
