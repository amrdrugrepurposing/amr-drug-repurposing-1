import { EVIDENCE, type EvidenceClass } from "@/lib/evidence";

/**
 * The eight evidence marks. Each class has its own SHAPE; colour only supports
 * it, so a reader in greyscale, with colour-blindness or on paper still tells
 * a measurement from a model output. One box (16) and one stroke (1.5).
 */
export function EvidenceMark({ kind, size = 14 }: { kind: EvidenceClass; size?: number }) {
  const { shape, color } = EVIDENCE[kind];
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" className="shrink-0" style={{ color }}>
      {shape === "diamond" ? <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" fill="currentColor" /> : null}
      {shape === "square" ? <rect x="2.5" y="2.5" width="11" height="11" fill="currentColor" /> : null}
      {shape === "triangle" ? (
        <path d="M8 2.2 14.2 13.3H1.8Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      ) : null}
      {shape === "hexagon" ? (
        <path d="M8 1.8 13.4 4.9v6.2L8 14.2 2.6 11.1V4.9Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      ) : null}
      {shape === "diamond-dot" ? (
        <>
          <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="8" cy="8" r="1.9" fill="currentColor" />
        </>
      ) : null}
      {shape === "check-circle" ? (
        <>
          <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="m5.2 8.2 2 2 3.6-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : null}
      {shape === "ring" ? <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" /> : null}
      {shape === "dotted" ? (
        <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1.6 2.4" strokeLinecap="round" />
      ) : null}
    </svg>
  );
}

/** The mark and its name together: the status is always carried in words. */
export function EvidenceStatus({
  kind,
  label,
  size = 12,
}: {
  kind: EvidenceClass;
  /** Overrides the class name, e.g. "Not yet checked". */
  label?: string;
  size?: number;
}) {
  const info = EVIDENCE[kind];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-card border px-2 py-0.5 text-[12px] font-medium leading-snug"
      style={{ color: info.color, borderColor: "currentColor", borderStyle: info.dashed ? "dashed" : "solid" }}
    >
      <EvidenceMark kind={kind} size={size} />
      <span>{label ?? info.label}</span>
    </span>
  );
}

/** All eight classes, with what each one means. For the methodology page. */
export function EvidenceLegend({ kinds }: { kinds: readonly EvidenceClass[] }) {
  return (
    <dl className="m-0 grid gap-x-8 gap-y-5 md:grid-cols-2">
      {kinds.map((k) => (
        <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
          <dt className="pt-0.5">
            <EvidenceMark kind={k} size={16} />
          </dt>
          <dd className="m-0">
            <p className="m-0 font-display text-[15px] font-semibold text-ink">{EVIDENCE[k].label}</p>
            <p className="m-0 mt-1 text-[13px] leading-relaxed text-ink-2">{EVIDENCE[k].meaning}</p>
          </dd>
        </div>
      ))}
    </dl>
  );
}
