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
    <li className="amr-source flex flex-col gap-2 bg-raised p-5">
      <div className="amr-glyph-slot mb-1 flex h-14 items-center rounded-control bg-paper px-3">
        <StageGlyph stage={glyph} />
      </div>
      <span className="flex items-center gap-2 font-display text-[16px] font-semibold text-ink">
        <EvidenceIcon kind={kind} size={11} />
        {name}
      </span>
      <span className="text-[13px] leading-snug text-ink-2">{role}</span>
      <span className="mt-auto pt-2 font-display text-[24px] font-semibold tabular-nums leading-none tracking-[-0.025em] text-ink">{figure}</span>
      <span className="text-[12px] leading-snug text-muted">{unit}</span>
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
    <li className="amr-journey-step relative flex flex-col gap-3 bg-raised p-5" style={{ ["--i" as string]: i }}>
      <div className="amr-glyph-slot flex h-12 items-center">
        <StageGlyph stage={glyph} />
      </div>
      <span className={`font-display text-[clamp(26px,2.8vw,36px)] font-semibold tabular-nums leading-none tracking-[-0.03em] ${accent ? "text-computational" : "text-ink"}`}>
        {value}
      </span>
      <span className="text-[13px] leading-snug text-ink-2">{text}</span>
      {i < 3 ? (
        <span aria-hidden="true" className="amr-journey-arrow absolute right-4 top-5 hidden font-mono text-[16px] text-accent lg:block">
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
    <div className="flex flex-col rounded-card border border-rule bg-raised p-5 md:p-6">
      <p className="m-0 flex items-center gap-2 font-display text-[17px] font-semibold text-ink">
        <EvidenceIcon kind={kind} />
        {term}
      </p>
      <p className="m-0 mt-3 text-[14px] leading-relaxed text-ink">
        <span className="font-semibold">Means:</span> {means}
      </p>
      <p className="m-0 mt-2 text-[14px] leading-relaxed text-ink">
        <span className="font-semibold">Does not mean:</span> {not}
      </p>
      <p className="m-0 mt-auto border-t border-rule-soft pt-3 text-[13px] leading-relaxed text-ink-2 [margin-top:0.9rem]">
        {how}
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
    <div className="bg-raised p-5">
      <dt className="flex items-center gap-2 font-display text-[16px] font-semibold text-ink">
        {kind ? <EvidenceIcon kind={kind} /> : <span className="font-display text-[18px] leading-none">{glyph}</span>}
        {term}
      </dt>
      <dd className="m-0 mt-2 text-[14px] leading-relaxed text-ink-2">{children}</dd>
    </div>
  );
}
