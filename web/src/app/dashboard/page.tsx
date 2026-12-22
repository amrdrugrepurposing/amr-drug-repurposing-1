import Link from "next/link";

import { StudyList, STUDY_NOTE } from "@/components/investigate";
import { CandidateFlow } from "@/components/story/CandidateFlow";
import { OrganismCell } from "@/components/story/diagrams";
import { Page } from "@/components/primitives";
import { SearchTrigger } from "@/components/search/CommandSearch";
import { SearchField } from "@/components/search/SearchField";
import { StudyTimeline } from "@/components/investigate/StudyTimeline";
import { conditionTerms, getStudies, getStudyTimeline } from "@/lib/queries/investigate";
import { getRepurposingSummary } from "@/lib/queries/repurposing";
import { DISCOVERY_THRESHOLD_TEXT } from "@/lib/science";
import { firstValue, numberParam, type RawSearchParams } from "@/lib/url";

export const dynamic = "force-dynamic";

export const metadata = { title: "Research dashboard · AMR Drug Repurposing" };

/**
 * The dashboard: the search, the library and the repurposing candidates within
 * it, the four pathogens and the registered studies. Every figure
 * is read from the database on this request, from the same definition the lists
 * and the CSV exports use.
 */
export default async function Dashboard(props: { searchParams: Promise<RawSearchParams> }) {
  const params = await props.searchParams;
  const studyCondition = (firstValue(params, "sc") ?? "").trim();
  const studyPage = numberParam(params, "sp") ?? 1;

  const studyTerms = studyCondition ? conditionTerms(studyCondition, null) : undefined;
  const [summary, studies, timeline] = await Promise.all([
    getRepurposingSummary(),
    getStudies({ terms: studyTerms, page: studyPage }),
    getStudyTimeline(studyTerms),
  ]);

  const n = (v: number) => v.toLocaleString("en-GB");

  return (
    <Page>
      <header className="amr-head pt-4 md:pt-10">
        <h1 className="amr-display-2 m-0 text-ink">Research dashboard</h1>
        <p className="amr-lede m-0 text-ink-2">
          Search approved medicines for AI-predicted activity against four drug-resistant
          pathogens, and see what evidence is already documented for each one.
        </p>
      </header>
      <div className="mt-8 md:mt-10">
        <SearchTrigger size="hero" />
      </div>

      <section aria-labelledby="funnel-h" className="mt-16 md:mt-20">
        <h2 id="funnel-h" className="amr-display-3 m-0 max-w-[26ch] text-balance text-ink">
          How {n(summary.medicines)} approved medicines become {n(summary.candidates)} candidates
        </h2>
        <div className="mt-8 md:mt-10">
          <CandidateFlow
            medicines={summary.medicines}
            withActivity={summary.withActivity}
            existingAntibacterials={summary.existingAntibacterials}
            needsReview={summary.needsReview}
            candidates={summary.candidates}
            threshold={DISCOVERY_THRESHOLD_TEXT}
          />
        </div>
        {/* The rule closes the count, set on the funnel's own two columns. */}
        <div className="grid gap-x-10 gap-y-2 border-t border-ink pt-6 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
          <h3 className="m-0 font-display text-[17px] font-semibold text-ink">How a medicine is set aside</h3>
          <p className="m-0 max-w-[68ch] text-[15px] leading-relaxed text-ink-2">
            Existing antimicrobials are identified from WHO ATC codes and FDA pharmacologic
            classes. Medicines needing review (neither source says whether they are
            antimicrobials) stay in the approved-medicine library, marked as needing review. They
            are not assumed to be non-antimicrobials, so they are not counted as candidates.
          </p>
        </div>
      </section>

      <section aria-labelledby="pathogens" className="amr-gap">
        <div className="amr-head">
          <h2 id="pathogens" className="amr-display-2 m-0 text-ink">
            Pathogen coverage
          </h2>
          <p className="amr-lede m-0 text-ink-2">
            Every bar is drawn against the whole library, so the four compare. A medicine can count
            under more than one.
          </p>
        </div>
        <ul className="amr-head-gap mb-0 ml-0 mr-0 list-none border-t border-ink p-0">
          {summary.pathogens.map((p) => {
            const parts = [
              { c: "bg-computational", v: p.candidates, t: "candidates" },
              { c: "bg-accent", v: p.existingAntibacterials, t: "antimicrobials" },
              { c: "bg-rule-strong", v: p.needsReview, t: "needing review" },
            ];
            return (
              <li key={p.key} className="border-b border-rule">
                <Link href={`/investigate?pathogen=${p.key}`} className="amr-lane group">
                  <span className="flex min-w-0 items-center gap-4 md:gap-5">
                    <OrganismCell pathogen={p.key} size={64} />
                    <span className="min-w-0">
                      <span className={`amr-display-4 block text-ink ${p.key === "mrsa" ? "" : "italic"}`}>{p.label}</span>
                      <span className="mt-1 block text-[14px] italic leading-snug text-muted">{p.fullName}</span>
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span aria-hidden="true" className="flex h-4 w-full gap-[3px] rounded-full bg-sunken">
                      {parts.map((s) => (
                        <span
                          key={s.t}
                          className={`block h-full rounded-full ${s.c}`}
                          style={{ width: `${summary.medicines ? (s.v / summary.medicines) * 100 : 0}%` }}
                        />
                      ))}
                    </span>
                    <span className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] leading-snug text-ink-2">
                      <span>
                        <span className="tabular-nums text-ink">{n(p.withActivity)}</span> at {DISCOVERY_THRESHOLD_TEXT}
                      </span>
                      {parts.slice(1).map((s) => (
                        <span key={s.t} className="flex items-center gap-1.5">
                          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${s.c}`} />
                          <span className="tabular-nums text-ink">{n(s.v)}</span> {s.t}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-baseline gap-x-4 lg:block lg:text-right">
                    <span className="amr-display-2 block tabular-nums text-computational">{n(p.candidates)}</span>
                    <span className="block font-display text-[15px] font-semibold text-ink decoration-accent underline-offset-4 group-hover:underline lg:mt-1">
                      See all {n(p.candidates)} candidates →
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="m-0 mt-5 max-w-[68ch] text-[14px] leading-relaxed text-muted">
          Repurposing candidates have AI-predicted activity {DISCOVERY_THRESHOLD_TEXT} against that pathogen
          and are not already antimicrobials.
        </p>
      </section>

      <section id="studies" aria-labelledby="studies-h" className="amr-gap scroll-mt-24">
        <div className="amr-head">
          <h2 id="studies-h" className="amr-display-2 m-0 text-ink">
            Registered studies
          </h2>
          <p className="amr-lede m-0 text-ink-2">{STUDY_NOTE}</p>
        </div>

        <form action="/dashboard#studies" method="get" className="amr-head-gap mb-8 flex flex-wrap items-end gap-3">
          <div className="flex min-w-0 flex-1 basis-[300px] flex-col gap-1.5 sm:max-w-[620px]">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">Condition</span>
            <div className="amr-filter flex items-center">
              <SearchField
                name="sc"
                source="conditions"
                label="Filter studies by condition"
                placeholder="All conditions, or type one, e.g. Tuberculosis"
                defaultValue={studyCondition}
                submitOnSelect
                className="min-w-0 flex-1"
                inputClassName="amr-search-input"
              />
              <button type="submit" className="amr-search-go amr-search-go-sm">
                Filter
              <span aria-hidden="true" className="amr-search-go-cap">
                <svg viewBox="0 0 16 16" width="14" height="14">
                  <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </span>
              </button>
            </div>
          </div>
          {studyCondition ? (
            <Link href="/dashboard#studies" className="amr-btn-quiet">
              All conditions
            </Link>
          ) : null}
        </form>

        {studyCondition ? (
          <p className="m-0 mb-4 text-[13px] text-ink-2">
            {n(studies.total)} registered {studies.total === 1 ? "study" : "studies"} whose
            listed conditions mention &ldquo;{studyCondition}&rdquo;.
          </p>
        ) : null}

        {/* The years are the overview, so they stay in view; the list of
            studies itself is long, and opens only when it is asked for. */}
        <StudyTimeline data={timeline} total={studies.total} />
        <details id="studies-body" open={!!studyCondition} className="amr-fold mt-6 rounded-card border border-rule bg-raised">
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

      <p className="m-0 mt-16 max-w-[68ch] text-[14px] leading-relaxed text-muted">
        AI-predicted activity is a model&rsquo;s estimate that a molecule is active against a
        pathogen in the laboratory. It is not clinical effectiveness. The models describe each
        pathogen species; the data behind them rarely records resistant strains.
      </p>
    </Page>
  );
}
