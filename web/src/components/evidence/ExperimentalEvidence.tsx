import { LabRecords } from "@/components/investigate/LabRecords";
import { StateNote } from "@/components/investigate";

/**
 * Section F. Per-organism counts from the stored ChEMBL records, then the raw
 * rows behind a fold. A laboratory measurement is not a clinical outcome, and
 * "no record loaded" is kept apart from "could not load".
 */
export function ExperimentalEvidence({
  moleculeId,
  measured,
  pathogenLabels,
  failed,
  chemblHref,
  name,
}: {
  moleculeId: string;
  measured: Record<string, { records: number; actives: number }> | undefined;
  pathogenLabels: Record<string, string>;
  failed: boolean;
  chemblHref: string | null;
  name: string;
}) {
  if (failed || !measured) {
    return (
      <p className="m-0 rounded-control border border-rule bg-sunken px-4 py-3 text-[13px] text-muted">
        Could not load laboratory records right now. This is a loading problem, not a finding.
      </p>
    );
  }
  const rows = Object.entries(measured).filter(([, v]) => v.records > 0);
  const total = rows.reduce((a, [, v]) => a + v.records, 0);
  const n = (v: number) => v.toLocaleString("en-GB");
  return (
    <div className="grid gap-3">
      {rows.length === 0 ? (
        <StateNote kind="none" head="No evidence found">
          No laboratory measurement against the four organisms in the ChEMBL records loaded here.
        </StateNote>
      ) : (
        <table className="w-full max-w-[640px] border-collapse text-left text-[12.5px]">
          <caption className="sr-only">Laboratory records for {name} by organism</caption>
          <thead>
            <tr className="border-b border-rule text-[12px] text-muted">
              <th scope="col" className="py-1.5 pr-3 font-medium">Organism</th>
              <th scope="col" className="py-1.5 pr-3 text-right font-medium">Records</th>
              <th scope="col" className="py-1.5 text-right font-medium">Labelled active</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k} className="border-b border-rule-soft">
                <th scope="row" className="py-1.5 pr-3 font-medium text-ink">{pathogenLabels[k] ?? k}</th>
                <td className="py-1.5 pr-3 text-right font-mono tabular-nums">{n(v.records)}</td>
                <td className="py-1.5 text-right font-mono tabular-nums">{n(v.actives)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="m-0 max-w-[68ch] text-[12.5px] leading-relaxed text-muted">
        These are assay measurements from published papers, labelled active or not by this project&rsquo;s own
        thresholds. They are not clinical outcomes and say nothing about a dose or a patient.
        {chemblHref ? (
          <>
            {" "}
            <a href={chemblHref} target="_blank" rel="noreferrer">Open {name} in ChEMBL ↗</a>
          </>
        ) : null}
      </p>
      {total > 0 ? <LabRecords moleculeId={moleculeId} total={total} pathogenLabels={pathogenLabels} /> : null}
    </div>
  );
}
