import { EvidenceIcon } from "@/components/investigate/icons";
import { StageGlyph } from "@/components/story/Pipeline";

export function Source({
  name,
  role,
  figure,
  unit,
  kind,
  glyph,
}: {
  name: string;
  role: string;
  figure: string;
  unit: string;
  kind: "experimental" | "computational" | "clinical";
  glyph: number;
}) {
  return (
    <li className="amr-index grid items-center gap-x-10 gap-y-4 border-b border-rule py-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex items-center gap-5">
        <span className="amr-glyph-slot hidden w-20 shrink-0 sm:block">
          <StageGlyph stage={glyph} />
        </span>
        <h3 className="amr-index-name amr-display-3 m-0 text-balance text-ink">{name}</h3>
      </div>
      <p className="m-0 flex max-w-[40ch] items-start gap-2.5 text-[15px] leading-relaxed text-ink-2">
        <span className="mt-1.5">
          <EvidenceIcon kind={kind} size={11} />
        </span>
        {role}
      </p>
      <p className="m-0">
        <span className="amr-display-4 block tabular-nums text-ink">{figure}</span>
        <span className="mt-1 block text-[14px] leading-snug text-muted">{unit}</span>
      </p>
    </li>
  );
}

export function Phase({ name, note, children }: { name: string; note: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card border border-rule bg-raised p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-rule-soft pb-3">
        <h3 className="m-0 font-display text-[18px] font-semibold text-ink">{name}</h3>
        <p className="m-0 text-[13px] text-muted">{note}</p>
      </div>
      <ol className="m-0 mt-4 grid list-none gap-x-6 gap-y-5 p-0 md:grid-cols-2">{children}</ol>
    </section>
  );
}

export function Step({ n: num, title, chip, children }: { n: string; title: string; chip?: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-accent bg-paper font-mono text-[12px] text-accent">
        {num}
      </span>
      <div className="pt-1">
        <h4 className="m-0 font-display text-[16px] font-semibold leading-snug text-ink">{title}</h4>
        {chip ? (
          <p className="m-0 mt-1.5 inline-block rounded-full bg-sunken px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-ink">
            {chip}
          </p>
        ) : null}
        <p className="m-0 mt-1.5 text-[14px] leading-relaxed text-ink-2">{children}</p>
      </div>
    </li>
  );
}

export function Journey({
  i,
  value,
  text,
  glyph,
  accent = false,
}: {
  i: number;
  value: string;
  text: string;
  glyph: number;
  accent?: boolean;
}) {
  return (
    <li className="amr-journey-step relative flex flex-col gap-3 border-t border-ink pt-5" style={{ ["--i" as string]: i }}>
      <div className="amr-glyph-slot flex h-12 items-center">
        <StageGlyph stage={glyph} />
      </div>
      <span className={`amr-display-2 tabular-nums ${accent ? "text-computational" : "text-ink"}`}>
        {value}
      </span>
      <span className="max-w-[26ch] text-[15px] leading-snug text-ink-2">{text}</span>
      {i < 3 ? (
        <span aria-hidden="true" className="amr-journey-arrow absolute right-0 top-8 hidden font-mono text-[16px] text-accent lg:block">
          →
        </span>
      ) : null}
    </li>
  );
}

export function Reading({
  kind,
  term,
  means,
  not,
  how,
}: {
  kind: "computational" | "clinical" | "experimental";
  term: string;
  means: string;
  not: string;
  how: string;
}) {
  return (
    <div className="grid gap-x-10 gap-y-5 border-b border-rule py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <h3 className="amr-display-4 m-0 flex items-baseline gap-2.5 text-ink">
          <EvidenceIcon kind={kind} />
          <span>{term}</span>
        </h3>
        <p className="m-0 mt-3 max-w-[42ch] text-[14px] leading-relaxed text-muted">{how}</p>
      </div>
      <p className="m-0 text-[16px] leading-relaxed text-ink">
        <span className="mb-1 block font-display text-[15px] font-semibold">Means</span>
        {means}
      </p>
      <p className="m-0 text-[16px] leading-relaxed text-ink">
        <span className="mb-1 block font-display text-[15px] font-semibold text-accent">Does not mean</span>
        {not}
      </p>
    </div>
  );
}

export function State({
  kind,
  term,
  glyph,
  children,
}: {
  kind?: "none" | "unchecked";
  term: string;
  glyph?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-ink pt-4">
      <dt className="flex items-center gap-2.5 font-display text-[19px] font-semibold tracking-[-0.01em] text-ink">
        {kind ? <EvidenceIcon kind={kind} /> : <span className="font-display text-[18px] leading-none">{glyph}</span>}
        {term}
      </dt>
      <dd className="m-0 mt-2 text-[15px] leading-relaxed text-ink-2">{children}</dd>
    </div>
  );
}
