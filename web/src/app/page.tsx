import Link from "next/link";

import { EvidenceIcon } from "@/components/investigate";
import { ChapterMarker } from "@/components/evidence/PageSection";
import { Page } from "@/components/primitives";
import { SearchTrigger } from "@/components/search/CommandSearch";
import { MicrobeBench } from "@/components/story/MicrobeBench";
import { Pipeline } from "@/components/story/Pipeline";
import { LibraryField } from "@/components/story/LibraryField";
import { MethodLink } from "@/components/story/MethodLink";
import { OrganismCell } from "@/components/story/diagrams";
import { Reveal } from "@/components/story/Reveal";
import { REPURPOSING_EXAMPLES } from "@/lib/content";
import { getRepurposingSummary } from "@/lib/queries/repurposing";
import { getStoryFigures, type StoryFigures } from "@/lib/queries/story";
import { DISCOVERY_THRESHOLD_TEXT } from "@/lib/science";

export const dynamic = "force-dynamic";

/**
 * The overview: what this project is, in the words a pharmacy student uses,
 * and how to read what the dashboard shows. Every count is read live.
 */
export default async function Overview() {
  const [summary, figures] = await Promise.all([getRepurposingSummary(), getStoryFigures()]);

  return (
    <Page>
      {/* --- Opening: the library itself, set around the question --------- */}
      <section className="-mx-4 -mt-8 md:-mx-8 md:-mt-12 lg:-mx-12">
        <LibraryField
          total={summary.medicines}
          threshold={DISCOVERY_THRESHOLD_TEXT}
          counts={{
            candidate: summary.candidates,
            antimicrobial: summary.existingAntibacterials,
            review: summary.needsReview,
            below: summary.medicines - summary.withActivity,
          }}
        >
          <div className="amr-field-words">
            <h1 className="amr-display-1 m-0 text-ink">
              <span data-clear className="block">Old medicines,</span>
              <span data-clear className="block">new questions.</span>
            </h1>
            <p data-clear="box" className="m-0 mt-6 max-w-[56ch] text-pretty text-[16px] leading-relaxed text-ink-2 md:text-[17px]">
              Multi-drug resistant superbugs are evolving faster than our ability to create treatments,
              causing 1.27&nbsp;million deaths globally every year.
              <a
                href="https://doi.org/10.1016/S0140-6736(21)02724-0"
                target="_blank"
                rel="noreferrer"
                className="amr-cite"
                title="Antimicrobial Resistance Collaborators, The Lancet, 2022: deaths directly attributable to resistant infections, estimated for 2019"
              >
                <sup>1</sup>
                <span className="sr-only">Source: The Lancet, 2022</span>
              </a>{" "}
              This model asks a faster question: could a medicine that is{" "}
              <strong className="font-semibold text-ink">already approved</strong> for something else
              also act against a drug-resistant superbug?
            </p>
            <div data-clear="box" className="mt-7 flex w-fit flex-wrap gap-3">
              <Link href="/dashboard" className="amr-btn">
                Open the dashboard <span data-arrow aria-hidden="true">→</span>
              </Link>
              <Link href="/investigate?condition=Tuberculosis" className="amr-btn-quiet">
                <OrganismCell pathogen="mtb" size={20} />
                Try an example: tuberculosis
              </Link>
            </div>
          </div>
        </LibraryField>
      </section>

      <MolecularSources
        total={figures.validMolecules}
        sources={figures.molecularSources}
        studies={summary.registeredStudies}
      />

      {/* --- Repurposing -------------------------------------------------- */}
      <Chapter
        n={1}
        label="The idea"
        title="What is drug repurposing?"
        lede="Finding a new use for a medicine that is already approved. Its safety in people is already known, so testing a new use can be faster and cheaper than starting from nothing."
      >
        <Reveal as="ul" className="m-0 list-none border-t border-ink p-0">
          {REPURPOSING_EXAMPLES.map((e, i) => (
            <li
              key={e.name}
              className="amr-again grid gap-x-10 gap-y-5 border-b border-rule py-8 md:py-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)] lg:items-center"
              style={{ ["--i" as string]: i }}
            >
              <h3 className="m-0 flex items-center amr-display-2 gap-4 text-ink md:gap-6">
                <svg viewBox="0 0 60 60" aria-hidden="true" className="amr-again-cap h-auto w-[0.95em] shrink-0">
                  <g strokeWidth="2.4" fill="none">
                    <path d="M30 18h14a12 12 0 0 1 0 24H30Z" />
                    <rect x="4" y="18" width="52" height="24" rx="12" />
                    <path d="M30 18v24" />
                  </g>
                </svg>
                {e.name}
              </h3>
              <div className="grid gap-x-6 gap-y-4 sm:grid-cols-[minmax(0,1fr)_72px_minmax(0,1.15fr)] sm:items-start">
                <p className="m-0">
                  <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{e.fromLabel ?? "First used for"}</span>
                  <span className="mt-1.5 block text-[17px] leading-snug text-ink-2">{e.from}</span>
                </p>
                <span aria-hidden="true" className="amr-again-line hidden sm:block" />
                <p className="m-0">
                  <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-accent">{e.toLabel ?? "Later also used for"}</span>
                  <span className="mt-1.5 block text-[19px] leading-snug text-ink">{e.to}</span>
                  {e.note ? <span className="mt-2 block text-[13px] leading-snug text-muted">{e.note}</span> : null}
                </p>
              </div>
            </li>
          ))}
        </Reveal>
      </Chapter>

      {/* --- How it works ------------------------------------------------ */}
      <Chapter
        n={2}
        label="The method"
        id="how-it-works"
        title="How this site works"
        lede="From molecule to evidence: five steps the project ran, and the one it did not."
        ink
      >
        <Pipeline
          figures={{
            medicines: summary.medicines,
            validMolecules: figures.validMolecules,
            labelledLabRecords: figures.labelledLabRecords,
            libraryPredictions: figures.libraryPredictions,
            withActivity: summary.withActivity,
            threshold: DISCOVERY_THRESHOLD_TEXT,
            dockedMedicines: figures.dockedMedicines,
            docking: figures.docking,
            registryChecked: figures.registryChecked,
          }}
        />
        <div id="how-the-models-learned" className="amr-on-ink mt-4">
          <MethodLink />
        </div>
      </Chapter>

      {/* --- Pathogens ------------------------------------------------------ */}
      <Chapter
        n={3}
        label="The pathogens"
        id="microbes"
        title="Four pathogens. Four different resistance problems."
        lede="Only these four can show a percentage. Any other condition shows documented evidence only."
      >
        <MicrobeBench
          threshold={DISCOVERY_THRESHOLD_TEXT}
          items={summary.pathogens.map((p) => ({
            key: p.key,
            label: p.label,
            candidates: p.candidates,
            withActivity: p.withActivity,
            target: figures.targets.find((t) => t.pathogenKey === p.key) ?? null,
          }))}
        />
        <p className="m-0 mt-4 flex max-w-[80ch] items-start gap-2.5 text-[14px] leading-relaxed text-ink-2">
          <span className="mt-1">
            <EvidenceIcon kind="computational" size={12} />
          </span>
          <span>
            The models in this project provide AI-predicted activity only for these four species. They
            are not predictions for every pathogen species or every resistant strain: the models learn
            patterns from previous laboratory measurements, and they do not directly simulate a
            patient&rsquo;s response. Diagrams are schematic, not to scale.
          </span>
        </p>
      </Chapter>

      {/* --- Start ---------------------------------------------------------- */}
      <section className="amr-gap border-t border-ink pt-16 text-center md:pt-24">
        <p className="m-0 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Start investigating</p>
        <h2 className="amr-display-1 mx-auto mb-0 mt-6 max-w-[14ch] text-balance text-ink">
          Which medicine will you ask about?
        </h2>
        <p className="amr-lede mx-auto mb-0 mt-6 text-pretty text-ink-2">
          Search a condition to see the medicines already documented for it and the other medicines
          the model surfaces, or search a medicine to see all four of its predictions.
        </p>
        <div className="mx-auto mt-8 max-w-[640px] text-left">
          <SearchTrigger size="hero" />
        </div>
      </section>
    </Page>
  );
}

/**
 * Where the broader molecular dataset comes from. Every structure carries a
 * ChEMBL identifier and was standardised before use; the bar splits the total
 * into three parts that sum to it, so the reader can see how few of the
 * structures are approved medicines. Unreadable structures are counted, not
 * drawn: they were dropped, not repaired.
 */
function MolecularSources({
  total,
  sources,
  studies,
}: {
  total: number;
  sources: StoryFigures["molecularSources"];
  studies: number;
}) {
  const n = (v: number) => v.toLocaleString("en-GB");
  const parts = [
    { key: "lab", value: sources.labTested, label: "other compounds with laboratory records against the four pathogens", tone: "bg-experimental" },
    { key: "library", value: sources.library, label: "approved medicines in the FDA screening library", tone: "bg-ink" },
    { key: "other", value: sources.other, label: "other ChEMBL drug entries outside that library", tone: "bg-rule-strong" },
  ].filter((p) => p.value > 0);
  return (
    <section
      aria-labelledby="dataset-h"
      className="amr-prov amr-gap grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]"
    >
      <div>
        <p className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Broader molecular dataset</p>
        <div className="mt-4 flex items-end gap-6">
          <p className="m-0 font-display text-[clamp(96px,13vw,196px)] font-semibold leading-[0.78] tracking-[-0.065em] text-ink">
            {`${Math.floor(total / 1000)}K`}
          </p>
          <MoleculeMotif />
        </div>
        <h2 id="dataset-h" className="m-0 mt-7 max-w-[22ch] font-display text-[22px] font-semibold leading-snug tracking-[-0.02em] text-ink">
          molecular structures behind the models
        </h2>
        <p className="m-0 mt-2 max-w-[44ch] text-[15px] leading-relaxed text-ink-2">
          Extracted from ChEMBL, an open database of bioactive molecules. A different population from
          the library above, and never added to it.
        </p>
      </div>

      <div className="self-end">
        {/* The split, drawn to scale, above the ledger that names its parts. */}
        <div className="amr-prov-bar flex h-7 gap-1" aria-hidden="true">
          {parts.map((p, i) => (
            <span
              key={p.key}
              data-part={p.key}
              className={`amr-prov-seg block h-full rounded-full ${p.tone}`}
              style={{ flexGrow: p.value, flexBasis: 0, minWidth: 14, ["--i" as string]: i }}
            />
          ))}
        </div>
        <dl className="m-0 mt-4 grid">
          {parts.map((p, i) => (
            <div
              key={p.key}
              data-part={p.key}
              className="amr-prov-row grid grid-cols-[10px_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-rule py-3"
              style={{ ["--i" as string]: i }}
            >
              <span aria-hidden="true" className={`h-2.5 w-2.5 translate-y-[1px] rounded-[3px] ${p.tone}`} />
              <dt className="text-[15px] leading-snug text-ink-2">{p.label}</dt>
              <dd className="m-0 font-display text-[22px] font-semibold tabular-nums tracking-[-0.025em] text-ink">{n(p.value)}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-4 max-w-[70ch] text-[13px] leading-relaxed text-muted">
          {n(total)} valid structures, each counted once.{" "}
          {sources.libraryWithLab > 0
            ? `The ${n(sources.library)} library medicines include ${n(sources.libraryWithLab)} that also have laboratory records, so ${n(sources.labTested + sources.libraryWithLab)} structures have records in all.`
            : ""}
          {sources.dropped > 0 ? ` ${n(sources.dropped)} that could not be read were dropped, not repaired.` : ""}{" "}
          {n(studies)} registered clinical studies are linked to the library medicines.
        </p>
      </div>
    </section>
  );
}

/**
 * A ball-and-stick sketch beside the structure count. Schematic and generic:
 * it stands for "molecular structures", not for any molecule in the dataset.
 */
function MoleculeMotif() {
  const atoms: [number, number, number][] = [
    [14, 52, 6],
    [38, 40, 9],
    [64, 50, 10],
    [84, 24, 8],
    [74, 72, 7],
    [104, 16, 5],
  ];
  const bonds: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [2, 4],
    [3, 5],
  ];
  return (
    <svg aria-hidden="true" viewBox="0 0 116 86" className="amr-molecule mb-1 hidden w-[120px] shrink-0 sm:block">
      {bonds.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={atoms[a][0]}
          y1={atoms[a][1]}
          x2={atoms[b][0]}
          y2={atoms[b][1]}
          stroke="var(--color-rule-strong)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
      {atoms.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill="var(--color-sunken)" stroke="var(--color-rule-strong)" strokeWidth="1" />
          <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.32} fill="var(--color-raised)" />
        </g>
      ))}
    </svg>
  );
}

/** The overview's three chapters; the closing "start" panel is not numbered. */
const CHAPTERS = 3;

function Chapter({
  id,
  n,
  label,
  title,
  lede,
  ink = false,
  children,
}: {
  id?: string;
  n: number;
  label: string;
  title: string;
  lede?: string;
  /** Set the chapter on ink: the page's one dark room, for the method. */
  ink?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-[calc(var(--header-h)+16px)] ${
        ink
          ? "amr-ink-card relative amr-gap -mx-4 overflow-hidden bg-ink px-4 py-16 md:mx-0 md:rounded-feature md:px-8 md:py-20 lg:px-12"
          : "amr-gap"
      }`}
    >
      <div className={ink ? "amr-on-ink" : ""}>
        <ChapterMarker n={n} of={CHAPTERS} label={label} />
        <div className="amr-head">
          <h2 className="amr-display-2 m-0 max-w-[18ch] text-balance text-ink">
            {title}
          </h2>
          {lede ? <p className="amr-lede m-0 text-ink-2">{lede}</p> : null}
        </div>
      </div>
      <div className="amr-head-gap">{children}</div>
    </section>
  );
}
