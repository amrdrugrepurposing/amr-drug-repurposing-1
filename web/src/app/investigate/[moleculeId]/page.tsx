import Link from "next/link";
import { notFound } from "next/navigation";

import { CandidateList, ComputationalBlock } from "@/components/investigate";
import { ClinicalEvidence } from "@/components/evidence/ClinicalEvidence";
import { DossierNav, DossierSection } from "@/components/evidence/DossierSection";
import { EvidenceSummary } from "@/components/evidence/EvidenceSummary";
import { ExperimentalEvidence } from "@/components/evidence/ExperimentalEvidence";
import { MedicalBackground } from "@/components/evidence/MedicalBackground";
import { MedicineIntelligenceHeader } from "@/components/evidence/MedicineIntelligenceHeader";
import { MethodologyDisclosure } from "@/components/evidence/MethodologyDisclosure";
import { PredictionInterpretation } from "@/components/evidence/PredictionInterpretation";
import { PredictionSummary } from "@/components/evidence/PredictionSummary";
import { ResearchLimitations } from "@/components/evidence/ResearchLimitations";
import { DockingExplainer, DockingProvenance, DockingRuler } from "@/components/evidence/StructuralEvidence";
import { Page } from "@/components/primitives";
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
  const early = isPathogenKey(chosen)
    ? getRepurposingCandidates({ pathogenKey: chosen, exclude: moleculeId, page: candidatePage })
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
      ? await getRepurposingCandidates({ pathogenKey: focus, exclude: moleculeId, page: candidatePage })
      : null;

  const path = `/investigate/${encodeURIComponent(moleculeId)}`;
  const n = (v: number) => v.toLocaleString("en-GB");
  const name = medicineName(medicine.genericName);
  const brandNames = [...new Set(brands.map((b) => b.brandName).filter((b): b is string => !!b).map(medicineName))];
  const use = usesMap?.get(moleculeId);
  const reading = readMedicalBackground(use ?? null);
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

  const nav = [
    { id: "summary", letter: "B", label: "Summary" },
    { id: "predictions", letter: "C", label: "Predictions" },
    { id: "understanding", letter: "D", label: "Understanding" },
    { id: "background", letter: "E", label: "Medical" },
    { id: "experimental", letter: "F", label: "Laboratory" },
    { id: "structural", letter: "G", label: "Docking" },
    { id: "clinical", letter: "H", label: "Studies" },
    { id: "limitations", letter: "I", label: "Limits" },
  ];

  return (
    <Page>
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
      />

      <div className="mt-8">
        <DossierNav items={nav} />
      </div>

      <div className="mt-10 grid gap-12">
        <DossierSection id="summary" letter="B" title="What is known and unknown" lead="Separate kinds of evidence, never added into one score.">
          <EvidenceSummary rows={summary} />
        </DossierSection>

        <DossierSection
          id="predictions"
          letter="C"
          title="AI prediction overview"
          kind="prediction"
          lead={`A model score at or above ${DISCOVERY_THRESHOLD_TEXT} lists a medicine for investigation. It is a screening mark, not a clinical cut-off.`}
        >
          <PredictionSummary cards={cards} />
          <p className="m-0 mt-3 max-w-[68ch] text-[12.5px] leading-relaxed text-muted">
            The four random-forest models are not probability-calibrated, so a score is not the chance that the medicine
            is active, and it is never the chance that a patient responds.
          </p>
        </DossierSection>

        <DossierSection id="understanding" letter="D" title="Understanding the AI result" kind="prediction">
          <PredictionInterpretation
            entries={cards.filter((c) => c.interpretation).map((c) => ({ pathogenKey: c.pathogenKey, label: c.label, interpretation: c.interpretation! }))}
            openKey={focus}
          />
        </DossierSection>

        <DossierSection id="background" letter="E" title="Medical background" kind="documented">
          {usesFailed ? (
            <QueryUnavailable>Could not load the classification records right now.</QueryUnavailable>
          ) : (
            <MedicalBackground use={use} name={name} />
          )}
        </DossierSection>

        <DossierSection id="experimental" letter="F" title="Experimental evidence" kind="experimental">
          <ExperimentalEvidence
            moleculeId={moleculeId}
            measured={measuredFailed ? undefined : measured}
            pathogenLabels={Object.fromEntries(pathogens.map((p) => [p.key, p.label]))}
            failed={measuredFailed}
            chemblHref={medicine.chemblId ? chemblCompound(medicine.chemblId) : null}
            name={name}
          />
        </DossierSection>

        <DossierSection id="structural" letter="G" title="Computational structural evidence" kind="structural" kindLabel="Computational structural evidence, nothing measured">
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
                    <p key={d.targetId} className="m-0 flex items-start gap-2 text-[13px] leading-snug text-ink-2">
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
                    </p>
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
            <MethodologyDisclosure summary="How docking was run" anchor="docking">
              AutoDock Vina 1.2.5 on CPU, one experimentally solved protein per organism, with its cofactor retained.
              Earlier stored results used an apo pocket and are kept separate. Other docking engines are being
              assessed for the future; results from different engines will not be treated as interchangeable.
            </MethodologyDisclosure>
          </div>
        </DossierSection>

        <DossierSection id="clinical" letter="H" title="Clinical evidence" kind="registered" lead="A registry record shows a study was registered. It does not show what the study found.">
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

        <DossierSection id="limitations" letter="I" title="Evidence limitations" kind="unavailable" kindLabel="What is unavailable">
          <ResearchLimitations />
        </DossierSection>
      </div>

      {/* --- Other medicines ------------------------------------------- */}
      <div className="mt-14">
        <ComputationalBlock id="candidates" title="Other medicines to investigate">
          <p className="m-0 max-w-[76ch] text-[13px] leading-relaxed text-ink-2">
            Other repurposing candidates: approved medicines besides {name} with AI-predicted
            activity {DISCOVERY_THRESHOLD_TEXT} against the chosen pathogen, leaving out existing
            antimicrobials. They are computational candidates for further investigation, not
            alternatives and not recommendations.
          </p>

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
            {focus && candidates ? (
              <CandidateList
                data={candidates}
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
    <p className="m-0 rounded-card border border-rule bg-sunken px-4 py-3 text-[13px] leading-relaxed text-muted">
      {children}
    </p>
  );
}
