import { OrganismCell } from "@/components/story/diagrams";
import type { PathogenKey } from "@/lib/types";

/**
 * A docking score placed on a short kcal/mol scale (0 to -12, more negative is
 * a better fit), with this project's screening target marked. A picture of a
 * computer estimate: nothing here was measured.
 */
export function DockingRuler({
  score,
  target,
  pathogen,
  pathogenLabel,
  targetName,
  href,
}: {
  score: number;
  target: number;
  pathogen: PathogenKey;
  pathogenLabel: string;
  targetName: string;
  href: string | null;
}) {
  const MIN = -12;
  const pos = (v: number) => `${Math.max(0, Math.min(1, v / MIN)) * 100}%`;
  const meets = score <= target;
  return (
    <div role="group" aria-label={`${targetName}, ${pathogenLabel}: docking score ${score.toFixed(1)} kilocalories per mole`}>
      <p className="m-0 flex items-center gap-2 text-[13px] leading-snug text-ink-2">
        <OrganismCell pathogen={pathogen} size={22} />
        <span>
          {href ? (
            <a href={href} target="_blank" rel="noreferrer">
              {targetName} ↗
            </a>
          ) : (
            targetName
          )}{" "}
          <span className="text-muted">({pathogenLabel})</span>
        </span>
      </p>
      <p className="m-0 mt-2 font-mono text-[22px] tabular-nums leading-none" style={{ color: meets ? "var(--color-computational)" : "var(--color-ink)" }}>
        {score.toFixed(1)} <span className="text-[12px] text-muted">kcal/mol</span>
      </p>
      <div aria-hidden="true" className="relative mt-5 h-[10px]">
        <span className="absolute inset-x-0 top-1/2 block h-px bg-rule-strong" />
        <span className="absolute -top-[5px] block h-5 w-px bg-accent" style={{ left: pos(target) }} />
        <span className="absolute -top-[18px] -translate-x-1/2 font-mono text-[9.5px] text-accent" style={{ left: pos(target) }}>
          {target.toFixed(1)}
        </span>
        <span
          className="amr-dock-marker absolute top-1/2 block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2"
          style={{
            left: pos(score),
            borderColor: "var(--color-computational)",
            background: meets ? "var(--color-computational)" : "var(--color-raised)",
          }}
        />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[9.5px] text-muted">
        <span>0</span>
        <span>better fit →</span>
        <span>{MIN}</span>
      </div>
    </div>
  );
}

/** What a docking score is, stated once above the scores. */
export function DockingExplainer({ target }: { target: number }) {
  return (
    <p className="m-0 max-w-[68ch] text-[13px] leading-relaxed text-ink-2">
      Docking asks software to fit the medicine into the pocket of one solved protein and estimates the energy of the
      best fit, in kcal/mol. The method is AutoDock Vina 1.2.5, one protein per organism. This project&rsquo;s screening
      target is {target.toFixed(1)} kcal/mol, its own mark and not a universal cutoff. A docking score is a structural
      hypothesis. It does not show that the medicine binds, that it acts on this protein, or that it works in a patient.
    </p>
  );
}
