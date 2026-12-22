import Link from "next/link";

import { EvidenceIcon } from "@/components/investigate";
import { ChapterMarker } from "@/components/evidence/PageSection";
import { Page } from "@/components/primitives";
import { AskCapsule } from "@/components/search/AskCapsule";
import { HexNumeral, PER_HEX } from "@/components/story/HexNumeral";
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
import { jsonLd, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/**
 * The overview: what this project is, in the words a pharmacy student uses,
 * and how to read what the dashboard shows. Every count is read live.
 */
const WEBSITE_LD = jsonLd({
  "@type": "WebSite",
  name: "AMR Drug Repurposing",
  alternateName: "Smart Screening",
  url: `${SITE_URL}/`,
  inLanguage: "en",
  creator: { "@type": "Person", name: "Ved Chauhan", url: "https://ved.snowbros.me", sameAs: ["https://github.com/VED2107"] },
  contributor: { "@type": "Person", name: "Yash Prajapati", sameAs: ["https://www.linkedin.com/in/yash-prajapati-a39544324/"] },
});

export default async function Overview() {
  const [summary, figures] = await Promise.all([getRepurposingSummary(), getStoryFigures()]);

  return (
    <Page>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: WEBSITE_LD }} />
      <div className="amr-frames">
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
              className="amr-example grid gap-x-10 gap-y-6 border-b border-rule py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-center"
              style={{ ["--i" as string]: i }}
            >
              <h3 className="amr-display-2 m-0 text-ink">{e.name}</h3>
              <div>
                {/* One medicine, two halves: what it was for, and what came after. */}
                <div className="amr-halves">
                  <p className="amr-half amr-half-old">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.1em] text-muted">{e.fromLabel ?? "First used for"}</span>
                    <span className="mt-1.5 block font-display text-[clamp(16px,1.7vw,23px)] font-semibold leading-tight tracking-[-0.015em]">{e.from}</span>
                  </p>
                  <p className="amr-half amr-half-new">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.1em]">{e.toLabel ?? "Later also used for"}</span>
                    <span className="mt-1.5 block font-display text-[clamp(16px,1.7vw,23px)] font-semibold leading-tight tracking-[-0.015em]">{e.to}</span>
                  </p>
                </div>
                {e.note ? <p className="m-0 mt-3 text-[14px] leading-snug text-muted">{e.note}</p> : null}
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
        <div id="how-the-models-learned" className="amr-on-ink mt-3">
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
        <p className="m-0 mt-[clamp(12px,2.4svh,28px)] flex items-start gap-2.5 text-[14px] leading-snug text-ink-2">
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
      <section className="amr-gap" aria-labelledby="ask-h">
        <h2 id="ask-h" className="amr-display-1 m-0 max-w-[16ch] text-ink">
          Which medicine will you ask about?
        </h2>
        <div className="mt-[clamp(28px,5.4svh,64px)]">
          <AskCapsule />
        </div>
        <div className="mt-[clamp(24px,4.4svh,48px)] grid gap-x-16 gap-y-6 lg:grid-cols-2 lg:items-start">
          <p className="amr-lede m-0 text-ink-2">
            Search a condition to see the medicines already documented for it and the other medicines
            the model surfaces, or search a medicine to see all four of its predictions.
          </p>
          <ul aria-label="Examples to open" className="m-0 flex list-none flex-wrap gap-2.5 p-0 lg:justify-end">
            {EXAMPLES.map((e) => (
              <li key={e.href}>
                <Link href={e.href} className="amr-btn-quiet">
                  {e.label} <span data-arrow aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      </div>
    </Page>
  );
}

const EXAMPLES = [
  { label: "Posaconazole", href: "/investigate?medicine=Posaconazole" },
  { label: "Tuberculosis", href: "/investigate?condition=Tuberculosis" },
  { label: "K. pneumoniae", href: "/investigate?pathogen=kpneumoniae" },
  { label: "Diabetes", href: "/investigate?condition=Diabetes" },
];

/**
 * Where the broader molecular dataset comes from. Every structure carries a
 * ChEMBL identifier and was standardised before use; the figure is built from
 * the three parts that sum to it, so the reader can see how few of the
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
    { key: "lab", value: sources.labTested, label: "other compounds with laboratory records against the four pathogens", color: "ink" },
    { key: "library", value: sources.library, label: "approved medicines in the FDA screening library", color: "accent" },
    { key: "other", value: sources.other, label: "other ChEMBL drug entries outside that library", color: "rule-strong" },
  ].filter((p) => p.value > 0);
  return (
    <section aria-labelledby="dataset-h" className="amr-prov amr-gap">
      <p className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Broader molecular dataset</p>
      <div className="mt-6 grid gap-x-[clamp(40px,5vw,88px)] gap-y-10 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:items-center">
        <h2 id="dataset-h" className="amr-hexnum-col m-0 text-ink">
          <HexNumeral
            text={`${Math.floor(total / 1000)}K`}
            parts={parts.map((p) => ({ key: p.key, value: p.value, color: p.color }))}
          />
          <span className="amr-display-3 mt-[clamp(12px,2.6svh,32px)] block">molecular structures behind the models</span>
        </h2>
        <div>
          <p className="amr-lede m-0 text-ink-2">
            Extracted from ChEMBL, an open database of bioactive molecules. A different population from
            the library above, and never added to it.
          </p>
          <dl className="m-0 mt-[clamp(16px,3svh,36px)]">
            {parts.map((p, i) => (
              <div key={p.key} data-part={p.key} className="amr-prov-row flex flex-col border-t border-rule py-[clamp(10px,1.9svh,20px)]" style={{ ["--i" as string]: i }}>
                <dt className="order-2 mt-1 text-[15px] leading-snug text-ink-2">{p.label}</dt>
                <dd className="amr-display-3 m-0 flex items-center gap-3 tabular-nums text-ink">
                  <svg viewBox="0 0 20 22" width="20" height="22" aria-hidden="true">
                    <path d="M10 0 19.5 5.5v11L10 22 .5 16.5v-11Z" fill={`var(--color-${p.color})`} />
                  </svg>
                  {n(p.value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <p className="m-0 mt-[clamp(16px,3svh,32px)] max-w-[120ch] text-[14px] leading-relaxed text-muted">
        Each hexagon is {PER_HEX} structures. {n(total)} valid structures, each counted once.{" "}
        {sources.libraryWithLab > 0
          ? `The ${n(sources.library)} library medicines include ${n(sources.libraryWithLab)} that also have laboratory records, so ${n(sources.labTested + sources.libraryWithLab)} structures have records in all.`
          : ""}
        {sources.dropped > 0 ? ` ${n(sources.dropped)} that could not be read were dropped, not repaired.` : ""}{" "}
        {n(studies)} registered clinical studies are linked to the library medicines.
      </p>
    </section>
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
      className={`amr-gap scroll-mt-[calc(var(--header-h)+16px)] ${ink ? "amr-room" : ""}`}
    >
      <div className={ink ? "amr-room-head amr-on-ink" : undefined}>
        <ChapterMarker n={n} of={CHAPTERS} label={label} />
        <div className="amr-head">
          <h2 className="amr-display-2 m-0 text-balance text-ink">
            {title}
          </h2>
          {lede ? <p className="amr-lede m-0 text-ink-2">{lede}</p> : null}
        </div>
      </div>
      <div className="amr-head-gap">{children}</div>
    </section>
  );
}
