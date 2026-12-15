/**
 * Conceptual diagrams for the Future Vision page.
 *
 * Rules these follow, because the subject is a plan and not a product:
 *
 * - A solid outline is something that exists today. A dashed outline is a
 *   proposal. The legend says so in words, so the distinction does not rest on
 *   line style alone.
 * - No benchmark, speed, cost, date or capacity appears in any figure.
 * - Every figure is `role="img"` with an aria-label that states what it shows,
 *   and is followed by the same content as text, so nothing is available only
 *   as a picture.
 * - Colours come from the design tokens, corners stay at 2px, and nothing
 *   animates.
 */

const SOLID = "var(--color-ink)";
const DASH = "var(--color-rule-strong)";

function Legend() {
  return (
    <ul className="m-0 mt-4 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 text-[12px] text-muted">
      <li className="flex items-center gap-2">
        <svg width="26" height="8" aria-hidden="true">
          <line x1="1" y1="4" x2="25" y2="4" stroke={SOLID} strokeWidth="1.4" />
        </svg>
        Solid outline: exists today
      </li>
      <li className="flex items-center gap-2">
        <svg width="26" height="8" aria-hidden="true">
          <line x1="1" y1="4" x2="25" y2="4" stroke={DASH} strokeWidth="1.4" strokeDasharray="4 3" />
        </svg>
        Dashed outline: proposed, not built
      </li>
    </ul>
  );
}

/** A labelled box. `planned` switches it to the dashed treatment. */
function Box({
  x,
  y,
  w,
  h,
  label,
  sub,
  planned = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  planned?: boolean;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="2"
        fill={planned ? "none" : "var(--color-raised)"}
        stroke={planned ? DASH : SOLID}
        strokeWidth="1.2"
        strokeDasharray={planned ? "4 3" : undefined}
      />
      <text
        x={x + w / 2}
        y={sub ? y + h / 2 - 2 : y + h / 2 + 4}
        textAnchor="middle"
        fontSize="11"
        fontWeight="600"
        fill="var(--color-ink)"
        fontFamily="var(--font-display)"
      >
        {label}
      </text>
      {sub ? (
        <text
          x={x + w / 2}
          y={y + h / 2 + 12}
          textAnchor="middle"
          fontSize="9"
          fill="var(--color-muted)"
          fontFamily="var(--font-mono)"
        >
          {sub}
        </text>
      ) : null}
    </g>
  );
}

/**
 * How the proposed divisions sit around what exists: the research database and
 * the four models at the centre, surfaces above, governed compute below.
 */
export function EcosystemArchitecture() {
  return (
    <figure className="m-0">
      <div className="overflow-x-auto rounded-card border border-rule bg-paper p-4 md:p-6">
        <svg
          role="img"
          aria-label="Ecosystem concept. At the centre, the research database and the four trained models, which exist today. Above them, three reading surfaces: AMR Web, which exists, and AMR Studio and AMR Developer, which are proposed. Below them, AMR Compute and AMR Cloud, both proposed, feeding docking results back to the database. A review gate sits between every proposed part and anything shown to a reader. The same content follows as a list."
          viewBox="0 0 620 330"
          className="h-auto w-full min-w-[520px]"
        >
          {/* surfaces */}
          <Box x={20} y={20} w={170} h={46} label="AMR Web" sub="this website" />
          <Box x={215} y={20} w={170} h={46} label="AMR Studio" sub="desktop concept" planned />
          <Box x={410} y={20} w={190} h={46} label="AMR Developer" sub="APIs and SDKs" planned />

          {/* core */}
          <Box x={20} y={130} w={280} h={64} label="Research database" sub="medicines, records, studies" />
          <Box x={320} y={130} w={280} h={64} label="Four trained models" sub="one per species" />

          {/* compute */}
          <Box x={20} y={258} w={280} h={52} label="AMR Compute" sub="governed docking capacity" planned />
          <Box x={320} y={258} w={280} h={52} label="AMR Cloud" sub="secure services" planned />

          {/* review gate */}
          <rect x={20} y={206} width={580} height={30} rx="2" fill="var(--color-sunken)" stroke={DASH} strokeWidth="1.2" strokeDasharray="4 3" />
          <text x={310} y={225} textAnchor="middle" fontSize="10.5" fill="var(--color-ink-2)" fontFamily="var(--font-display)" fontWeight="600">
            Independent scientific review and owner approval
          </text>

          {/* connections: plain hairlines, no arrowheads implying delivery */}
          <g stroke={DASH} strokeWidth="1.1" fill="none">
            <path d="M105 130 L105 66" stroke={SOLID} />
            <path d="M300 130 L300 66" strokeDasharray="4 3" />
            <path d="M505 130 L505 66" strokeDasharray="4 3" />
            <path d="M160 258 L160 236" strokeDasharray="4 3" />
            <path d="M460 258 L460 236" strokeDasharray="4 3" />
            <path d="M160 206 L160 194" strokeDasharray="4 3" />
            <path d="M460 206 L460 194" strokeDasharray="4 3" />
          </g>
        </svg>
      </div>
      <figcaption className="mt-4 text-[13px] leading-relaxed text-ink-2">
        <p className="m-0">
          The research database, the four trained models and this website exist. Every other part is
          a proposal, and each would pass independent scientific review and owner approval before it
          could change anything a reader sees.
        </p>
        <ul className="m-0 mt-3 grid list-disc gap-1 pl-5 text-[12.5px] text-muted">
          <li>Reading surfaces: AMR Web (exists), AMR Studio (proposed), AMR Developer (proposed).</li>
          <li>Core: the research database and the four trained models, both in use today.</li>
          <li>Compute: AMR Compute and AMR Cloud, both proposed, would return docking results to the database.</li>
        </ul>
      </figcaption>
      <Legend />
    </figure>
  );
}

/**
 * Today's CPU docking beside the GPU-capable direction, with the evaluation
 * each alternative would have to pass. No engine is named as chosen and no
 * speed or cost appears, because none is measured.
 */
export function ComputeArchitecture() {
  return (
    <figure className="m-0">
      <div className="overflow-x-auto rounded-card border border-rule bg-paper p-4 md:p-6">
        <svg
          role="img"
          aria-label="Compute concept. Today: a queue of docking jobs, AutoDock Vina 1.2.5 on CPU workers, results stored with their provenance. Proposed: GPU-capable engines and cloud capacity, which would have to pass an evaluation of scientific validity, software maturity, licensing, reproducibility and preservation of historical results before any migration. Nothing is installed or benchmarked. The same content follows as a list."
          viewBox="0 0 620 300"
          className="h-auto w-full min-w-[520px]"
        >
          <text x={20} y={16} fontSize="10" fill="var(--color-muted)" fontFamily="var(--font-mono)" letterSpacing="1">
            TODAY
          </text>
          <Box x={20} y={28} w={150} h={50} label="Job queue" sub="medicines x targets" />
          <Box x={200} y={28} w={190} h={50} label="AutoDock Vina 1.2.5" sub="CPU workers" />
          <Box x={420} y={28} w={180} h={50} label="Stored results" sub="with provenance" />
          <g stroke={SOLID} strokeWidth="1.2" fill="none">
            <path d="M170 53 L200 53" />
            <path d="M390 53 L420 53" />
          </g>

          <text x={20} y={120} fontSize="10" fill="var(--color-muted)" fontFamily="var(--font-mono)" letterSpacing="1">
            PROPOSED, NOT BUILT
          </text>
          <Box x={20} y={132} w={150} h={50} label="GPU-capable engine" sub="candidates only" planned />
          <Box x={200} y={132} w={190} h={50} label="Managed capacity" sub="local or cloud" planned />
          <Box x={420} y={132} w={180} h={50} label="Same stored results" sub="format preserved" planned />
          <g stroke={DASH} strokeWidth="1.1" strokeDasharray="4 3" fill="none">
            <path d="M170 157 L200 157" />
            <path d="M390 157 L420 157" />
          </g>

          {/* the gate every candidate has to pass; open circle, never a tick */}
          <rect x={20} y={212} width={580} height={64} rx="2" fill="var(--color-sunken)" stroke={DASH} strokeWidth="1.2" strokeDasharray="4 3" />
          <circle cx={44} cy={244} r="6" fill="none" stroke={DASH} strokeWidth="1.4" />
          <text x={62} y={238} fontSize="11" fontWeight="600" fill="var(--color-ink)" fontFamily="var(--font-display)">
            Evaluation required before any migration
          </text>
          <text x={62} y={254} fontSize="10" fill="var(--color-ink-2)" fontFamily="var(--font-body)">
            Scientific validity · software maturity · licensing · infrastructure fit · cost
          </text>
          <text x={62} y={268} fontSize="10" fill="var(--color-ink-2)" fontFamily="var(--font-body)">
            Reproducibility · preservation of existing results · independent review
          </text>
        </svg>
      </div>
      <figcaption className="mt-4 text-[13px] leading-relaxed text-ink-2">
        <p className="m-0">
          Docking runs today on AutoDock Vina 1.2.5 on CPU workers, and its results are stored with
          their provenance. A GPU-capable engine is a direction, not a decision: none is installed,
          none is benchmarked, and a faster engine would not be a more correct one.
        </p>
        <ul className="m-0 mt-3 grid list-disc gap-1 pl-5 text-[12.5px] text-muted">
          <li>Today: job queue, AutoDock Vina 1.2.5 on CPU, stored results with provenance.</li>
          <li>Proposed: GPU-capable engines, managed local or cloud capacity, the same result format.</li>
          <li>
            Any candidate would first have to satisfy scientific validity, software maturity,
            licensing, infrastructure fit, cost, reproducibility, preservation of existing results
            and independent review.
          </li>
        </ul>
      </figcaption>
      <Legend />
    </figure>
  );
}

/** The five stages, as a rail: prototype today, institutional platform last. */
export function TransitionRail() {
  const stages = [
    { label: "Research prototype", note: "exists", planned: false },
    { label: "Explainable platform", note: "in development", planned: false },
    { label: "Standalone software", note: "proposed", planned: true },
    { label: "Connected cloud", note: "proposed", planned: true },
    { label: "Institutional platform", note: "proposed", planned: true },
  ];
  return (
    <figure className="m-0">
      <div className="overflow-x-auto rounded-card border border-rule bg-paper p-4 md:p-6">
        <svg
          role="img"
          aria-label="Five stages in order: research prototype, which exists; explainable platform, in development; then standalone software, connected cloud and institutional platform, all proposed. The order is a sequence, not a schedule: no dates are attached. The same content follows as a list."
          viewBox="0 0 620 120"
          className="h-auto w-full min-w-[520px]"
        >
          <line x1="30" y1="60" x2="590" y2="60" stroke={DASH} strokeWidth="1.1" strokeDasharray="4 3" />
          {stages.map((stage, i) => {
            const x = 30 + i * 140;
            return (
              <g key={stage.label}>
                <circle
                  cx={x}
                  cy={60}
                  r="7"
                  fill={stage.planned ? "none" : "var(--color-ink)"}
                  stroke={stage.planned ? DASH : SOLID}
                  strokeWidth="1.4"
                />
                <text x={x} y={38} textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"} fontSize="11" fontWeight="600" fill="var(--color-ink)" fontFamily="var(--font-display)">
                  {stage.label}
                </text>
                <text x={x} y={84} textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"} fontSize="9.5" fill="var(--color-muted)" fontFamily="var(--font-mono)">
                  {stage.note}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-4 text-[13px] leading-relaxed text-ink-2">
        An order of work, not a schedule. No date is attached to any stage, because none is decided.
        <ol className="m-0 mt-3 grid list-decimal gap-1 pl-5 text-[12.5px] text-muted">
          {stages.map((stage) => (
            <li key={stage.label}>
              {stage.label} — {stage.note}
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
