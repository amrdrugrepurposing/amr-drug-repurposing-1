/**
 * How the repurposing candidates are counted, as a breaking pill.
 *
 * The first row is one long capsule: the whole approved-medicine library.
 * Each row after it keeps a shorter capsule, and the medicines that leave at
 * that step snap off as a separate piece, labelled with how many and why.
 * Lengths are proportional to counts on one scale, so the kept capsule and the
 * broken-off piece always add back up to the row above.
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
  const pct = (v: number) => `${p.medicines ? (v / p.medicines) * 100 : 0}%`;
  const afterAnti = p.withActivity - p.existingAntibacterials;

  const rows: {
    value: number;
    label: string;
    note?: string;
    tone: string;
    piece?: { value: number; label: string; tone: string };
  }[] = [
    {
      value: p.medicines,
      label: "Approved medicines",
      note: "matched to the FDA Orange Book, antimicrobials included",
      tone: "amr-pill-ink",
    },
    {
      value: p.withActivity,
      label: `With AI-predicted activity ${p.threshold}`,
      note: "against at least one of the four pathogens; each medicine counted once",
      tone: "amr-pill-c1",
      piece: { value: p.medicines - p.withActivity, label: `below ${p.threshold}, not counted`, tone: "amr-pill-grey" },
    },
    {
      value: afterAnti,
      label: "Not already antimicrobials",
      tone: "amr-pill-c2",
      piece: {
        value: p.existingAntibacterials,
        label: "already antimicrobials, set aside",
        tone: "amr-pill-ochre",
      },
    },
    {
      value: p.candidates,
      label: "Repurposing candidates",
      tone: "amr-pill-c3",
      piece: {
        value: p.needsReview,
        label: "needing review, kept in the library",
        tone: "amr-pill-review",
      },
    },
  ];

  return (
    <ol className="amr-breaks m-0 list-none p-0">
      {rows.map((r, i) => (
        <li
          key={r.label}
          style={{ ["--i" as string]: i }}
          className="grid items-start gap-x-10 gap-y-3 border-t border-rule py-6 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] md:py-7"
        >
          <p className="m-0 md:row-span-2">
            <span className={`amr-display-3 block tabular-nums ${i === rows.length - 1 ? "text-computational" : "text-ink"}`}>
              {n(r.value)}
            </span>
            <span className="mt-2 block font-display text-[17px] font-semibold leading-snug text-ink">{r.label}</span>
            {r.note ? <span className="mt-1 block text-[14px] leading-snug text-ink-2">{r.note}</span> : null}
          </p>
          <div className="flex min-w-0 items-start pt-1">
            <span className={`amr-pill ${r.tone}`} style={{ width: pct(r.value) }} />
            {r.piece ? (
              <span className="ml-2 flex min-w-0" style={{ width: pct(r.piece.value) }}>
                <span className={`amr-pill amr-piece ${r.piece.tone}`} />
              </span>
            ) : null}
          </div>
          {r.piece ? (
            // One label position at every width: a label pinned under its piece ran off the card edge.
            <p className="m-0 flex items-center gap-2 text-[15px] leading-snug text-ink-2 md:col-start-2">
              <span aria-hidden="true" className={`amr-pill ${r.piece.tone} !h-2.5 !w-5 shrink-0`} />
              <span>
                <span className="font-mono tabular-nums text-ink">{`− ${n(r.piece.value)}`}</span> {r.piece.label}
              </span>
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
