import Link from "next/link";

import { OrganismCell } from "@/components/story/diagrams";
import { shortVersion } from "@/lib/models";
import type { PredictionInterpretation, TrainingStatus } from "@/lib/interpretation";
import {
  ACTIVITY_LABEL,
  assertHonestLabel,
  DISCOVERY_THRESHOLD,
  DISCOVERY_THRESHOLD_TEXT,
  mayShowProbability,
} from "@/lib/science";
import type { PathogenKey } from "@/lib/types";

export interface PredictionCardData {
  pathogenKey: PathogenKey;
  label: string;
  score: number | null;
  modelVersion: string | null;
  interpretation: PredictionInterpretation | null;
}

const TRAINING: Record<TrainingStatus, { text: string; tone: "caution" | "neutral" | "unknown"; detail: string }> = {
  recall: { text: "In training data", tone: "caution", detail: "Score is recall, not an unseen prediction." },
  stereoisomer: { text: "Stereoisomer in training data", tone: "caution", detail: "A mirror-image form was in training." },
  unseen: { text: "Not in training data", tone: "neutral", detail: "Predicted from structure; not independently validated." },
  unknown: { text: "Membership unknown", tone: "unknown", detail: "Training membership could not be checked." },
};

/**
 * Section C. One card per modelled organism: the score with its meaning, the
 * model that made it, whether the medicine was in training, what the website's
 * mark says about it, and whether an explanation exists. Deliberately never
 * green: nothing here is a proven benefit.
 */
export function PredictionSummary({ cards }: { cards: PredictionCardData[] }) {
  assertHonestLabel(ACTIVITY_LABEL);
  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => {
        const shown = mayShowProbability(c.pathogenKey, c.score);
        const i = c.interpretation;
        const training = i ? TRAINING[i.trainingStatus] : null;
        const fraction = shown ? Math.max(0, Math.min(1, c.score ?? 0)) : 0;
        return (
          <li key={c.pathogenKey} className="flex flex-col rounded-card border border-rule bg-raised p-4">
            <p className="m-0 flex items-center gap-2.5 font-display text-[15px] font-semibold text-ink">
              <OrganismCell pathogen={c.pathogenKey} size={28} />
              {c.label}
            </p>

            {shown && i ? (
              <>
                <p className="m-0 mt-4 font-mono text-[30px] font-medium leading-none tabular-nums text-computational">
                  {i.scoreText}
                </p>
                <p className="m-0 mt-1.5 text-[12px] leading-snug text-muted">
                  {ACTIVITY_LABEL} · a model score, not a probability of benefit
                </p>
                <div
                  role="img"
                  aria-label={`Model score ${i.scoreText} on a scale from 0 to 100 percent. This website's mark for listing a medicine is ${DISCOVERY_THRESHOLD_TEXT}; the score is ${i.atOrAboveFloor ? "at or above" : "below"} it.`}
                  className="relative mt-5 h-[10px]"
                >
                  <span className="absolute inset-x-0 top-1/2 block h-px bg-rule-strong" />
                  <span className="absolute inset-y-0 left-0 block rounded-full bg-computational/80" style={{ width: `${(fraction * 100).toFixed(2)}%`, opacity: i.atOrAboveFloor ? 1 : 0.45 }} />
                  <span className="absolute -top-[4px] block h-[18px] w-px bg-accent" style={{ left: `${DISCOVERY_THRESHOLD * 100}%` }} />
                </div>
                <p className="m-0 mt-1.5 flex justify-between font-mono text-[9.5px] text-muted" aria-hidden="true">
                  <span>0</span>
                  <span style={{ marginLeft: `${DISCOVERY_THRESHOLD * 100 - 18}%` }} className="text-accent">{DISCOVERY_THRESHOLD_TEXT} mark</span>
                  <span>100%</span>
                </p>
                <p className="m-0 mt-3 text-[12.5px] leading-snug text-ink-2">
                  {i.atOrAboveFloor
                    ? `At or above this site's ${DISCOVERY_THRESHOLD_TEXT} listing mark. A filter for finding leads, not a clinical cut-off.`
                    : `Below this site's ${DISCOVERY_THRESHOLD_TEXT} listing mark. Not evidence of no effect.`}
                </p>

                <dl className="m-0 mt-4 grid gap-2.5 border-t border-rule-soft pt-3 text-[12.5px]">
                  <div>
                    <dt className="text-muted">Model</dt>
                    <dd className="m-0 font-mono text-[12px] text-ink">
                      {c.modelVersion}{" "}
                      {i.modelEvaluationAvailable ? null : <span className="text-muted">(evaluation not matched)</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Training data</dt>
                    <dd className="m-0 text-ink">
                      <span
                        className="font-medium"
                        style={{ color: training!.tone === "caution" ? "var(--color-none)" : undefined }}
                      >
                        {training!.tone === "caution" ? "◌ " : ""}
                        {training!.text}
                      </span>
                      <span className="block text-[12px] leading-snug text-ink-2">{training!.detail}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Explanation of this score</dt>
                    <dd className="m-0 text-ink-2">Not available</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Independent validation</dt>
                    <dd className="m-0 text-ink-2">None</dd>
                  </div>
                </dl>
                <p className="m-0 mt-4 text-[12px]">
                  <Link href={`/methodology#model-${c.modelVersion}`}>Methodology · {c.modelVersion ? shortVersion(c.modelVersion) : "model"} card</Link>
                </p>
              </>
            ) : (
              <p className="m-0 mt-4 text-[13px] leading-relaxed text-ink-2">
                No prediction is stored for this organism. That is not a finding about the medicine.
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
