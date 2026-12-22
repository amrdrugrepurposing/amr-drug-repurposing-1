import type { SummaryRow, SummaryState } from "@/lib/evidenceSummary";
import { EVIDENCE } from "@/lib/evidence";
import { EvidenceMark } from "./EvidenceMark";

const STATE: Record<SummaryState, string> = {
  present: "Recorded",
  "none-found": "None found",
  "not-checked": "Not yet checked",
  "could-not-load": "Could not load",
};

/**
 * Section F. One row per kind of evidence; the state is written out, not
 * coloured. Laboratory records are counted here and read at their source: the
 * dossier has no section of its own for them (Task 003F), so that row carries
 * the old `#experimental` anchor and links to the medicine in ChEMBL.
 */
export function EvidenceSummary({ rows, chemblHref }: { rows: SummaryRow[]; chemblHref: string | null }) {
  return (
    <ul className="m-0 grid list-none gap-0 border-y border-rule p-0">
      {rows.map((r) => (
        <li
          key={r.title}
          id={r.kind === "experimental" ? "experimental" : undefined}
          className="grid scroll-mt-28 items-baseline gap-x-5 gap-y-0.5 border-b border-rule-soft py-2 last:border-b-0 lg:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto]"
        >
          {/* The mark carries the evidence class by shape; the class is still
              written out, so nothing rests on colour. Six boxed cards cost a
              screen of height for six short facts, so this is one ledger. */}
          <div>
            <p className="m-0 flex items-baseline gap-2 font-display text-[13.5px] font-semibold text-ink">
              <span className="translate-y-[1px]">
                <EvidenceMark kind={r.kind} size={11} />
              </span>
              {r.title}
            </p>
            <p
              className="m-0 pl-[18px] font-mono text-[9.5px] uppercase leading-snug tracking-[0.1em]"
              style={{ color: EVIDENCE[r.kind].color }}
            >
              {EVIDENCE[r.kind].label}
            </p>
          </div>
          <p className="m-0 text-[12px] leading-snug text-ink-2">{r.text}</p>
          <p className="m-0 flex items-baseline gap-4 whitespace-nowrap text-[12px] lg:justify-end">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">{STATE[r.state]}</span>
            {r.anchor ? (
              <a href={`#${r.anchor}`}>Go to section</a>
            ) : chemblHref ? (
              <a href={chemblHref} target="_blank" rel="noreferrer">Open in ChEMBL ↗</a>
            ) : null}
          </p>
        </li>
      ))}
    </ul>
  );
}
