import type { Metadata } from "next";
import Link from "next/link";

import { GlassNav } from "@/components/evidence/GlassNav";
import { EvidenceLegend, EvidenceMark, EvidenceStatus } from "@/components/evidence/EvidenceMark";
import { PageSection } from "@/components/evidence/PageSection";
import { Page } from "@/components/primitives";
import { InkCard, Sieve } from "@/components/story/InkCard";
import { OrganismCell } from "@/components/story/diagrams";
import { Journey, Phase, Reading, Source, State, Step } from "@/components/story/MethodParts";
import { Training } from "@/components/story/Training";
import { getRepurposingSummary } from "@/lib/queries/repurposing";
import { getStoryFigures, getTrainingFigures } from "@/lib/queries/story";
import { EVIDENCE_CLASSES, type EvidenceClass } from "@/lib/evidence";
import { NO_EXPLANATION_NOTE } from "@/lib/interpretation";
import { getPathogens } from "@/lib/queries/core";
import { getActiveModels, getModelCoverage } from "@/lib/queries/models";
import {
  DISCOVERY_THRESHOLD_TEXT,
  DOCKING_SCREENING_TARGET_KCAL_MOL,
  LABEL_ACTIVE_MICROMOLAR,
  LABEL_INACTIVE_MICROMOLAR,
} from "@/lib/science";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Methodology and model transparency · AMR Drug Repurposing",
  description:
    "What the platform does and does not do, where its data comes from, how its four models were validated, and what each kind of evidence means.",
};

/**
 * The public methodology and model-transparency page, in six editorial
 * sections. Model figures are drawn from the stored `model_versions` records,
 * so they cannot drift from the models they describe. Detail that only some
 * readers need sits behind a disclosure rather than on the page by default.
 */
export default async function Methodology() {
  const [models, coverage, pathogens, summary, figures, training] = await Promise.all([
    getActiveModels().catch(() => null),
    getModelCoverage().catch(() => null),
    getPathogens(),
    getRepurposingSummary(),
    getStoryFigures(),
    getTrainingFigures(),
  ]);
  const labelled = training.perPathogen.reduce((a, p) => a + p.actives + p.inactives, 0);
  const nav = [
    { id: "approach", letter: "1", label: "Approach" },
    { id: "sources", letter: "2", label: "Sources" },
    { id: "models", letter: "3", label: "The models" },
    { id: "evaluation", letter: "4", label: "Evaluation" },
    { id: "evidence", letter: "5", label: "Evidence" },
    { id: "transparency", letter: "6", label: "Transparency" },
  ];
  const n = (v: number) => v.toLocaleString("en-GB");
  const dec = (v: number | null | undefined, d = 3) =>
    v === null || v === undefined ? "not recorded" : v.toFixed(d);

  return (
    <Page>
      <InkCard kicker="Methodology" figure={<Sieve />}>
        <h1 className="amr-display-1 m-0 mt-6 max-w-[12ch] text-balance !text-[clamp(2.5rem,6vw,5.75rem)]">
          Methodology and <span className="amr-ink-ochre">model transparency.</span>
        </h1>
        <p className="m-0 mt-7 max-w-[52ch] text-[16px] leading-relaxed text-paper/75">
          What the project used, how its four models were trained and checked, and how to read each kind of result.
          Everything here is computational: no new patient or laboratory experiments were performed, and every
          candidate is a lead for laboratory testing.
        </p>
      </InkCard>

      <ol className="amr-journey m-0 mt-10 grid list-none grid-cols-2 gap-x-8 gap-y-10 p-0 md:mt-14 lg:grid-cols-4">
        <Journey i={0} value={n(labelled)} text="labelled laboratory records to learn from" glyph={1} />
        <Journey i={1} value="4" text="models, one per pathogen species" glyph={2} />
        <Journey i={2} value={n(figures.libraryPredictions)} text={`predictions for ${n(summary.medicines)} approved medicines`} glyph={3} />
        <Journey i={3} value={n(summary.candidates)} text="repurposing candidates, leads for the laboratory" glyph={5} accent />
      </ol>

      <GlassNav items={nav} />

      <div className="mt-20 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-[clamp(96px,11vw,160px)]">
        {/* 1 ------------------------------------------------------------- */}
        <PageSection
          id="approach" nav={nav}
          title="Research approach"
          lead="A computational screen of medicines that are already approved, against four bacterial species. It produces leads for a laboratory, and says so on every page."
        >
          <div className="grid gap-x-16 gap-y-14 md:grid-cols-2">
            {APPROACH.map((a) => (
              <div key={a.head}>
                <h3 className={`amr-claim amr-display-3 m-0 ${a.does ? "amr-claim-does" : "amr-claim-not"}`}>{a.head}</h3>
                <ul className="m-0 mt-6 list-none p-0">
                  {a.items.map((t) => (
                    <li key={t} className="border-b border-rule py-4 text-[17px] leading-snug text-ink">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </PageSection>

        {/* 2 ------------------------------------------------------------- */}
        <PageSection
          id="sources" nav={nav}
          title="Data sources and provenance"
          lead="Every figure on the site traces to one of these sources. The counts are read live from the database, not written into the page."
        >
          <ul className="m-0 list-none border-t border-ink p-0">
            <Source
              name="ChEMBL"
              glyph={1}
              role="Laboratory bioactivity records and molecular structures"
              figure={n(labelled)}
              unit="labelled laboratory records used for training"
              kind="experimental"
            />
            <Source
              name="Molecular structures"
              glyph={2}
              role="The broader molecular dataset the pipeline works from"
              figure={n(figures.validMolecules)}
              unit="valid structures, each stored as a fingerprint"
              kind="computational"
            />
            <Source
              name="FDA Orange Book"
              glyph={1}
              role="Which medicines are approved"
              figure={n(summary.medicines)}
              unit="approved medicines in the screening library"
              kind="clinical"
            />
            <Source
              name="ClinicalTrials.gov"
              glyph={5}
              role="Registered clinical-study history"
              figure={`${n(figures.registryChecked)} / ${n(summary.medicines)}`}
              unit={`medicines checked · ${n(summary.registeredStudies)} registered studies`}
              kind="clinical"
            />
            <Source
              name="Protein Data Bank (PDB)"
              glyph={4}
              role="3D protein structures for docking"
              figure={String(figures.targets.length)}
              unit={`targets: ${figures.targets.map((t) => `${t.name}${t.pdbId ? ` (${t.pdbId})` : ""}`).join("; ")}`}
              kind="computational"
            />
            <Source
              name="RDKit and AutoDock Vina"
              glyph={2}
              role="Software: RDKit processes and standardises structures; AutoDock Vina runs the docking"
              figure={n(figures.dockedMedicines)}
              unit="library medicines docked so far (a subset)"
              kind="computational"
            />
          </ul>
          <p className="m-0 mt-6 max-w-[66ch] text-[15px] leading-relaxed text-muted">
            The {n(figures.validMolecules)} molecular structures and the {n(summary.medicines)} approved
            medicines are different populations. They are never added together.
          </p>
        </PageSection>

        {/* 3 ------------------------------------------------------------- */}
        <PageSection
          id="models" nav={nav}
          title="Understanding the existing models"
          lead="Four models, one per species, each trained on published laboratory measurements and checked on molecules it had not seen."
        >
          <Training data={training} threshold={DISCOVERY_THRESHOLD_TEXT} />

          {models === null ? (
            <p className="m-0 mt-10 text-[14px] text-muted">Could not load the model registry right now.</p>
          ) : models.length === 0 ? (
            <p className="m-0 mt-10 text-[14px] text-ink-2">No active model is recorded.</p>
          ) : (
            <ul className="amr-bento m-0 mt-10 grid list-none gap-2.5 p-0 sm:gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {models.map((m) => {
                const c = coverage?.find((x) => x.modelVersion === m.version);
                const label = pathogens.find((p) => p.key === m.pathogenKey)?.label ?? m.pathogenKey;
                return (
                  <li key={m.version} className="amr-card flex flex-col gap-3 border border-rule bg-raised p-4">
                    <div className="flex items-center gap-2.5">
                      <OrganismCell pathogen={m.pathogenKey} size={28} />
                      <div>
                        <p className="m-0 font-display text-[15px] font-semibold text-ink">{label}</p>
                        <p className="m-0 font-mono text-[11px] text-muted">{m.version}</p>
                      </div>
                    </div>
                    <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
                      <Stat k="Ranking (ROC-AUC)" v={dec(m.heldOut?.rocAuc)} />
                      <Stat k="Calibration error" v={dec(m.expectedCalibrationError)} />
                      <Stat k="Held-out compounds" v={m.heldOut ? n(m.heldOut.n) : "not recorded"} />
                      <Stat k="Medicines in training" v={c ? `${n(c.inTraining)} of ${n(c.scored)}` : "not recorded"} />
                    </dl>
                    <Link
                      href={`/models/${m.version}`}
                      className="mt-auto font-display text-[12.5px] font-semibold text-ink"
                    >
                      Full model card <span data-arrow aria-hidden="true">→</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <Disclosure summary="How the training worked, step by step">
            <div className="grid gap-4">
              <Phase name="Prepare the data" note="From published measurements to labelled examples">
                <Step n="01" title="Gather published measurements for each species" chip={n(labelled + training.ambiguous) + " records gathered"}>
                  Laboratory records from ChEMBL for MRSA, <em>E. coli</em>, <em>K. pneumoniae</em> and{" "}
                  <em>M. tuberculosis</em>: how much of a molecule it took to stop the pathogen growing.
                </Step>
                <Step n="02" title="Put every measurement on one scale">
                  Records come in different units. Each is converted to a molar concentration, so a value in
                  micrograms per millilitre and a value in micromolar can be compared. A record whose
                  structure cannot be read is dropped rather than guessed.
                </Step>
                <Step n="03" title="Label each record, or leave it out" chip={n(labelled) + " kept, " + n(training.ambiguous) + " left out"}>
                  Active if growth stopped at {LABEL_ACTIVE_MICROMOLAR} µM or less ({n(training.perPathogen.reduce((a, p) => a + p.actives, 0))}{" "}
                  records). Inactive if it took {LABEL_INACTIVE_MICROMOLAR} µM or more (
                  {n(training.perPathogen.reduce((a, p) => a + p.inactives, 0))}). In between is too close to
                  call: {n(training.ambiguous)} records left out. A &ldquo;greater than&rdquo; measurement can
                  only ever count as inactive, and a &ldquo;less than&rdquo; one only as active.
                </Step>
                <Step n="04" title="Describe each molecule as a fingerprint" chip={n(figures.validMolecules) + " fingerprints"}>
                  Each structure is turned into a molecular fingerprint: a fixed-length pattern of
                  structural features that lets a computer compare molecules.
                </Step>
              </Phase>
              <Phase name="Learn" note="One model per species, checked on molecules it has not seen">
                <Step n="05" title="Train one model per species" chip={"4 models"}>
                  A machine-learning model learns which fingerprint features go with activity for that
                  species. It learns from earlier laboratory observations; it does not simulate a patient.
                </Step>
                <Step n="06" title="Check it on molecules it has not seen">
                  Part of the data is held back during training, and the model is judged on it. Molecules
                  that share a core structure are kept on the same side of that split, so the check is not
                  flattered by near-copies.
                </Step>
              </Phase>
              <Phase name="Use" note="Scoring the approved medicines, then setting aside what is already known">
                <Step n="07" title="Score every approved medicine" chip={n(figures.libraryPredictions) + " predictions"}>
                  Each of the {n(summary.medicines)} medicines gets an AI-predicted activity for each of
                  the four species ({n(figures.libraryPredictions)} predictions). {n(summary.withActivity)}{" "}
                  reach {DISCOVERY_THRESHOLD_TEXT} for at least one species, a discovery filter rather than
                  a clinical cutoff.
                </Step>
                <Step n="08" title="Set aside what is already an antimicrobial" chip={n(summary.candidates) + " candidates"}>
                  Existing antimicrobials ({n(summary.existingAntibacterials)}) are identified from WHO ATC
                  codes and FDA pharmacologic classes, never from a name. {n(summary.needsReview)} that
                  neither source classifies are kept for review, not counted.{" "}
                  <strong className="font-semibold text-computational">{n(summary.candidates)}</strong> repurposing
                  candidates remain.
                </Step>
              </Phase>
            </div>
            <div className="mt-6 rounded-card border border-accent bg-raised p-5">
              <p className="m-0 font-display text-[15px] font-semibold text-ink">A known limit</p>
              <p className="m-0 mt-1.5 max-w-[75ch] text-[14px] leading-relaxed text-ink-2">
                Few training records name a resistant strain (
                {training.perPathogen
                  .map((p) => {
                    const t = p.actives + p.inactives;
                    return `${p.label} ${t ? ((p.resistant / t) * 100).toFixed(1) : "0.0"}%`;
                  })
                  .join(", ")}
                ). The models therefore predict activity against the species, not against the resistant
                phenotype.
              </p>
            </div>
          </Disclosure>

          <Disclosure summary="How newly approved medicines are scored">
            <p className="m-0 max-w-[70ch] text-[14px] leading-relaxed text-ink-2">
              A self-hosted update worker, run separately from this website, checks the FDA Orange
              Book and ChEMBL for newly approved medicines, scores each new one with the same four
              trained models, and publishes the results here. It runs on demand as a batch job.
            </p>
            <ol className="amr-bento m-0 mt-4 grid list-none gap-2 p-0 sm:grid-cols-2">
              {[
                ["Finds", "new approved medicines and their structures"],
                ["Scores", "each with the four trained models; it never retrains on new data"],
                ["Checks itself", "model files are checksum-verified and a known-answer test runs on every start"],
                ["Publishes", "the new predictions to the database this site reads"],
              ].map(([verb, text], i) => (
                <li key={verb} className="flex gap-3 rounded-control border border-rule-soft bg-paper p-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-accent font-mono text-[11px] text-accent">
                    {i + 1}
                  </span>
                  <span className="text-[13px] leading-snug text-ink-2">
                    <strong className="font-display font-semibold text-ink">{verb}</strong> {text}
                  </span>
                </li>
              ))}
            </ol>
            <p className="m-0 mt-4 text-[13px] leading-relaxed text-muted">
              The worker does not yet classify new medicines as antimicrobial or not. Until that step
              runs, a new medicine reads &ldquo;not yet checked&rdquo; and is not counted as a
              repurposing candidate.
            </p>
          </Disclosure>
        </PageSection>

        {/* 4 ------------------------------------------------------------- */}
        <PageSection
          id="evaluation" nav={nav}
          title="Model evaluation and limitations"
          lead="Each model was measured once on a held-out split of the same literature. That is internal validation: it is not independent, and it is not a laboratory result."
        >
          {models && models.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-[13px]">
                <caption className="sr-only">
                  Held-out evaluation of each active model, read from the stored model records.
                </caption>
                <thead>
                  <tr className="border-b border-rule text-left text-muted">
                    <th scope="col" className="py-2 pr-4 font-normal">Model</th>
                    <th scope="col" className="py-2 pr-4 font-normal">Held-out compounds</th>
                    <th scope="col" className="py-2 pr-4 font-normal">Ranking (ROC-AUC)</th>
                    <th scope="col" className="py-2 pr-4 font-normal">PR-AUC, prevalence-adjusted</th>
                    <th scope="col" className="py-2 pr-4 font-normal">Brier score</th>
                    <th scope="col" className="py-2 font-normal">Calibration error (ECE)</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums text-ink">
                  {models.map((m) => (
                    <tr key={m.version} className="border-b border-rule-soft">
                      <th scope="row" className="py-2.5 pr-4 text-left font-mono font-medium">
                        <Link href={`/models/${m.version}`}>{m.version}</Link>
                      </th>
                      <td className="py-2.5 pr-4">{m.heldOut ? n(m.heldOut.n) : "not recorded"}</td>
                      <td className="py-2.5 pr-4">{dec(m.heldOut?.rocAuc)}</td>
                      <td className="py-2.5 pr-4">{dec(m.heldOut?.prAucNormalized)}</td>
                      <td className="py-2.5 pr-4">{dec(m.heldOut?.brier)}</td>
                      <td className="py-2.5">{dec(m.expectedCalibrationError)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="m-0 text-[14px] text-muted">Evaluation records are unavailable.</p>
          )}

          <p className="m-0 mt-6 max-w-[70ch] text-[14px] leading-relaxed text-ink-2">
            Ranking is strong across all four models: given one active and one inactive compound, each
            model orders them correctly most of the time. Calibration is the weaker half. The
            calibration error above is the average gap between a score and the share of held-out
            compounds at that score that were actually active. Because that gap is material, the site
            calls the output a <strong className="font-semibold">model score</strong> and never a
            probability of clinical benefit.
          </p>

          <div className="mt-16">
            <h3 className="amr-display-4 m-0 mb-6 text-ink">
              Four questions a score cannot answer alone
            </h3>
            <ul className="m-0 grid list-none gap-x-8 gap-y-8 p-0 sm:grid-cols-2 lg:grid-cols-4">
              {CONCEPTS.map((c) => (
                <li key={c.head} className="border-t border-ink pt-4">
                  <EvidenceStatus kind={c.kind} label={c.state} />
                  <p className="m-0 mt-4 font-display text-[19px] font-semibold tracking-[-0.01em] text-ink">{c.head}</p>
                  <p className="m-0 mt-1.5 text-[15px] leading-relaxed text-ink-2">{c.body}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-16">
            <h3 className="amr-display-4 m-0 mb-6 text-ink">Known limits</h3>
            <ul className="m-0 grid list-none gap-x-16 border-t border-ink p-0 md:grid-cols-2">
              {LIMITS.map((l) => (
                <li key={l} className="border-b border-rule py-4 text-[15px] leading-relaxed text-ink-2">
                  {l}
                </li>
              ))}
            </ul>
          </div>

          <p className="m-0 mt-8 max-w-[70ch] border-t border-rule pt-5 text-[14px] leading-relaxed text-ink-2">
            <strong className="font-semibold">Production and experimental models are separate.</strong>{" "}
            Only the versions listed above score anything shown on this site. Refinement work on
            calibration is carried out locally against the same frozen dataset; those experimental
            versions are not deployed, are not used for any score here, and need independent
            scientific review and owner approval before they could be.
          </p>
        </PageSection>

        {/* 5 ------------------------------------------------------------- */}
        <PageSection
          id="evidence" nav={nav}
          title="Understanding scientific evidence"
          lead="The site keeps eight kinds of evidence apart and never merges them into a single verdict. This is how to read each one."
        >
          <div className="border-t border-ink">
            <Reading
              kind="computational"
              term="AI-predicted activity, e.g. 81%"
              means="How strongly the model expects the molecule to be active against that species in a laboratory test, given the patterns it learned."
              not="A chance of curing anyone, a measurement, or a statement about the resistant strain."
              how={`Compare medicines against the same species. ${DISCOVERY_THRESHOLD_TEXT} is where the site starts listing a medicine as worth a closer look.`}
            />
            <Reading
              kind="computational"
              term="Docking score, e.g. −9.7 kcal/mol"
              means="A computer estimate of how well the molecule fits one selected pathogen protein. More negative is a better fit."
              not="Proof that the molecule binds, or that it has an antimicrobial effect."
              how={`This project screens at ${DOCKING_SCREENING_TARGET_KCAL_MOL.toFixed(1)} kcal/mol, its own target rather than a universal cutoff. Only a subset of medicines has been docked.`}
            />
            <Reading
              kind="clinical"
              term="Registered study"
              means="A study listed on ClinicalTrials.gov names the medicine."
              not="That the study succeeded, or that the medicine is approved for that use."
              how="Read the listed condition: most registered studies are for the medicine's existing use."
            />
            <Reading
              kind="experimental"
              term="Laboratory record"
              means="A measured result from a published laboratory test, recorded in ChEMBL."
              not="A clinical result. Laboratory activity does not show a medicine works in people."
              how="These are the measurements the models learned from, shown separately from any prediction."
            />
          </div>

          <dl className="m-0 mt-16 grid gap-x-10 gap-y-8 md:grid-cols-3">
            <State kind="none" term="No evidence found">
              The source was searched and nothing matched. It is not the same as &ldquo;does not work&rdquo;.
            </State>
            <State kind="unchecked" term="Not yet checked">
              The source has not been searched for this medicine yet.
            </State>
            <State term="No effect" glyph="≠">
              A different statement altogether, which needs actual negative evidence. This site never
              makes it.
            </State>
          </dl>

          <div className="mt-16">
            <h3 className="amr-display-4 m-0 mb-6 text-ink">The eight kinds</h3>
            <EvidenceLegend kinds={EVIDENCE_CLASSES} />
          </div>

          <div className="mt-16">
            <h3 className="amr-display-4 m-0 mb-6 text-ink">
              Docking: a structural hypothesis, nothing measured
            </h3>
            <div className="grid gap-4 md:grid-cols-3">
              <Card tone="structural" head="Method">
                <li>AutoDock Vina 1.2.5, CPU.</li>
                <li>One solved protein per organism, taken from the PDB.</li>
                <li>
                  Where the structure has a bound cofactor, the batch stage keeps it in the
                  receptor; the earlier top-candidates stage docked the empty pocket.
                </li>
              </Card>
              <Card tone="structural" head="Target">
                <li>{DOCKING_SCREENING_TARGET_KCAL_MOL.toFixed(1)} kcal/mol is this project&rsquo;s own mark, not a universal cutoff.</li>
              </Card>
              <Card tone="future" head="Later" dashed>
                <li>Other engines need independent review before any result could be shown here.</li>
              </Card>
            </div>
          </div>
        </PageSection>

        {/* 6 ------------------------------------------------------------- */}
        <PageSection
          id="transparency" nav={nav}
          title="Scientific transparency and documentation"
          lead="Which versions are live, what each model record contains, and where the code is."
        >
          {models && models.length > 0 ? (
            <ul className="amr-bento m-0 grid list-none gap-2.5 p-0 sm:gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {models.map((m) => (
                <li key={m.version} className="amr-card border border-rule bg-raised p-4">
                  <p className="m-0 font-mono text-[13px] font-medium text-ink">
                    <Link href={`/models/${m.version}`}>{m.version}</Link>
                  </p>
                  <p className="m-0 mt-1 font-mono text-[11px] text-muted">{m.datasetVersion}</p>
                  <p className="m-0 font-mono text-[11px] text-muted">trained {m.trainedAt.slice(0, 10)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-[14px] text-muted">Version records are unavailable.</p>
          )}
          <p className="m-0 mt-4 max-w-[70ch] text-[13px] leading-relaxed text-muted">
            Active versions only; retired ones stay in the database. A new version needs separate
            scientific review before it replaces one shown here. {NO_EXPLANATION_NOTE}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-card border border-ink bg-raised px-5 py-5 md:px-7">
            <div>
              <p className="m-0 font-display text-[18px] font-semibold text-ink">The code behind it</p>
              <p className="m-0 mt-1 max-w-[60ch] text-[14px] leading-relaxed text-ink-2">
                The pipeline, the models&rsquo; training, the checks and this website are in one public
                repository on GitHub. The people, sources and software behind it are named on{" "}
                <Link href="/credits" className="amr-cred-link text-ink">Behind the Research</Link>.
              </p>
            </div>
            <a
              href="https://github.com/VED2107/amr-drug-repurposing"
              target="_blank"
              rel="noreferrer"
              className="amr-btn-quiet"
            >
              <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
                />
              </svg>
              github.com/VED2107/amr-drug-repurposing <span data-arrow aria-hidden="true">↗</span>
            </a>
          </div>
        </PageSection>
      </div>

      <div className="amr-gap flex flex-wrap gap-3">
        <Link href="/dashboard" className="amr-btn">
          Open the dashboard <span data-arrow aria-hidden="true">→</span>
        </Link>
        <Link href="/" className="amr-btn-quiet">
          Back to the overview
        </Link>
      </div>
    </Page>
  );
}

/** Detail that only some readers need: closed by default, no motion. */
function Disclosure({ summary, children }: { summary: string; children: React.ReactNode }) {
  return (
    <details className="amr-record mt-10 rounded-card border border-rule bg-paper">
      <summary className="cursor-pointer px-4 py-3.5 font-display text-[14px] font-semibold text-ink">
        {summary}
      </summary>
      <div className="border-t border-rule-soft p-4 md:p-6">{children}</div>
    </details>
  );
}

function Card({ tone, head, dashed, children }: { tone: EvidenceClass; head: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <div className={`amr-card border bg-raised p-6 ${dashed ? "border-dashed border-rule-strong" : "border-rule"}`}>
      <EvidenceMark kind={tone} />
      <p className="m-0 mt-3 font-display text-[17px] font-semibold text-ink">{head}</p>
      <ul className="m-0 mt-2 grid list-disc gap-1.5 pl-4 text-[15px] leading-relaxed text-ink-2">{children}</ul>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-muted">{k}</dt>
      <dd className="m-0 font-mono text-[13px] font-medium tabular-nums text-ink">{v}</dd>
    </div>
  );
}

const CONCEPTS: { head: string; body: string; state: string; kind: EvidenceClass }[] = [
  { head: "Discrimination", body: "Does it rank actives above inactives? Recorded on held-out data.", state: "Documented", kind: "documented" },
  { head: "Calibration", body: "Does 0.7 mean 70% active? Not corrected: scores are model scores.", state: "Poor to moderate", kind: "unavailable" },
  { head: "Uncertainty", body: "How unsure is it about one molecule? Not stored.", state: "Unavailable", kind: "unavailable" },
  { head: "Effectiveness", body: "Does it work in a patient? Outside what this site can say.", state: "Out of scope", kind: "unavailable" },
];

const APPROACH = [
  {
    head: "It does",
    does: true,
    items: [
      "Score approved medicines for four bacteria.",
      "Gather the public record, labelled by kind.",
      "Show model provenance and limits beside each score.",
    ],
  },
  {
    head: "It does not",
    does: false,
    items: [
      "Show a medicine treats or cures infection.",
      "Cover resistant strains or give dosing advice.",
      "Show a score is a probability a patient responds.",
    ],
  },
];

const LIMITS = [
  "Validation is internal: a held-out split of the same literature. No external or laboratory validation.",
  "The random forests are not probability-calibrated.",
  "Few training labels name a resistant strain. Scores describe species.",
  "Training labels lean active: papers report actives more often.",
  "Some medicines are in a model's training data. Those scores are recall.",
  "No per-prediction explanation and no published trial results are stored.",
];
