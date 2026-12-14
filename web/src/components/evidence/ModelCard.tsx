import { EvidenceStatus } from "./EvidenceMark";
import { OrganismCell } from "@/components/story/diagrams";
import { familyLabel, type CalibrationBin, type ModelRecord } from "@/lib/models";
import type { Pathogen } from "@/lib/types";

const pct = (v: number | null, d = 1) => (v === null ? "not recorded" : `${(v * 100).toFixed(d)}%`);
const dec = (v: number | null, d = 3) => (v === null ? "not recorded" : v.toFixed(d));
const int = (v: number | null) => (v === null ? "not recorded" : v.toLocaleString("en-GB"));

/** The compact provenance of a model: what, which, when, on what. */
export function ModelMetadata({ model }: { model: ModelRecord }) {
  const rows: [string, string][] = [
    ["Version", model.version],
    ["Family", familyLabel(model.family)],
    ["Features", model.featureVersion],
    ["Training dataset", model.datasetVersion],
    ["Trained", model.trainedAt.slice(0, 10)],
    ["Validation", [model.validationMethod, model.splitMethod ? `${model.splitMethod} split` : null].filter(Boolean).join(" · ") || "not recorded"],
  ];
  return (
    <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13px] leading-snug">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="m-0 break-words font-mono text-[12px] text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * A reliability diagram: where the model's score falls against how often held-out
 * compounds with that score carried an "active" label. The diagonal is perfect
 * calibration. Drawn from the stored bins only; a text table follows for
 * screen readers.
 */
function ReliabilityDiagram({ bins, label }: { bins: CalibrationBin[]; label: string }) {
  const S = 168;
  const P = 22;
  const x = (v: number) => P + v * (S - P - 8);
  const y = (v: number) => S - P - v * (S - P - 8);
  const pts = bins.filter((b) => b.count > 0 && b.observedActive !== null);
  return (
    <figure className="m-0">
      <svg
        role="img"
        aria-label={`Reliability diagram for ${label}: model score against observed share of active labels in held-out compounds, ten bins. Detail follows in the table.`}
        viewBox={`0 0 ${S} ${S}`}
        className="h-auto w-full max-w-[220px]"
      >
        <rect x={P} y={8} width={S - P - 8} height={S - P - 8} fill="none" stroke="var(--color-rule)" />
        <path d={`M${x(0)} ${y(0)} L${x(1)} ${y(1)}`} stroke="var(--color-rule-strong)" strokeDasharray="3 3" fill="none" />
        <polyline
          points={pts.map((b) => `${x(b.meanScore)},${y(b.observedActive as number)}`).join(" ")}
          fill="none"
          stroke="var(--color-computational)"
          strokeWidth="1.4"
        />
        {pts.map((b) => (
          <circle key={b.lower} cx={x(b.meanScore)} cy={y(b.observedActive as number)} r={Math.max(1.8, Math.min(4.2, Math.sqrt(b.count) / 6))} fill="var(--color-raised)" stroke="var(--color-computational)" strokeWidth="1.3" />
        ))}
        <text x={x(0.5)} y={S - 4} textAnchor="middle" fontSize="7.5" fill="var(--color-muted)" fontFamily="var(--font-mono)">model score</text>
        <text x="7" y={y(0.5)} textAnchor="middle" fontSize="7.5" fill="var(--color-muted)" fontFamily="var(--font-mono)" transform={`rotate(-90 7 ${y(0.5)})`}>observed active</text>
      </svg>
      <figcaption className="mt-1 text-[11px] leading-snug text-muted">Dashed line: perfect calibration. Circle size: compounds in the bin.</figcaption>
    </figure>
  );
}

/**
 * The full model card, rendered from the stored `model_versions` record so it
 * cannot drift from the model it describes. Intended use, limits and the
 * evaluation caveats are fixed text; every number is read from the record.
 */
export function ModelCard({
  model,
  pathogen,
  coverage,
}: {
  model: ModelRecord;
  pathogen: Pathogen | undefined;
  coverage?: { scored: number; inTraining: number };
}) {
  const h = model.heldOut;
  const label = pathogen?.label ?? model.pathogenKey;
  return (
    <article
      id={`model-${model.version}`}
      aria-labelledby={`model-${model.version}-h`}
      className="scroll-mt-24 rounded-card border border-rule bg-raised p-4 md:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <OrganismCell pathogen={model.pathogenKey} size={36} />
          <div>
            <h3 id={`model-${model.version}-h`} className="m-0 font-display text-[20px] font-semibold tracking-[-0.01em] text-ink">
              {model.version}
            </h3>
            <p className="m-0 mt-0.5 text-[13px] text-ink-2">
              {familyLabel(model.family)} · {label}
            </p>
          </div>
        </div>
        <EvidenceStatus kind="prediction" label="Computational model · not clinically validated" />
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section aria-labelledby={`${model.version}-use`}>
            <h4 id={`${model.version}-use`} className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Intended use</h4>
            <p className="m-0 mt-2 text-[14px] leading-relaxed text-ink-2">
              Ranking approved medicines by how closely their structure resembles compounds that were active against {label} in published laboratory assays, so that
              researchers can choose what to test first. It is not a clinical tool: it must not guide treatment, dosing or prescribing, and it does not
              address resistant strains.
            </p>
          </section>
          <section aria-labelledby={`${model.version}-prov`}>
            <h4 id={`${model.version}-prov`} className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Version and data provenance</h4>
            <div className="mt-2"><ModelMetadata model={model} /></div>
            <p className="m-0 mt-3 text-[12.5px] leading-relaxed text-muted">
              Labels come from ChEMBL bioactivity records converted to a common potency scale: active at 10 µM or stronger, inactive at 100 µM or weaker, records between the two
              not used. Compounds: {int(model.nTrain)} train, {int(model.nValidation)} validation, {int(model.nTest)} test.
              {coverage ? ` Of ${int(coverage.scored)} medicines scored, ${int(coverage.inTraining)} were also in this model's training data, so their scores are recall.` : ""}
            </p>
          </section>
          <section aria-labelledby={`${model.version}-lim`}>
            <h4 id={`${model.version}-lim`} className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Known limitations</h4>
            <ul className="m-0 mt-2 grid list-none gap-2 p-0 text-[13.5px] leading-relaxed text-ink-2">
              <li>
                Species, not resistant phenotype:{" "}
                {pathogen && pathogen.resistantStrainFraction !== null
                  ? pathogen.resistantStrainFraction === 0
                    ? `none of ${int(pathogen.labelledRecords)} labelled records names a resistant strain.`
                    : `${pct(pathogen.resistantStrainFraction)} of ${int(pathogen.labelledRecords)} labelled records name a resistant strain.`
                  : "resistant-strain coverage could not be read."}
              </li>
              <li>Published assays report active compounds more often than inactive ones, which inflates headline metrics.</li>
              <li>Held-out compounds come from the same literature as the training data. This is internal validation, not independent validation.</li>
              <li>No per-prediction explanation is stored, so the reason for any single score cannot be stated.</li>
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section aria-labelledby={`${model.version}-perf`}>
            <h4 id={`${model.version}-perf`} className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Recorded evaluation · held-out test split</h4>
            {h ? (
              <>
                <dl className="m-0 mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 text-[13px]">
                  <Metric k="Compounds (active / inactive)" v={`${int(h.n)} (${int(h.nPositive)} / ${int(h.nNegative)})`} />
                  <Metric k="Share labelled active" v={pct(h.prevalence)} />
                  <Metric k="ROC-AUC (discrimination)" v={dec(h.rocAuc)} />
                  <Metric k="PR-AUC" v={dec(h.prAuc)} />
                  <Metric k="PR-AUC, prevalence-adjusted" v={dec(h.prAucNormalized)} />
                  <Metric k="Sensitivity / specificity" v={`${pct(h.sensitivity)} / ${pct(h.specificity)}`} />
                  <Metric k="Brier score (calibration + discrimination)" v={dec(h.brier)} />
                  <Metric k="Expected calibration error" v={dec(model.expectedCalibrationError)} />
                </dl>
                <p className="m-0 mt-2 text-[12px] leading-relaxed text-muted">
                  Discrimination (ranking actives above inactives) is separate from calibration (whether a score means what it says). This model ranks well
                  but is not probability-calibrated, so scores are shown as model scores, never as the chance a medicine is active.
                </p>
              </>
            ) : (
              <p className="m-0 mt-2 text-[13px] text-ink-2">No held-out evaluation is recorded for this version.</p>
            )}
            {model.crossValidation?.rocAuc ? (
              <p className="m-0 mt-2 font-mono text-[11.5px] text-muted">
                {model.crossValidation.nSplits}-fold cross-validation (training portion): ROC-AUC {dec(model.crossValidation.rocAuc.mean)} ± {dec(model.crossValidation.rocAuc.std)}
              </p>
            ) : null}
          </section>

          <section aria-labelledby={`${model.version}-cal`}>
            <h4 id={`${model.version}-cal`} className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Calibration evidence</h4>
            {model.calibration ? (
              <div className="mt-2 grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
                <ReliabilityDiagram bins={model.calibration} label={model.version} />
                <details className="amr-record text-[12px]">
                  <summary className="cursor-pointer font-display text-[12.5px] font-medium text-ink-2">Table of the ten bins</summary>
                  <table className="mt-2 w-full border-collapse text-left font-mono text-[11px] text-ink-2">
                    <caption className="sr-only">Held-out compounds by model-score bin: how many, mean score, share labelled active</caption>
                    <thead>
                      <tr className="text-muted">
                        <th scope="col" className="pb-1 pr-2 font-medium">Score</th>
                        <th scope="col" className="pb-1 pr-2 font-medium">n</th>
                        <th scope="col" className="pb-1 pr-2 font-medium">Mean score</th>
                        <th scope="col" className="pb-1 font-medium">Active</th>
                      </tr>
                    </thead>
                    <tbody>
                      {model.calibration.map((b) => (
                        <tr key={b.lower} className="border-t border-rule-soft">
                          <td className="py-0.5 pr-2">{b.lower.toFixed(1)}–{b.upper.toFixed(1)}</td>
                          <td className="pr-2">{b.count}</td>
                          <td className="pr-2">{b.count ? b.meanScore.toFixed(2) : "—"}</td>
                          <td>{b.observedActive === null ? "—" : pct(b.observedActive, 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </div>
            ) : (
              <p className="m-0 mt-2 text-[13px] text-ink-2">No calibration evidence is recorded for this version.</p>
            )}
          </section>
        </div>
      </div>
      {model.selectionReason ? (
        <p className="m-0 mt-5 border-t border-rule-soft pt-3 text-[12px] leading-relaxed text-muted">
          <span className="font-medium text-ink-2">Why this version is active (recorded):</span> {model.selectionReason}
        </p>
      ) : null}
    </article>
  );
}

function Metric({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt className="text-ink-2">{k}</dt>
      <dd className="m-0 text-right font-mono text-[12.5px] tabular-nums text-ink">{v}</dd>
    </>
  );
}
