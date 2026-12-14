import Link from "next/link";

import { CANNOT_CONCLUDE } from "@/lib/interpretation";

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

/** Section I. Prominent by design: the limits are part of the evidence. */
export function ResearchLimitations() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <dl className="m-0 grid gap-4">
        {LIMITS.map((l) => (
          <div key={l.head} className="border-l-2 border-rule-strong pl-4">
            <dt className="font-display text-[14.5px] font-semibold text-ink">{l.head}</dt>
            <dd className="m-0 mt-1 text-[13.5px] leading-relaxed text-ink-2">{l.body}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-card border border-rule bg-raised p-4">
        <h3 className="m-0 font-display text-[15px] font-semibold text-ink">What cannot be concluded</h3>
        <ul className="m-0 mt-2 grid list-disc gap-1.5 pl-5 text-[13px] leading-relaxed text-ink-2">
          {CANNOT_CONCLUDE.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className="m-0 mt-4 text-[12.5px]">
          <Link href="/methodology#limits">Methodology and known limitations</Link>
        </p>
      </div>
    </div>
  );
}
