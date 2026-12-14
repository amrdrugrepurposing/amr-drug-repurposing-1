import type { ReactNode } from "react";

import { StudyList, StateNote } from "@/components/investigate";
import { StudiesToggle } from "@/components/investigate/StudiesToggle";
import type { StudyPage } from "@/lib/queries/investigate";
import type { RawSearchParams } from "@/lib/url";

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
 * Section H. Registered studies with search, condition and status filters.
 * A registry record is a registration, never a result. Filters are a plain
 * GET form, so they work without JavaScript and every view has a URL.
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
      <p className="m-0 rounded-card border border-rule bg-sunken px-4 py-3 text-[13px] text-muted">
        Could not load registered studies right now. This is a loading problem, not a finding.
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
  const n = (v: number) => v.toLocaleString("en-GB");
  const input =
    "amr-search-input min-h-10 w-full min-w-0 rounded-card border border-rule bg-raised px-3 text-[13px] text-ink";
  return (
    <>
      <form action={`${path}#clinical`} method="get" className="mb-4 flex flex-wrap items-end gap-3" role="search" aria-label={`Search studies naming ${name}`}>
        {Object.entries(keep).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <label className="flex min-w-0 flex-1 basis-[200px] flex-col gap-1.5">
          <span className="text-[12px] text-muted">Title or intervention</span>
          <input type="search" name="sq" defaultValue={filters.text} maxLength={80} className={input} />
        </label>
        {conditions.length > 0 ? (
          <label className="flex min-w-0 flex-1 basis-[200px] flex-col gap-1.5">
            <span className="text-[12px] text-muted">Condition</span>
            <select name="sc" defaultValue={filters.condition} className={input}>
              <option value="">All conditions</option>
              {conditions.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({n(c.studies)})
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="flex min-w-0 basis-[150px] flex-col gap-1.5">
          <span className="text-[12px] text-muted">Registry status</span>
          <select name="ss" defaultValue={filters.status} className={input}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="amr-btn-quiet min-h-10">
          Apply
        </button>
        {filtered ? (
          <a href={`${path}${Object.keys(keep).length ? `?${new URLSearchParams(keep)}` : ""}#clinical`} className="min-h-10 self-center text-[13px]">
            Clear filters
          </a>
        ) : null}
        {studies && studies.total > 0 ? <StudiesToggle target="medicine-studies" total={studies.total} /> : null}
      </form>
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
          <p className="m-0 text-[13px] text-muted">Could not load the study list right now.</p>
        )}
      </div>
    </>
  );
}
