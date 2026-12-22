import Link from "next/link";

import { OrganismCell } from "@/components/story/diagrams";
import { EvidenceMark } from "./EvidenceMark";
import { EVIDENCE } from "@/lib/evidence";
import { CANNOT_CONCLUDE, type PredictionInterpretation as Interpretation } from "@/lib/interpretation";
import type { PathogenKey } from "@/lib/types";

export interface InterpretationEntry {
  pathogenKey: PathogenKey;
  label: string;
  interpretation: Interpretation;
}

const TRAINING_TEXT = {
  recall: "In training data: recall",
  stereoisomer: "Stereoisomer in training data",
  unseen: "Not in training data",
  unknown: "Training membership unknown",
} as const;

/**
 * Section D. Progressive disclosure in three levels:
 *   1. plain language, always visible once an organism is opened;
 *   2. the ten questions, each answer tagged with the kind of statement it is, folded;
 *   3. technical model transparency, folded away.
 * The page's standing limits live here, under "What it cannot establish": the
 * old `#limitations` anchor points at that list.
 * Every sentence is a deterministic template filled from stored records
 * (`lib/interpretation.ts`); none is written per molecule.
 */
export function PredictionInterpretation({
  entries,
  openKey,
}: {
  entries: InterpretationEntry[];
  openKey: PathogenKey | null;
}) {
  return (
    <div className="grid gap-5">
      {/* The two lists share one compact card, so they read as one statement of scope. */}
      <div className="grid overflow-hidden rounded-card border border-rule bg-raised md:grid-cols-2">
        <section aria-labelledby="can-h" className="px-4 py-3.5">
          <h3 id="can-h" className="m-0 font-mono text-[10.5px] font-normal uppercase tracking-[0.14em] text-computational">What the model can show</h3>
          <ul className="m-0 mt-2 grid list-disc gap-1 pl-4 text-[12.5px] leading-snug text-ink-2 marker:text-rule-strong">
            <li>How closely this medicine&rsquo;s structure resembles compounds that were active in published laboratory assays.</li>
            <li>Whether a medicine is worth listing for laboratory testing.</li>
            <li>Whether a score is recall of training data or a prediction for an unseen molecule.</li>
          </ul>
        </section>
        <section id="limitations" aria-labelledby="cannot-h" className="scroll-mt-28 border-t border-rule-soft bg-sunken px-4 py-3.5 md:border-l md:border-t-0">
          <h3 id="cannot-h" className="m-0 font-mono text-[10.5px] font-normal uppercase tracking-[0.14em] text-muted">What it cannot establish</h3>
          <ul className="m-0 mt-2 grid list-disc gap-1 pl-4 text-[12.5px] leading-snug text-ink-2 marker:text-rule-strong">
            {CANNOT_CONCLUDE.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="m-0 mt-2.5 text-[12.5px]">
            <Link href="/methodology#evaluation">Methodology and known limitations</Link>
          </p>
        </section>
      </div>

      <ul className="m-0 grid list-none gap-3 p-0">
        {entries.map(({ pathogenKey, label, interpretation: i }) => (
          <li key={pathogenKey}>
            <details name="explain-prediction" open={pathogenKey === openKey} className="amr-explain rounded-card border border-rule bg-raised">
              <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="flex items-center gap-2.5 font-display text-[15px] font-semibold text-ink">
                  <OrganismCell pathogen={pathogenKey} size={26} />
                  {label}
                </span>
                <span className="font-display text-[17px] font-semibold tabular-nums tracking-[-0.02em] text-computational">{i.scoreText}</span>
                <span className="text-[12.5px] text-ink-2">{TRAINING_TEXT[i.trainingStatus]}</span>
              </summary>

              <div className="grid gap-4 border-t border-rule-soft px-4 py-4">
                <div>
                  <p className="m-0 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">Level 1 · In plain language</p>
                  <div className="mt-2 grid max-w-[68ch] gap-3 text-[15px] leading-[1.65] text-ink">
                    {i.plain.map((p) => (
                      <p key={p} className="m-0">{p}</p>
                    ))}
                  </div>
                </div>

                <details className="amr-record rounded-control border border-rule bg-paper">
                  <summary className="cursor-pointer px-4 py-3 font-display text-[13.5px] font-semibold text-ink">
                    Level 2 · Ten questions, answered from the records
                  </summary>
                  <dl className="m-0 grid gap-px overflow-hidden rounded-b-[inherit] border-t border-rule bg-rule md:grid-cols-2">
                    {i.answers.map((a) => (
                      <div key={a.question} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 bg-raised p-4">
                        <dt className="sr-only">{a.question}</dt>
                        <span className="pt-1"><EvidenceMark kind={a.kind} size={12} /></span>
                        <dd className="m-0">
                          <p className="m-0 font-display text-[13px] font-semibold text-ink" aria-hidden="true">{a.question}</p>
                          <p className="m-0 mt-1 text-[13px] leading-relaxed text-ink-2">{a.answer}</p>
                          <p className="m-0 mt-2 font-mono text-[10px] text-muted">{EVIDENCE[a.kind].label}</p>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </details>

                <details className="amr-record rounded-control border border-rule bg-paper">
                  <summary className="cursor-pointer px-4 py-3 font-display text-[13.5px] font-semibold text-ink">
                    Level 3 · Technical model transparency
                  </summary>
                  <div className="border-t border-rule-soft px-4 py-4">
                    <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-2.5 text-[12.5px] sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
                      {i.technical.map((t) => (
                        <div key={t.label} className="contents">
                          <dt className="text-muted">{t.label}</dt>
                          <dd className="m-0 break-words font-mono text-[12px] leading-relaxed text-ink">{t.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="m-0 mt-4 rounded-control border border-dashed border-rule-strong bg-sunken px-3 py-2.5 text-[12.5px] leading-relaxed text-ink-2">
                      {i.explanationNote}
                    </p>
                  </div>
                </details>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
