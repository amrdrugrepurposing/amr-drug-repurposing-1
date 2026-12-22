/**
 * How the repurposing candidates are counted, as one capsule.
 *
 * The capsule is the whole approved-medicine library, split to scale into the
 * medicines that remain and the three groups set aside. Beneath it the same
 * count runs step by step: each figure is the one before it, less the group
 * named under it, so the four parts always add back up to the library.
 */

interface Props {
  medicines: number;
  withActivity: number;
  existingAntibacterials: number;
  needsReview: number;
  candidates: number;
  threshold: string;
}

export function CandidateFlow(p: Props) {
  const n = (v: number) => v.toLocaleString("en-GB");
  const parts = [
    { key: "candidates", value: p.candidates, cls: "bg-computational" },
    { key: "review", value: p.needsReview, cls: "amr-flow-review" },
    { key: "antimicrobials", value: p.existingAntibacterials, cls: "bg-accent" },
    { key: "below", value: p.medicines - p.withActivity, cls: "bg-rule" },
  ];
  const steps: { value: number; label: string; less?: { value: number; label: string; cls: string } }[] = [
    { value: p.medicines, label: "Approved medicines" },
    {
      value: p.withActivity,
      label: `With AI-predicted activity ${p.threshold}`,
      less: { value: p.medicines - p.withActivity, label: `below ${p.threshold} for all four pathogens`, cls: "bg-rule" },
    },
    {
      value: p.withActivity - p.existingAntibacterials,
      label: "Not already antimicrobials",
      less: { value: p.existingAntibacterials, label: "already antimicrobials, set aside", cls: "bg-accent" },
    },
    {
      value: p.candidates,
      label: "Repurposing candidates",
      less: { value: p.needsReview, label: "needing review, kept in the library", cls: "amr-flow-review" },
    },
  ];

  return (
    <div className="amr-on-ink flex h-full flex-col text-ink">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h2 id="funnel-h" className="m-0 font-display text-[17px] font-semibold text-ink">
            Repurposing candidates
          </h2>
          <p className="m-0 mt-4 font-display text-[clamp(80px,10.5vw,152px)] font-semibold tabular-nums leading-[0.8] tracking-[-0.055em] text-computational">
            {n(p.candidates)}
          </p>
        </div>
        <p className="m-0 max-w-[30ch] text-[15px] leading-relaxed text-ink-2">
          of {n(p.medicines)} approved medicines, matched to the FDA Orange Book. Each medicine is
          counted once.
        </p>
      </div>

      <div aria-hidden="true" className="mb-8 mt-8 flex h-[clamp(48px,6vw,80px)] gap-1 overflow-hidden rounded-full lg:mt-auto">
        {parts.map((s, i) => (
          <span
            key={s.key}
            className={`amr-prov-seg block h-full ${s.cls}`}
            style={{ flexGrow: s.value, flexBasis: 0, ["--i" as string]: i }}
          />
        ))}
      </div>

      <ol className="m-0 grid list-none gap-x-6 gap-y-6 p-0 min-[420px]:grid-cols-2 lg:grid-cols-4">
        {steps.map((s) => (
          <li key={s.label} className="min-w-0">
            <p className="m-0 font-display text-[28px] font-semibold tabular-nums leading-none tracking-[-0.03em] text-ink">
              {n(s.value)}
            </p>
            <p className="m-0 mt-2 text-[14px] leading-snug text-ink">{s.label}</p>
            {s.less ? (
              <p className="m-0 mt-2 text-[13px] leading-snug text-muted">
                <span aria-hidden="true" className={`mr-2 inline-block h-2 w-4 rounded-full ${s.less.cls}`} />
                <span className="font-mono tabular-nums text-ink-2">{`− ${n(s.less.value)}`}</span> {s.less.label}
              </p>
            ) : (
              <p className="m-0 mt-2 text-[13px] leading-snug text-muted">antimicrobials included</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
