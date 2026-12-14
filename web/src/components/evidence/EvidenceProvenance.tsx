/**
 * Where a statement came from. A source with a link is a link; a source
 * without one is named and said to have no page to open, so nothing looks
 * linked that is not.
 */
export function EvidenceProvenance({
  sources,
  retrieved,
}: {
  sources: { name: string; href: string | null }[];
  retrieved?: string | null;
}) {
  return (
    <aside aria-label="Sources" className="border-t border-rule-soft pt-3 text-[12px] leading-relaxed text-muted">
      <p className="m-0 font-mono text-[10px] uppercase tracking-[0.14em]">Sources</p>
      <ul className="m-0 mt-1.5 flex list-none flex-wrap gap-x-5 gap-y-1 p-0">
        {sources.map((s) => (
          <li key={s.name}>
            {s.href ? (
              <a href={s.href} target="_blank" rel="noreferrer">
                {s.name} ↗
              </a>
            ) : (
              <span>{s.name}</span>
            )}
          </li>
        ))}
      </ul>
      {retrieved ? <p className="m-0 mt-1.5">Retrieved {retrieved}.</p> : null}
    </aside>
  );
}
