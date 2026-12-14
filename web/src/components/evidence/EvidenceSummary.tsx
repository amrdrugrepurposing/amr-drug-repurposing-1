import type { SummaryRow, SummaryState } from "@/lib/evidenceSummary";
import { EvidenceStatus } from "./EvidenceMark";

const STATE: Record<SummaryState, string> = {
  present: "Recorded",
  "none-found": "None found",
  "not-checked": "Not yet checked",
  "could-not-load": "Could not load",
};

/** Section B. One row per kind of evidence; the state is written out, not coloured. */
export function EvidenceSummary({ rows }: { rows: SummaryRow[] }) {
  return (
    <ul className="m-0 grid list-none gap-px overflow-hidden rounded-card border border-rule bg-rule p-0 sm:grid-cols-2">
      {rows.map((r) => (
        <li key={r.title} className="flex flex-col gap-2 bg-raised p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 font-display text-[15px] font-semibold text-ink">{r.title}</p>
            <span className="font-mono text-[11px] text-muted">{STATE[r.state]}</span>
          </div>
          <EvidenceStatus kind={r.kind} />
          <p className="m-0 text-[13px] leading-relaxed text-ink-2">{r.text}</p>
          <a href={`#${r.anchor}`} className="text-[12px]">
            Go to section
          </a>
        </li>
      ))}
    </ul>
  );
}
