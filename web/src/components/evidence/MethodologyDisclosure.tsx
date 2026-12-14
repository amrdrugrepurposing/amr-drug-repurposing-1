import Link from "next/link";
import type { ReactNode } from "react";

/**
 * A folded "how this was produced" note that belongs to a section and links to
 * the methodology page. Keeps method one click away without crowding the
 * evidence it describes.
 */
export function MethodologyDisclosure({
  summary,
  anchor,
  children,
}: {
  summary: string;
  anchor?: string;
  children: ReactNode;
}) {
  return (
    <details className="amr-record rounded-card border border-rule bg-paper">
      <summary className="cursor-pointer px-4 py-3 font-display text-[13.5px] font-semibold text-ink">{summary}</summary>
      <div className="border-t border-rule-soft px-4 py-3 text-[13px] leading-relaxed text-ink-2">
        {children}
        <p className="m-0 mt-3 text-[12px]">
          <Link href={`/methodology${anchor ? `#${anchor}` : ""}`}>Read the full methodology</Link>
        </p>
      </div>
    </details>
  );
}
