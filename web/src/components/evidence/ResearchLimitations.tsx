import Link from "next/link";

/** What the project cannot say, as fixed statements true of every medicine page. */
const LIMITS: { head: string; body: string }[] = [
  { head: "Missing data", body: "Absence of a record means it was not found or not captured here. It is not evidence of no effect." },
  { head: "Unknown outcomes", body: "Registered studies are shown by status. The database stores no published trial results, so Completed never means the study succeeded." },
  { head: "Training overlap", body: "Some medicines were in a model's own training data. Their scores are recall, not independent predictions." },
  { head: "Model limits", body: "The random forests are not probability-calibrated and are validated only on a held-out split of the same literature data. The percentage is a model score." },
  { head: "Species, not resistant strains", body: "Few training records name a resistant strain, and none do for E. coli. Scores describe the species." },
  { head: "Computational, not measured", body: "Model scores and docking scores are estimates. Docking does not show that a medicine binds its target." },
  { head: "No clinical validation", body: "Nothing on this page shows the medicine treats an infection, at any dose, or is safe for a new use." },
];

/**
 * Section H. Every limit stays on the page, set as a compact ledger so it is
 * read rather than skipped. What cannot be concluded is listed once, in the
 * interpretation section, rather than repeated here.
 */
export function ResearchLimitations() {
  return (
    <div>
      <dl className="m-0 grid gap-x-8 border-y border-rule md:grid-cols-2">
        {LIMITS.map((l) => (
          <div key={l.head} className="grid gap-0.5 border-b border-rule-soft py-2.5 last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
            <dt className="font-display text-[13.5px] font-semibold text-ink">{l.head}</dt>
            <dd className="m-0 text-[12.5px] leading-snug text-ink-2">{l.body}</dd>
          </div>
        ))}
      </dl>
      <p className="m-0 mt-3 text-[12.5px]">
        <Link href="/methodology#evaluation">Methodology and known limitations</Link>
      </p>
    </div>
  );
}
