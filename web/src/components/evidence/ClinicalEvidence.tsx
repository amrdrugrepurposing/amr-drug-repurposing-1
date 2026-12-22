import type { ReactNode } from "react";

import { StudyList, StateNote } from "@/components/investigate";
import type { StudyPage } from "@/lib/queries/investigate";
import { firstValue, type RawSearchParams } from "@/lib/url";
import { FilterSelect } from "./FilterSelect";

export interface StudyFilters {
  condition: string;
  text: string;
  status: string;
}

const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  { value: "open", label: "Ongoing" },
  { value: "finished", label: "Completed" },
  { value: "stopped", label: "Stopped early" },
];

/**
 * Section E. Registered studies with search, condition and status filters.
 * A registry record is a registration, never a result. Filters are a GET
 * form, so every view has a URL. The list itself stays folded until asked
 * for, or until a filter or a page of it was chosen.
 */
export function ClinicalEvidence({
  path,
  params,
  name,
  conditions,
  filters,
  studies,
  checked,
  failed,
  keep,
}: {
  path: string;
  params: RawSearchParams;
  name: string;
  conditions: { name: string; studies: number }[];
  filters: StudyFilters;
  studies: StudyPage | undefined;
  /** null = could not load; false = registry not searched for this medicine. */
  checked: boolean | null;
  failed: boolean;
  /** Hidden fields to carry across a filter submit (the chosen pathogen). */
  keep: Record<string, string>;
}): ReactNode {
  if (checked === null || failed) {
    return (
      <p className="m-0 rounded-control border border-rule bg-sunken px-4 py-3 text-[13px] text-muted">
        Could not load registered studies right now. This is a loading problem,
        not a finding.
      </p>
    );
  }
  if (!checked) {
    return (
      <StateNote kind="unchecked" head="Not yet checked">
        The trial registry has not been searched for this medicine.
      </StateNote>
    );
  }
  const filtered = !!(filters.condition || filters.text || filters.status);
  const paged = !!firstValue(params, "sp");
  const n = (v: number) => v.toLocaleString("en-GB");
  const input =
    "amr-search-input min-h-11 w-full min-w-0 rounded-control border border-rule bg-raised px-3 text-[13px] text-ink";
  return (
    <>
      <form
        action={`${path}#clinical`}
        method="get"
        className="mb-4 flex flex-wrap items-end gap-3"
        role="search"
        aria-label={`Search studies naming ${name}`}
      >
        {Object.entries(keep).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <label className="flex min-w-0 flex-1 basis-[200px] flex-col gap-1.5">
          <span className="text-[12px] text-muted">Title or intervention</span>
          <input
            type="search"
            name="sq"
            defaultValue={filters.text}
            maxLength={80}
            className={input}
          />
        </label>
        {conditions.length > 0 ? (
          <div className="min-w-0 flex-1 basis-[220px]">
            <FilterSelect
              name="sc"
              label="Condition"
              defaultValue={filters.condition}
              options={[
                { value: "", label: "All conditions" },
                ...conditions.map((c) => ({
                  value: c.name,
                  label: c.name,
                  meta: n(c.studies),
                })),
              ]}
            />
          </div>
        ) : null}
        <div className="min-w-0 basis-[170px]">
          <FilterSelect
            name="ss"
            label="Registry status"
            defaultValue={filters.status}
            options={STATUS_OPTIONS}
          />
        </div>
        <button type="submit" className="amr-btn-quiet min-h-11">
          Apply
        </button>
        {filtered ? (
          <a
            href={`${path}${Object.keys(keep).length ? `?${new URLSearchParams(keep)}` : ""}#clinical`}
            className="min-h-10 self-center text-[13px]"
          >
            Clear filters
          </a>
        ) : null}
      </form>
      {studies && studies.total > 0 ? (
        <details
          id="medicine-studies"
          open={filtered || paged}
          className="amr-fold rounded-card border border-rule bg-raised"
        >
          <summary className="amr-fold-summary">
            <span className="amr-fold-chevron" aria-hidden="true" />
            <span className="amr-fold-show">
              Show {n(studies.total)}{" "}
              {studies.total === 1 ? "study" : "studies"}
              {filtered ? " matching these filters" : ""}
            </span>
            <span className="amr-fold-hide">Hide studies</span>
          </summary>
          <div className="border-t border-rule-soft px-4 py-4">
            <StudyList
              data={studies}
              path={path}
              params={params}
              anchor="clinical"
              pageParam="sp"
              empty=""
            />
          </div>
        </details>
      ) : (
        <div id="medicine-studies" aria-live="polite">
          {studies ? (
            <StudyList
              data={studies}
              path={path}
              params={params}
              anchor="clinical"
              pageParam="sp"
              empty={
                filtered
                  ? `No registered study naming ${name} matches these filters.`
                  : "No evidence found: the registry was searched and no registered study names this medicine."
              }
            />
          ) : (
            <p className="m-0 text-[13px] text-muted">
              Could not load the study list right now.
            </p>
          )}
        </div>
      )}
    </>
  );
}
