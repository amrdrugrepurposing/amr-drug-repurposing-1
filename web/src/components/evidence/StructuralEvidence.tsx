import { OrganismCell } from "@/components/story/diagrams";
import type { PathogenKey } from "@/lib/types";

/**
 * A docking score placed on a short kcal/mol scale (0 to -12, more negative is
 * a better fit), with this project's screening target marked. A picture of a
 * computer estimate: nothing here was measured.
 */
export function DockingRuler({
  score,
  target,
  pathogen,
  pathogenLabel,
  targetName,
  href,
  pdbId = null,
}: {
  score: number;
  target: number;
  pathogen: PathogenKey;
  pathogenLabel: string;
  targetName: string;
  href: string | null;
  /** Shown beside the protein so the structure docked is never implicit. */
  pdbId?: string | null;
}) {
  const MIN = -12;
  const pos = (v: number) => `${Math.max(0, Math.min(1, v / MIN)) * 100}%`;
  const meets = score <= target;
  return (
    <div role="group" aria-label={`${targetName}, ${pathogenLabel}: docking score ${score.toFixed(1)} kilocalories per mole`}>
      <div className="flex items-start justify-between gap-3">
        <p className="m-0 flex min-w-0 items-start gap-2.5 text-[13.5px] leading-snug text-ink-2">
          <span className="mt-[1px] shrink-0">
            <OrganismCell pathogen={pathogen} size={22} />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-[15px] font-semibold leading-tight text-ink">
              {href ? (
                <a href={href} target="_blank" rel="noreferrer">
                  {targetName} ↗
                </a>
              ) : (
                targetName
              )}
            </span>
            <span className="text-muted">{pathogenLabel}</span>
          </span>
        </p>
        {pdbId ? (
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">PDB {pdbId}</span>
        ) : null}
      </div>

      <p
        className="m-0 mt-6 font-display text-[36px] font-semibold leading-none tracking-[-0.035em] tabular-nums"
        style={{ color: meets ? "var(--color-computational)" : "var(--color-ink)" }}
      >
        {score.toFixed(1)}
        <span className="ml-2 font-mono text-[11px] font-normal tracking-normal text-muted">kcal/mol</span>
      </p>
      {/* The verdict is about this project's own mark, never about binding. */}
      <p className="m-0 mt-2 text-[12px] leading-snug text-muted">
        {meets ? "At or past" : "Short of"} this project&rsquo;s {target.toFixed(1)} kcal/mol screening mark
      </p>

      <div aria-hidden="true" className="relative mt-6 h-[10px]">
        <span className="absolute inset-x-0 top-1/2 block h-px bg-rule-strong" />
        <span className="absolute -top-[5px] block h-5 w-px bg-accent" style={{ left: pos(target) }} />
        <span className="absolute -top-[18px] -translate-x-1/2 font-mono text-[9.5px] text-accent" style={{ left: pos(target) }}>
          {target.toFixed(1)}
        </span>
        <span
          className="amr-dock-marker absolute top-1/2 block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2"
          style={{
            left: pos(score),
            borderColor: "var(--color-computational)",
            background: meets ? "var(--color-computational)" : "var(--color-raised)",
          }}
        />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[9.5px] text-muted">
        <span>0</span>
        <span>better fit &rarr;</span>
        <span>{MIN}</span>
      </div>
    </div>
  );
}

/** What a docking score is, stated once above the scores. */
export function DockingExplainer({ target }: { target: number }) {
  return (
    <p className="m-0 max-w-[68ch] text-[13px] leading-relaxed text-ink-2">
      Docking asks software to fit the medicine into the pocket of one solved protein and estimates the energy of the
      best fit, in kcal/mol. The method is AutoDock Vina 1.2.5, one protein per organism. This project&rsquo;s screening
      target is {target.toFixed(1)} kcal/mol, its own mark and not a universal cutoff. A docking score is a structural
      hypothesis. It does not show that the medicine binds, that it acts on this protein, or that it works in a patient.
    </p>
  );
}

/**
 * How one particular docking was carried out for this medicine, against this
 * target: the structure it used, how the pocket was defined, the search box and
 * the engine. Every value is read from the docking record; a field the record
 * does not hold reads "not recorded" rather than being filled in from the
 * target's usual configuration.
 */
export function DockingProvenance({
  proteinName,
  pdbId,
  provenance,
  jobId,
  jobHref,
}: {
  proteinName: string;
  pdbId: string | null;
  provenance: {
    gene: string | null;
    uniprotId: string | null;
    chain: string | null;
    structureSource: string | null;
    siteMode: string | null;
    siteReference: string | null;
    bindingSiteDefinition: string | null;
    boxSize: [number, number, number] | null;
    boxCenter: [number, number, number] | null;
    proteinAtoms: number | null;
    preparationMethod: string | null;
    ligandMethod: string | null;
    engine: string | null;
    engineVersion: string | null;
    exhaustiveness: number | null;
    numModes: number | null;
    seed: number | null;
  };
  jobId?: number | null;
  jobHref?: string | null;
}) {
  const p = provenance;
  const none = "not recorded";
  const triple = (v: [number, number, number] | null, unit: string) =>
    v ? `${v.map((x) => x.toFixed(1)).join(" × ")} ${unit}` : none;

  const site =
    p.siteMode === "ligand"
      ? `From the co-crystallised ligand${p.siteReference ? ` ${p.siteReference}` : ""} in the deposited structure`
      : p.siteMode === "residues"
        ? `From the catalytic residues${p.siteReference ? ` ${p.siteReference}` : ""}`
        : p.siteMode
          ? p.siteMode
          : none;

  const rows: [string, string][] = [
    ["Protein", [proteinName, p.gene ? `gene ${p.gene}` : null].filter(Boolean).join(", ")],
    [
      "Structure",
      [pdbId ? `PDB ${pdbId}` : none, p.chain ? `chain ${p.chain}` : null, p.uniprotId ? `UniProt ${p.uniprotId}` : null]
        .filter(Boolean)
        .join(" · "),
    ],
    ["Where the pocket came from", site],
    ["Search box", triple(p.boxSize, "Å")],
    ["Box centre", triple(p.boxCenter, "Å")],
    ["Receptor atoms", p.proteinAtoms === null ? none : p.proteinAtoms.toLocaleString("en-GB")],
    [
      "Engine",
      p.engine ? `${p.engine}${p.engineVersion ? ` ${p.engineVersion}` : ""}` : none,
    ],
    [
      "Search settings",
      [
        p.exhaustiveness === null ? null : `exhaustiveness ${p.exhaustiveness}`,
        p.numModes === null ? null : `${p.numModes} modes`,
        p.seed === null ? null : `seed ${p.seed}`,
      ]
        .filter(Boolean)
        .join(" · ") || none,
    ],
    ["Preparation", [p.preparationMethod, p.ligandMethod].filter(Boolean).join(" · ") || none],
  ];

  return (
    <details className="amr-record mt-2 border border-rule-soft bg-paper">
      <summary className="cursor-pointer px-3 py-2 font-display text-[12.5px] font-semibold text-ink">
        How this docking was done
      </summary>
      <div className="border-t border-rule-soft px-3 py-3">
        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[12px] leading-snug">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="m-0 break-words text-ink">{v || none}</dd>
            </div>
          ))}
        </dl>
        {p.bindingSiteDefinition ? (
          <p className="m-0 mt-3 border-t border-rule-soft pt-2.5 text-[12px] leading-relaxed text-ink-2">
            {p.bindingSiteDefinition}
          </p>
        ) : null}
        <p className="m-0 mt-3 text-[11.5px] leading-relaxed text-muted">
          The receptor is held rigid and only the medicine is flexible, so the score is an estimate
          for this pocket as solved in this structure. It is not a measurement, and it does not show
          the medicine binds this protein.
        </p>
        {jobHref && jobId ? (
          <p className="m-0 mt-2 text-[12px]">
            <a href={jobHref}>Poses, configuration and files for job {jobId}</a>
          </p>
        ) : null}
      </div>
    </details>
  );
}
