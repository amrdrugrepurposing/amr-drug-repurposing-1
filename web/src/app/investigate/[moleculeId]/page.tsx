import Link from "next/link";
import { notFound } from "next/navigation";

import { CandidateList, ComputationalBlock } from "@/components/investigate";
import { ClinicalEvidence } from "@/components/evidence/ClinicalEvidence";
import { DossierNav, DossierSection } from "@/components/evidence/DossierSection";
import { EvidenceSummary } from "@/components/evidence/EvidenceSummary";
import { ExperimentalEvidence } from "@/components/evidence/ExperimentalEvidence";
import { ApprovedUse, MedicalRecord } from "@/components/evidence/MedicalBackground";
import { MedicineIntelligenceHeader } from "@/components/evidence/MedicineIntelligenceHeader";
import { PredictionInterpretation } from "@/components/evidence/PredictionInterpretation";
import { PredictionSummary } from "@/components/evidence/PredictionSummary";
import { ResearchLimitations } from "@/components/evidence/ResearchLimitations";
import { DockingExplainer, DockingProvenance, DockingRuler } from "@/components/evidence/StructuralEvidence";
import { Page } from "@/components/primitives";
import { RememberVisit } from "@/components/search/CommandSearch";
import { OrganismCell } from "@/components/story/diagrams";
import { medicineName } from "@/lib/format";
import { buildEvidenceSummary } from "@/lib/evidenceSummary";
import { interpretPrediction, readMedicalBackground } from "@/lib/interpretation";
import { modelForScore } from "@/lib/models";
import {
  getBrandsForMolecule,
  getMeasuredCountsByPathogen,
  getMedicineByMoleculeId,
  getPathogens,
  getPredictionsForMolecule,
  wasClinicallyChecked,
} from "@/lib/queries/core";
import { getActiveModels } from "@/lib/queries/models";
import { getExistingUse, getRepurposingCandidates } from "@/lib/queries/repurposing";
import {
  countStudiesForMedicine,
  getBestDocking,
  getStereoisomerInTraining,
  getStructureSmiles,
  getStudies,
  getStudyConditionsForMedicine,
} from "@/lib/queries/investigate";
import { dockingOpsEnabled } from "@/lib/dockingOps";
import { getMedicineDocking } from "@/lib/queries/docking";
import {
  DISCOVERY_THRESHOLD_TEXT,
  DOCKING_SCREENING_TARGET_KCAL_MOL,
} from "@/lib/science";
import { isPathogenKey, PATHOGEN_KEYS, type PathogenKey } from "@/lib/types";
import { chemblCompound, pdbStructure } from "@/lib/links";
import { firstValue, numberParam, withParams, type RawSearchParams } from "@/lib/url";

export const dynamic = "force-dynamic";

const STUDY_STATUS = ["open", "finished", "stopped"] as const;

/**
 * One medicine as a research dossier, sections A to I. Every medicine opens
 * at a URL that names it, so a result survives a refresh or a share. Each
 * section holds one kind of evidence (see `lib/evidence.ts`) and the sections
 * are never merged into a single score.
 */
/** The tab names the medicine, so a reader with several dossiers open can tell them apart. */
export async function generateMetadata(props: { params: Promise<{ moleculeId: string }> }) {
  const { moleculeId } = await props.params;
  const medicine = await getMedicineByMoleculeId(decodeURIComponent(moleculeId)).catch(() => null);
  return { title: medicine ? `${medicineName(medicine.genericName)} · AMR Drug Repurposing` : "Medicine not found · AMR Drug Repurposing" };
}

export default async function MedicinePage(props: {
  params: Promise<{ moleculeId: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { moleculeId: raw } = await props.params;
  const moleculeId = decodeURIComponent(raw);
  const params = await props.searchParams;

  const studyCondition = (firstValue(params, "sc") ?? "").trim();
  const studyText = (firstValue(params, "sq") ?? "").trim().slice(0, 80);
  const ssRaw = firstValue(params, "ss");
  const studyStatus = STUDY_STATUS.find((v) => v === ssRaw);
  const chosen = firstValue(params, "p");
  const candidatePage = numberParam(params, "cp") ?? 1;
  // "all" asks for every candidate for the pathogen, not only those sharing a
  // recorded therapeutic subgroup with this medicine.
  const candidateScope = firstValue(params, "cs") === "all" ? "all" : "related";
  const early = isPathogenKey(chosen)
    ? getRepurposingCandidates({
        pathogenKey: chosen,
        exclude: moleculeId,
        shareClassWith: candidateScope === "related" ? moleculeId : undefined,
        page: candidatePage,
      })
    : null;
  early?.catch(() => undefined);

  // Core queries: without these there is nothing to show, so a failure reaches the error page.
  const [medicine, pathogens, predictions, smiles] = await Promise.all([
    getMedicineByMoleculeId(moleculeId),
    getPathogens(),
    getPredictionsForMolecule(moleculeId),
    getStructureSmiles(moleculeId),
  ]);
  if (!medicine) notFound();

  // Supporting queries degrade one by one. A rejected query yields `undefined`
  // and the section says "could not load": a database failure is not a
  // scientific statement and must never read as "no evidence".
  const settled = await Promise.allSettled([
    getBrandsForMolecule(moleculeId), // 0
    getMeasuredCountsByPathogen(moleculeId), // 1
    getBestDocking(moleculeId), // 2
    wasClinicallyChecked(moleculeId), // 3
    getStereoisomerInTraining(moleculeId), // 4
    getStudyConditionsForMedicine(moleculeId), // 5
    getStudies({
      // 6
      moleculeId,
      terms: studyCondition ? [studyCondition.toLowerCase()] : undefined,
      text: studyText || undefined,
      statusGroup: studyStatus,
      page: numberParam(params, "sp") ?? 1,
    }),
    countStudiesForMedicine(moleculeId), // 7
    getExistingUse([moleculeId]), // 8
    getMedicineDocking(moleculeId), // 9
    getActiveModels(), // 10
  ]);

  type Settled<T> = PromiseSettledResult<Awaited<T>>;
  const ok = <T,>(s: Settled<T>): T | undefined => (s.status === "fulfilled" ? s.value : undefined);

  const brands = ok(settled[0] as Settled<ReturnType<typeof getBrandsForMolecule>>) ?? [];
  const measured = ok(settled[1] as Settled<ReturnType<typeof getMeasuredCountsByPathogen>>);
  const docking = ok(settled[2] as Settled<ReturnType<typeof getBestDocking>>);
  const clinical = ok(settled[3] as Settled<ReturnType<typeof wasClinicallyChecked>>);
  const stereo = ok(settled[4] as Settled<ReturnType<typeof getStereoisomerInTraining>>) ?? [];
  const conditions = ok(settled[5] as Settled<ReturnType<typeof getStudyConditionsForMedicine>>) ?? [];
  const studies = ok(settled[6] as Settled<ReturnType<typeof getStudies>>);
  const studyTotal = ok(settled[7] as Settled<ReturnType<typeof countStudiesForMedicine>>);
  const usesMap = ok(settled[8] as Settled<ReturnType<typeof getExistingUse>>);
  const campaign = ok(settled[9] as Settled<ReturnType<typeof getMedicineDocking>>) ?? null;
  const registry = ok(settled[10] as Settled<ReturnType<typeof getActiveModels>>) ?? [];

  const measuredFailed = settled[1].status === "rejected";
  const dockingFailed = settled[2].status === "rejected" && settled[9].status === "rejected";
  const clinicalFailed = settled[3].status === "rejected";
  const studiesFailed = settled[6].status === "rejected";
  const studyTotalFailed = settled[7].status === "rejected";
  const usesFailed = settled[8].status === "rejected";

  const label = (key: PathogenKey) => pathogens.find((p) => p.key === key)?.label ?? key;
  const predictionFor = (key: PathogenKey) => predictions.find((p) => p.pathogenKey === key) ?? null;
  const predicted = PATHOGEN_KEYS.filter((k) => predictionFor(k) !== null);
  const highest = predicted.length
    ? predicted.reduce((a, b) => ((predictionFor(a)?.probability ?? 0) >= (predictionFor(b)?.probability ?? 0) ? a : b))
    : null;
  const focus: PathogenKey | null = isPathogenKey(chosen) ? chosen : highest;

  const candidates = early
    ? await early
    : focus
      ? await getRepurposingCandidates({
          pathogenKey: focus,
          exclude: moleculeId,
          shareClassWith: candidateScope === "related" ? moleculeId : undefined,
          page: candidatePage,
        })
      : null;
  // A medicine with no recorded ATC code has no therapeutic subgroup to share,
  // so the related list would be empty for a reason the reader cannot see.
  // Fall back to every candidate for the pathogen and say which list this is.
  const relatedEmpty = candidateScope === "related" && candidates !== null && candidates.total === 0;
  const allCandidates = relatedEmpty && focus
    ? await getRepurposingCandidates({ pathogenKey: focus, exclude: moleculeId, page: candidatePage }).catch(() => null)
    : null;
  const shownCandidates = allCandidates ?? candidates;
  const showingRelated = candidateScope === "related" && !relatedEmpty;

  const path = `/investigate/${encodeURIComponent(moleculeId)}`;
  const n = (v: number) => v.toLocaleString("en-GB");
  const name = medicineName(medicine.genericName);
  const brandNames = [...new Set(brands.map((b) => b.brandName).filter((b): b is string => !!b).map(medicineName))];
  const use = usesMap?.get(moleculeId);
  const reading = usesFailed
    ? {
        ...readMedicalBackground(null),
        roleLabel: "Classification could not be loaded",
        summary: "The classification records could not be read right now. This is a loading problem, not a finding.",
      }
    : readMedicalBackground(use ?? null);
  const labTotal = measured ? PATHOGEN_KEYS.reduce((a, k) => a + (measured[k]?.records ?? 0), 0) : null;
  const product = (medicine.dosageForm ?? medicine.route ?? "")
    .split(";")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .join(", ");

  // Docking per organism, from the batch campaign when present, else the stored legacy scores.
  const dockingFor = (key: PathogenKey) => {
    if (campaign) {
      const done = campaign.find((d) => d.pathogenKey === key && d.status === "COMPLETED" && d.bestAffinity != null);
      if (done) return { state: "scored" as const, scoreKcalMol: done.bestAffinity as number };
      return { state: "not-run" as const };
    }
    if (dockingFailed) return null;
    const legacy = docking?.find((d) => d.pathogenKey === key);
    return legacy ? { state: "scored" as const, scoreKcalMol: legacy.scoreKcalMol } : { state: "not-run" as const };
  };

  const cards = PATHOGEN_KEYS.map((key) => {
    const p = predictionFor(key);
    const pathogen = pathogens.find((x) => x.key === key);
    const interpretation = p
      ? interpretPrediction({
          pathogenKey: key,
          pathogenLabel: label(key),
          score: p.probability,
          scoreModelVersion: p.modelVersion,
          model: modelForScore(p.modelVersion, registry, key),
          inTrainingData: p.inTrainingData,
          trainingSplit: p.trainingSplit,
          trainingLabel: p.trainingLabel ?? null,
          stereoisomerInTraining: stereo.includes(key),
          resistantStrainFraction: pathogen?.resistantStrainFraction ?? null,
          labRecords: measured ? { records: measured[key]?.records ?? 0, actives: measured[key]?.actives ?? 0 } : null,
          studiesMentioning: clinical?.checked && !studyTotalFailed ? (studyTotal ?? null) : null,
          studiesForPathogen: null,
          docking: dockingFor(key),
        })
      : null;
    return { pathogenKey: key, label: label(key), score: p?.probability ?? null, modelVersion: p?.modelVersion ?? null, interpretation };
  });

  const dockRows = campaign ?? null;
  const dockingScored = campaign
    ? campaign.filter((d) => d.status === "COMPLETED" && d.bestAffinity != null).length
    : docking
      ? docking.length
      : null;
  const summary = buildEvidenceSummary({
    predictionCount: predictions.length,
    predictionsInTraining: predictions.some((p) => p.inTrainingData === null)
      ? null
      : predictions.filter((p) => p.inTrainingData).length,
    studiesChecked: clinicalFailed ? null : (clinical?.checked ?? false),
    studyTotal: studyTotalFailed ? null : (studyTotal ?? null),
    labRecords: measuredFailed ? null : labTotal,
    dockingScored: dockingFailed ? null : dockingScored,
    dockingTargets: campaign ? campaign.length : 4,
    classified: usesFailed ? null : !!(use && (use.status || use.indications.length || use.atcGroups.length || use.fdaClasses.length)),
  });
  const latest = predictions.map((p) => p.predictedAt).sort().at(-1);

  // The letters follow the page, top to bottom: A is the identity header, and
  // the evidence summary closes the dossier because it summarises what came
  // before it. A letter names a position, so it is never left out of order.
  const nav = [
    { id: "predictions", letter: "B", label: "Predictions" },
    { id: "structural", letter: "C", label: "Docking" },
    { id: "understanding", letter: "D", label: "Meaning" },
    { id: "background", letter: "E", label: "Approved use" },
    { id: "experimental", letter: "F", label: "Laboratory" },
    { id: "clinical", letter: "G", label: "Studies" },
    { id: "limitations", letter: "H", label: "Cannot show" },
    { id: "summary", letter: "I", label: "Evidence summary" },
  ];

  return (
    <Page>
      <RememberVisit label={name} href={`/investigate/${encodeURIComponent(moleculeId)}`} note="Medicine dossier" />
      <MedicineIntelligenceHeader
        moleculeId={moleculeId}
        name={name}
        reading={reading}
        hasStructure={smiles !== null}
        productLine={`FDA-approved product${product ? ` (${product})` : ""}${
          brandNames.length
            ? `, marketed as ${brandNames.slice(0, 3).join(", ")}${brandNames.length > 3 ? ` and ${brandNames.length - 3} more` : ""}`
            : ""
        }.${latest ? ` Model scores computed ${latest.slice(0, 10)}.` : ""}`}
        facts={[
          { label: "Registered studies", value: clinicalFailed || studyTotalFailed ? "—" : clinical?.checked ? n(studyTotal ?? 0) : "Not yet checked" },
          { label: "Lab records", value: measuredFailed || labTotal === null ? "—" : n(labTotal) },
          { label: "Organisms scored", value: `${predicted.length} of 4` },
        ]}
        approvedUse={<ApprovedUse use={use} name={name} failed={usesFailed} />}
      />
      <div className="mt-8">
        <MedicalRecord use={use} />
      </div>

      <div className="mt-6">
        <DossierNav items={nav} />
      </div>

      <div className="mt-14 grid gap-16 md:gap-20">
        <DossierSection
          id="predictions"
          letter="B"
          title="AI activity predictions"
          kind="prediction"
          lead={`A model score at or above ${DISCOVERY_THRESHOLD_TEXT} lists a medicine for investigation. It is a screening mark, not a clinical cut-off.`}
        >
          <PredictionSummary cards={cards} />
          <p className="m-0 mt-3 max-w-[68ch] text-[12.5px] leading-relaxed text-muted">
            The four random-forest models are not probability-calibrated, so a score is not the chance that the medicine
            is active, and it is never the chance that a patient responds.
          </p>
        </DossierSection>

        <DossierSection id="structural" letter="C" title="Molecular docking" kind="structural" kindLabel="Computational structural evidence, nothing measured">
          <div className="grid gap-5">
            <DockingExplainer target={DOCKING_SCREENING_TARGET_KCAL_MOL} />
            {dockRows && dockRows.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {dockRows.map((d) =>
                  d.status === "COMPLETED" && d.bestAffinity != null ? (
                    <div key={d.targetId} className="amr-card flex flex-col rounded-card border border-rule bg-raised p-5">
                      <DockingRuler
                        score={d.bestAffinity}
                        target={DOCKING_SCREENING_TARGET_KCAL_MOL}
                        pathogen={d.pathogenKey as PathogenKey}
                        pathogenLabel={label(d.pathogenKey as PathogenKey)}
                        targetName={d.proteinName}
                        href={d.pdbId ? pdbStructure(d.pdbId) : null}
                        pdbId={d.pdbId}
                      />
                      <DockingProvenance
                        proteinName={d.proteinName}
                        pdbId={d.pdbId}
                        provenance={d.provenance}
                        jobId={d.jobId}
                        jobHref={dockingOpsEnabled() && d.jobId ? `/docking/${d.jobId}` : null}
                      />
                    </div>
                  ) : (
                    // A div, not a p: the provenance inside is a <details>, which a
                    // paragraph cannot hold (the parser closes the p and hydration fails).
                    <div key={d.targetId} className="flex items-start gap-3 rounded-card border border-dashed border-rule-strong p-5 text-[13px] leading-snug text-ink-2">
                      <OrganismCell pathogen={d.pathogenKey as PathogenKey} size={22} />
                      <span>
                        {d.proteinName} <span className="text-muted">({label(d.pathogenKey as PathogenKey)})</span>
                        <span className="mt-1 block font-mono text-[12px] text-muted">
                          {d.status === "QUEUED" || d.status === "RUNNING" || d.status == null
                            ? "Not yet docked: queued in the docking run"
                            : d.status === "STRUCTURE_UNAVAILABLE"
                              ? "Not docked: no structure is available"
                              : d.status === "LIGAND_PREPARATION_FAILED"
                                ? "Not docked: the structure could not be prepared"
                                : "Docking did not produce a score"}
                        </span>
                        <DockingProvenance
                          proteinName={d.proteinName}
                          pdbId={d.pdbId}
                          provenance={d.provenance}
                        />
                      </span>
                    </div>
                  ),
                )}
              </div>
            ) : dockingFailed ? (
              <QueryUnavailable>Could not load docking results right now.</QueryUnavailable>
            ) : !docking || docking.length === 0 ? (
              <p className="m-0 text-[13px] text-ink-2">Not yet docked. Docking has been run for a subset of medicines only.</p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {docking.map((d) => (
                  <div key={d.pathogenKey} className="amr-card rounded-card border border-rule bg-raised p-5">
                    <DockingRuler
                      score={d.scoreKcalMol}
                      target={DOCKING_SCREENING_TARGET_KCAL_MOL}
                      pathogen={d.pathogenKey}
                      pathogenLabel={label(d.pathogenKey)}
                      targetName={d.targetName}
                      href={d.pdbId ? pdbStructure(d.pdbId) : null}
                      pdbId={d.pdbId}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </DossierSection>

        <DossierSection id="understanding" letter="D" title="What these results mean" kind="prediction">
          <PredictionInterpretation
            entries={cards.filter((c) => c.interpretation).map((c) => ({ pathogenKey: c.pathogenKey, label: c.label, interpretation: c.interpretation! }))}
            openKey={highest}
          />
        </DossierSection>

        {/* --- Other medicines: read once the computational results are understood. */}
        <div>
        <ComputationalBlock id="candidates" title="Related medicines to investigate">
          <p className="m-0 max-w-[76ch] text-[13px] leading-relaxed text-ink-2">
            {showingRelated
              ? `Approved medicines that share a recorded WHO ATC therapeutic subgroup with ${name} and have
                 AI-predicted activity ${DISCOVERY_THRESHOLD_TEXT} against the chosen pathogen, leaving out existing
                 antimicrobials.`
              : `Approved medicines besides ${name} with AI-predicted activity ${DISCOVERY_THRESHOLD_TEXT} against the
                 chosen pathogen, leaving out existing antimicrobials.`}{" "}
            The shared subgroup is a recorded classification, not a computed similarity, and it does not mean the two
            medicines act alike. They are computational candidates for further investigation, not alternatives to{" "}
            {name} and not recommendations.
          </p>
          {relatedEmpty ? (
            <p className="m-0 mt-2 max-w-[76ch] text-[12.5px] leading-relaxed text-muted">
              No candidate shares a recorded therapeutic subgroup with {name}, so every candidate for the chosen
              pathogen is listed instead.
            </p>
          ) : null}

          {/* Which population is listed, stated as a choice rather than a filter chip. */}
          <nav aria-label="Which medicines to list" className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
            {([
              { key: "related", label: `Related to ${name}` },
              { key: "all", label: "Every candidate" },
            ] as const).map((o) => {
              const on = o.key === "related" ? showingRelated : !showingRelated;
              return (
                <Link
                  key={o.key}
                  href={`${withParams(path, params, { cs: o.key === "all" ? "all" : null, cp: null })}#candidates`}
                  aria-current={on ? "true" : undefined}
                  scroll={false}
                  className="amr-scope-link"
                >
                  {o.label}
                </Link>
              );
            })}
          </nav>

          <nav aria-label="Pathogen" className="amr-species mt-4 inline-flex flex-wrap gap-1 rounded-[26px] bg-sunken p-1">
            {PATHOGEN_KEYS.map((k) => {
              const on = k === focus;
              return (
                <Link
                  key={k}
                  href={`${withParams(path, params, { p: k, cp: null })}#candidates`}
                  aria-current={on ? "true" : undefined}
                  scroll={false}
                  className={`amr-species-link inline-flex min-h-10 items-center gap-2 rounded-full py-1 pl-1.5 pr-3.5 font-display text-[13px] font-semibold no-underline ${
                    k === "mrsa" ? "" : "italic"
                  }`}
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-raised">
                    <OrganismCell pathogen={k} size={22} />
                  </span>
                  {label(k)}
                </Link>
              );
            })}
          </nav>

          <div className="mt-5">
            {focus && shownCandidates ? (
              <CandidateList
                data={shownCandidates}
                pathogenLabel={label(focus)}
                path={path}
                params={params}
                anchor="candidates"
                pageParam="cp"
              />
            ) : (
              <p className="m-0 text-[13px] leading-relaxed text-ink-2">
                {name} has no AI prediction. Choose a pathogen above to see the medicines that do.
              </p>
            )}
          </div>
        </ComputationalBlock>
        </div>

        <DossierSection id="experimental" letter="F" title="Laboratory measurements" kind="experimental" folded>
          <ExperimentalEvidence
            moleculeId={moleculeId}
            measured={measuredFailed ? undefined : measured}
            pathogenLabels={Object.fromEntries(pathogens.map((p) => [p.key, p.label]))}
            failed={measuredFailed}
            chemblHref={medicine.chemblId ? chemblCompound(medicine.chemblId) : null}
            name={name}
          />
        </DossierSection>

        <DossierSection id="clinical" letter="G" title="Registered studies" kind="registered" lead="A registry record shows a study was registered. It does not show what the study found.">
          <ClinicalEvidence
            path={path}
            params={params}
            name={name}
            conditions={conditions}
            filters={{ condition: studyCondition, text: studyText, status: studyStatus ?? "" }}
            studies={studies}
            checked={clinicalFailed ? null : (clinical?.checked ?? false)}
            failed={studiesFailed || studyTotalFailed}
            keep={firstValue(params, "p") && focus ? { p: focus } : {}}
          />
        </DossierSection>

        <DossierSection id="limitations" letter="H" title="What this cannot show" kind="unavailable" kindLabel="What is unavailable" folded>
          <ResearchLimitations />
        </DossierSection>

        {/* Section I last: the ledger reads as a conclusion once every kind of
            evidence above it has been seen. */}
        <DossierSection id="summary" letter="I" title="Evidence summary" lead="Separate kinds of evidence, never added into one score." folded>
          <EvidenceSummary rows={summary} />
        </DossierSection>
      </div>

    </Page>
  );
}

/**
 * What the reader sees when a supporting query could not reach the database.
 *
 * This is not "no evidence" — it is "we could not check". The wording must
 * never be mistaken for a scientific conclusion. A reader who sees this knows
 * to reload, not to conclude that evidence is absent.
 */
function QueryUnavailable({ children }: { children: React.ReactNode }) {
  return (
    <p className="m-0 rounded-control border border-rule bg-sunken px-4 py-3 text-[13px] leading-relaxed text-muted">
      {children}
    </p>
  );
}
