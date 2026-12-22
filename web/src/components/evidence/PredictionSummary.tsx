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
 * Section B. One card per modelled organism: the score with its meaning, the
 * model that made it, whether the medicine was in training, what the website's
 * mark says about it, and whether an explanation exists. Deliberately never
 * green: nothing here is a proven benefit.
 */
export function PredictionSummary({ cards }: { cards: PredictionCardData[] }) {
  assertHonestLabel(ACTIVITY_LABEL);
  const shownCards = cards.filter((c) => mayShowProbability(c.pathogenKey, c.score) && c.interpretation);
  return (
    <div>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const shown = mayShowProbability(c.pathogenKey, c.score);
          const i = c.interpretation;
          const training = i ? TRAINING[i.trainingStatus] : null;
          const fraction = shown ? Math.max(0, Math.min(1, c.score ?? 0)) : 0;
          return (
            <li key={c.pathogenKey} className="flex flex-col rounded-card border border-rule bg-raised p-5">
              <p className="m-0 flex items-center gap-2.5 font-display text-[14px] font-semibold text-ink">
                <OrganismCell pathogen={c.pathogenKey} size={26} />
                {c.label}
              </p>

              {shown && i ? (
                <>
                  {/* The score is the only large element in the card. Its label
                      stays on the card: every percentage carries its meaning
                      where it is read. The longer explanation is said once for
                      all four cards, under the grid. */}
                  <p className="m-0 mt-6 font-display text-[38px] font-semibold leading-none tracking-[-0.035em] tabular-nums text-computational">
                    {i.scoreText}
                  </p>
                  <p className="m-0 mt-2 text-[12px] leading-snug text-muted">
                    <span>{ACTIVITY_LABEL}</span>
                  </p>

                  <div
                    role="img"
                    aria-label={`Model score ${i.scoreText} on a scale from 0 to 100 percent. This website's mark for listing a medicine is ${DISCOVERY_THRESHOLD_TEXT}; the score is ${i.atOrAboveFloor ? "at or above" : "below"} it.`}
                    className="relative mt-5 h-[8px]"
                  >
                    <span className="absolute inset-x-0 top-1/2 block h-px bg-rule-strong" />
                    <span
                      className="absolute inset-y-0 left-0 block bg-computational"
                      style={{ width: `${(fraction * 100).toFixed(2)}%`, opacity: i.atOrAboveFloor ? 1 : 0.4 }}
                    />
                    <span className="absolute -top-[4px] block h-[16px] w-px bg-accent" style={{ left: `${DISCOVERY_THRESHOLD * 100}%` }} />
                  </div>
                  <p className="m-0 mt-2 font-mono text-[10px] leading-snug text-muted">
                    {i.atOrAboveFloor ? "at or above" : "below"} the {DISCOVERY_THRESHOLD_TEXT} listing mark
                  </p>

                  <dl className="m-0 mt-5 grid gap-2 border-t border-rule-soft pt-4 text-[12px]">
                    <div>
                      <dt className="text-muted">Model</dt>
                      <dd className="m-0 font-mono text-[11.5px] text-ink">
                        {c.modelVersion}
                        {i.modelEvaluationAvailable ? null : <span className="block text-muted">evaluation not matched</span>}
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
                        {training!.tone === "caution" ? (
                          <span className="block leading-snug text-ink-2">{training!.detail}</span>
                        ) : null}
                      </dd>
                    </div>
                  </dl>

                  <p className="m-0 mt-auto pt-4 text-[12px]">
                    {c.modelVersion ? (
                      <Link href={`/models/${c.modelVersion}`}>Model card · {shortVersion(c.modelVersion)}</Link>
                    ) : null}
                  </p>
                </>
              ) : (
                <p className="m-0 mt-5 text-[13px] leading-relaxed text-ink-2">
                  No prediction is stored for this organism. That is not a finding about the medicine.
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {/* Said once, rather than four times over inside the cards. */}
      {shownCards.length > 0 ? (
        <dl className="m-0 mt-5 grid gap-x-10 gap-y-3 border-t border-rule pt-5 text-[12.5px] leading-snug sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-display font-semibold text-ink">What the number is</dt>
            <dd className="m-0 mt-1 text-ink-2">
              {ACTIVITY_LABEL}: a model score, not a probability of benefit to a patient.
            </dd>
          </div>
          <div>
            <dt className="font-display font-semibold text-ink">What it describes</dt>
            <dd className="m-0 mt-1 text-ink-2">
              The species, not the resistant phenotype these organisms are named for.
            </dd>
          </div>
          <div>
            <dt className="font-display font-semibold text-ink">Explanation of a score</dt>
            <dd className="m-0 mt-1 text-ink-2">Not available: no per-prediction explanation is stored.</dd>
          </div>
          <div>
            <dt className="font-display font-semibold text-ink">Independent validation</dt>
            <dd className="m-0 mt-1 text-ink-2">
              None: the models were checked only on a held-out split of the same literature data.{" "}
              <Link href="/methodology#evaluation">How these models were evaluated</Link>
            </dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
}
