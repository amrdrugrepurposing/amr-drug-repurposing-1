import Link from "next/link";

import { StudyList, STUDY_NOTE } from "@/components/investigate";
import { CandidateFlow } from "@/components/story/CandidateFlow";
import { OrganismCell } from "@/components/story/diagrams";
import { Page } from "@/components/primitives";
import { AskCapsule, AskLens } from "@/components/search/AskCapsule";
import { SearchField } from "@/components/search/SearchField";
import { StudyTimeline } from "@/components/investigate/StudyTimeline";
import { conditionTerms, getStudies, getStudyTimeline } from "@/lib/queries/investigate";
import type { PathogenKey } from "@/lib/types";
import { getRepurposingSummary } from "@/lib/queries/repurposing";
import { DISCOVERY_THRESHOLD_TEXT } from "@/lib/science";
import { firstValue, numberParam, type RawSearchParams } from "@/lib/url";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Research dashboard · AMR Drug Repurposing",
  description:
    "The approved-medicine library, its repurposing candidates, four drug-resistant pathogens and the registered clinical studies, counted from the live research database.",
};

/**
 * The dashboard: the library and the repurposing candidates within
 * it, the four pathogens and the registered studies. Every figure
 * is read from the database on this request, from the same definition the lists
 * and the CSV exports use.
 */
export default async function Dashboard(props: { searchParams: Promise<RawSearchParams> }) {
  const params = await props.searchParams;
  const studyCondition = (firstValue(params, "sc") ?? "").trim();
  const studyPage = numberParam(params, "sp") ?? 1;

  const studyTerms = studyCondition ? conditionTerms(studyCondition, null) : undefined;
  const [summary, studies, timeline, filtered] = await Promise.all([
    getRepurposingSummary(),
    getStudies({ terms: studyTerms, page: studyPage }),
    getStudyTimeline(),
    studyTerms ? getStudyTimeline(studyTerms) : null,
  ]);

  const n = (v: number) => v.toLocaleString("en-GB");

  return (
    <Page>
      <header className="grid gap-x-16 gap-y-5 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
        <h1 className="amr-display-2 m-0 text-ink">Research dashboard</h1>
        <p className="m-0 max-w-[56ch] text-balance text-[16px] leading-relaxed text-ink-2 lg:justify-self-end">
          Search approved medicines for AI-predicted activity against four drug-resistant
          pathogens, and see what evidence is already documented for each one.
        </p>
      </header>

      {/* The way in: the same capsule the overview opens with, so a reader who
          lands on the dashboard first still has somewhere to type. */}
      <div className="amr-ask-slim mt-7">
        <AskCapsule />
      </div>

      <div className="amr-board mt-8">
        <section aria-labelledby="funnel-h" className="amr-panel amr-panel-ink amr-board-wide amr-board-main">
          <CandidateFlow
            medicines={summary.medicines}
            withActivity={summary.withActivity}
            existingAntibacterials={summary.existingAntibacterials}
            needsReview={summary.needsReview}
            candidates={summary.candidates}
            threshold={DISCOVERY_THRESHOLD_TEXT}
          />
        </section>

        <section aria-labelledby="registry-h" className="amr-panel amr-board-wide amr-board-side flex flex-col">
          <h2 id="registry-h" className="m-0 font-display text-[17px] font-semibold text-ink">
            Registered studies
          </h2>
          <p className="amr-display-2 m-0 mt-4 tabular-nums text-clinical">{n(summary.registeredStudies)}</p>
          <p className="m-0 mb-8 mt-3 text-[14px] leading-relaxed text-ink-2">{STUDY_NOTE}</p>
          <StudyTimeline data={timeline} total={summary.registeredStudies} />
          <a href="#studies" className="mt-6 self-start font-display text-[15px] font-semibold">
            Browse the studies ↓
          </a>
        </section>

        <div className="amr-board-wide amr-board-full mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pb-2 md:mt-12">
          <h2 id="pathogens" className="amr-display-3 m-0 text-ink">
            Pathogen coverage
          </h2>
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-[14px] text-ink-2">
            {[
              ["bg-computational", "candidates"],
              ["bg-accent", "antimicrobials"],
              ["bg-ink-2", "needing review"],
              ["bg-rule", "the rest of the library"],
            ].map(([c, t]) => (
              <li key={t} className="flex items-center gap-2">
                <span aria-hidden="true" className={`h-2 w-4 rounded-full ${c}`} />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {summary.pathogens.map((p) => (
          <Link key={p.key} href={`/investigate?pathogen=${p.key}`} className="amr-panel amr-dish">
            <span className="flex min-h-[72px] items-start justify-between gap-3">
              <span className="min-w-0">
                <span className={`block whitespace-nowrap font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink ${p.key === "mrsa" ? "" : "italic"}`}>{p.label}</span>
                <span className="mt-1 block text-[14px] italic leading-snug text-muted">{p.fullName}</span>
              </span>
              <span aria-hidden="true" className="amr-dish-arrow shrink-0">→</span>
            </span>
            <Dish
              pathogen={p.key}
              total={summary.medicines}
              parts={[
                ["computational", p.candidates],
                ["accent", p.existingAntibacterials],
                ["ink-2", p.needsReview],
              ]}
            />
            <span className="amr-display-2 block tabular-nums text-computational">{n(p.candidates)}</span>
            <span className="mt-2 block font-display text-[15px] font-semibold text-ink">
              See all {n(p.candidates)} candidates
            </span>
            <span className="mt-3 block text-[14px] leading-relaxed text-ink-2">
              {n(p.withActivity)} at {DISCOVERY_THRESHOLD_TEXT}, less {n(p.existingAntibacterials)}{" "}
              antimicrobials and {n(p.needsReview)} needing review
            </span>
          </Link>
        ))}

        <div className="amr-board-wide amr-board-full grid gap-x-12 gap-y-5 pt-6 text-[14px] leading-relaxed text-ink-2 lg:grid-cols-3">
          <p className="m-0 max-w-[68ch]">
            Each ring is the whole library, so the four compare. A medicine can count under more than
            one. Repurposing candidates have AI-predicted activity {DISCOVERY_THRESHOLD_TEXT} against
            that pathogen and are not already antimicrobials.
          </p>
          <p className="m-0 max-w-[68ch]">
            Existing antimicrobials are identified from WHO ATC codes and FDA pharmacologic
            classes. Medicines needing review (neither source says whether they are
            antimicrobials) stay in the approved-medicine library, marked as needing review. They
            are not assumed to be non-antimicrobials, so they are not counted as candidates.
          </p>
          <p className="m-0 max-w-[68ch]">
            AI-predicted activity is a model&rsquo;s estimate that a molecule is active against a
            pathogen in the laboratory. It is not clinical effectiveness. The models describe each
            pathogen species; the data behind them rarely records resistant strains.
          </p>
        </div>
      </div>

      <section id="studies" aria-labelledby="studies-h" className="mt-20 scroll-mt-24 md:mt-28">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h2 id="studies-h" className="amr-display-2 m-0 text-ink">
            Find a registered study
          </h2>
          <ul aria-label="Conditions to try" className="m-0 flex list-none flex-wrap gap-2.5 p-0">
            {(studyCondition ? [] : ["Tuberculosis", "Pneumonia", "Diabetes"]).map((c) => (
              <li key={c}>
                <Link href={`/dashboard?sc=${c}#studies`} className="amr-btn-quiet">
                  {c} <span data-arrow aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
            {studyCondition ? (
              <li>
                <Link href="/dashboard#studies" className="amr-btn-quiet">
                  All conditions
                </Link>
              </li>
            ) : null}
          </ul>
        </div>

        <form action="/dashboard#studies" method="get" className="amr-ask amr-ask-form mb-4 mt-8">
          <div className="amr-ask-word">
            <span className="block text-[clamp(14px,1.3vw,18px)] text-ink-2">Condition</span>
            <SearchField
              name="sc"
              source="conditions"
              label="Filter studies by condition"
              placeholder="All conditions"
              defaultValue={studyCondition}
              submitOnSelect
              inputClassName="amr-ask-input"
            />
          </div>
          <button type="submit" className="amr-ask-go">
            <span className="sr-only sm:not-sr-only">Filter</span>
            <AskLens />
          </button>
        </form>

        {studyCondition ? (
          <p className="m-0 mb-4 text-[13px] text-ink-2">
            {n(studies.total)} registered {studies.total === 1 ? "study" : "studies"} whose
            listed conditions mention &ldquo;{studyCondition}&rdquo;.
          </p>
        ) : null}

        {/* The list is long, so it opens only when it is asked for. */}
        {filtered ? (
          <div className="mb-6 flex">
            <StudyTimeline data={filtered} total={studies.total} />
          </div>
        ) : null}
        <details id="studies-body" open={!!studyCondition} className="amr-fold rounded-[28px] border border-rule bg-raised">
          <summary className="amr-fold-summary">
            <span className="amr-fold-chevron" aria-hidden="true" />
            <span className="amr-fold-show">
              Show {n(studies.total)} {studies.total === 1 ? "study" : "studies"}
              {studyCondition ? " for this condition" : ""}
            </span>
            <span className="amr-fold-hide">Hide the list of studies</span>
          </summary>
          <div className="border-t border-rule-soft px-4 py-4 md:px-5">
        <StudyList
          data={studies}
          path="/dashboard"
          params={params}
          anchor="studies"
          pageParam="sp"
          empty={
            <>
              No registered study in this dataset lists a condition mentioning &ldquo;
              {studyCondition}&rdquo;. That is no evidence found here, not evidence of no effect.
            </>
          }
        />
          </div>
        </details>
      </section>

    </Page>
  );
}

/**
 * The species in its dish. The ring is the approved-medicine library, and each
 * arc a group's share of it; the panel's text carries the same counts.
 */
function Dish({ pathogen, total, parts }: { pathogen: PathogenKey; total: number; parts: [tone: string, value: number][] }) {
  // A radius of 15.9155 makes the circumference 100, so dashes read as percent.
  const share = (v: number) => (total ? (v / total) * 100 : 0);
  return (
    <span aria-hidden="true" className="relative mx-auto mb-8 mt-4 block w-full max-w-[208px]">
      <svg viewBox="0 0 36 36" className="amr-dish-ring block w-full -rotate-90" fill="none" strokeWidth="2.6">
        <circle cx="18" cy="18" r="15.9155" stroke="var(--color-rule-soft)" />
        {parts.map(([tone, value], i) => (
          <circle
            key={tone}
            cx="18"
            cy="18"
            r="15.9155"
            stroke={`var(--color-${tone})`}
            strokeDasharray={`${Math.max(0.4, share(value) - 0.5)} 100`}
            strokeDashoffset={-parts.slice(0, i).reduce((a, [, v]) => a + share(v), 0)}
            style={{ ["--i" as string]: i }}
          />
        ))}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        <OrganismCell pathogen={pathogen} size={112} />
      </span>
    </span>
  );
}
