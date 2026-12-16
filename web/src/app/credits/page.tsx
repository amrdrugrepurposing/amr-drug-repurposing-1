import type { Metadata } from "next";
import Link from "next/link";

import { ChapterMarker } from "@/components/evidence/PageSection";
import { Page } from "@/components/primitives";
import { InkCard, MarkDisc } from "@/components/story/InkCard";
import { Reveal } from "@/components/story/Reveal";
import {
  CONTRIBUTORS,
  DISCIPLINES,
  FOUNDERS,
  FOUNDERS_WORK,
  JOURNEY,
  LEAD,
  RECOGNITION,
  RESOURCES,
  STACK,
  type Person,
} from "@/lib/credits";

export const metadata: Metadata = {
  title: "Behind the Research · AMR Drug Repurposing",
  description:
    "The people, public scientific resources and open-source software behind AMR Drug Repurposing, and the path the project took.",
  openGraph: {
    title: "Behind the Research · AMR Drug Repurposing",
    description: "Science is never built alone: the people, sources and software behind the project.",
  },
};

const CHAPTERS = 7;

/**
 * Credits and acknowledgements, set as a film's end credits: an ink title
 * card opens and closes the page, and the people roll in the middle, role
 * above name. Every statement comes from `lib/credits.ts`, where each one is
 * sourced. A static page: it reads no database.
 */
export default function Credits() {
  return (
    <Page>
      {/* --- Title card ---------------------------------------------------- */}
      <InkCard kicker="Behind the research" figure={<Convergence />}>
        <h1 className="m-0 mt-6 max-w-[12ch] text-balance font-display text-[clamp(42px,6.2vw,88px)] font-semibold leading-[0.96] tracking-[-0.04em]">
          Science is never built <span className="amr-ink-ochre">alone.</span>
        </h1>
        <p className="m-0 mt-7 max-w-[48ch] text-pretty text-[16px] leading-relaxed text-paper/75 md:text-[17px]">
          Every dataset, line of code, research question and design decision here is someone&rsquo;s
          work. These are the people, the public scientific resources and the open-source software
          the platform stands on.
        </p>
      </InkCard>

      {/* --- 01 People: the credits roll ------------------------------------ */}
      <Chapter n={1} label="The people" title="The people behind AMR.">
        <div className="text-center">
          <RollRole>Co-founders · Research</RollRole>
          <div className="mt-4 grid gap-8 md:mt-6 md:grid-cols-2 md:gap-6">
            {FOUNDERS.map((p, i) => (
              <div key={p.name} className="amr-stagger" style={{ ["--d" as string]: i }}>
                <RollName size="xl" d={i}>
                  {p.name}
                </RollName>
                {p.study ? <Study text={p.study} /> : null}
              </div>
            ))}
          </div>
          <p className="amr-stagger mx-auto mt-8 max-w-[54ch] text-pretty text-[16px] leading-relaxed text-ink-2" style={{ ["--d" as string]: 2 }}>
            {FOUNDERS_WORK}
          </p>

          <RollRule />

          <div className="amr-stagger" style={{ ["--d" as string]: 3 }}>
            <RollRole>{LEAD.role}</RollRole>
            <RollName size="lg" d={3}>
              {LEAD.name}
            </RollName>
            <p className="mx-auto mb-0 mt-6 max-w-[58ch] text-pretty text-[16px] leading-relaxed text-ink-2">{LEAD.work}</p>
            {LEAD.study ? <Study text={LEAD.study} /> : null}
            <PersonLinks person={LEAD} />
          </div>

          <RollRule />

          {CONTRIBUTORS.map((p, i) => (
            <div key={p.name} className="amr-stagger" style={{ ["--d" as string]: 4 + i }}>
              <RollRole>{p.role}</RollRole>
              <RollName size="md" d={4 + i}>
                {p.name}
              </RollName>
              <PersonLinks person={p} />
            </div>
          ))}
        </div>
      </Chapter>

      {/* --- 02 Disciplines -------------------------------------------------- */}
      <Chapter n={2} label="The disciplines" title="Three disciplines. One shared purpose.">
        <Braid />
        <ol className="m-0 grid list-none gap-10 p-0 md:grid-cols-3 md:gap-0">
          {DISCIPLINES.map((d, i) => (
            <li
              key={d.key}
              className={`amr-stagger md:px-8 ${i === 0 ? "md:pl-0" : "md:border-l md:border-rule"} ${i === 2 ? "md:pr-0" : ""}`}
              style={{ ["--d" as string]: i }}
            >
              <h3 className="m-0 font-display text-[28px] font-semibold tracking-[-0.025em] text-ink">{d.name}</h3>
              <p className="m-0 mt-2 max-w-[32ch] text-[15px] leading-relaxed text-ink-2">{d.line}</p>
              <ul className="m-0 mt-5 list-none p-0">
                {d.work.map((w) => (
                  <li key={w} className="flex gap-3 py-1.5 text-[14px] leading-snug text-ink-2">
                    <span aria-hidden="true" className="mt-[0.6em] h-px w-3 shrink-0 bg-accent" />
                    {w}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <Note>
          Careful engineering and design make the results easier to read. They do not validate them:
          every result on this site is computational, and none has been tested in a laboratory or a
          patient by this project.
        </Note>
      </Chapter>

      {/* --- 03 Studio ------------------------------------------------------- */}
      <Chapter n={3} label="The studio" title="Built with intention. Engineered with care.">
        <div className="amr-stagger grid gap-8 border-y border-rule py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:items-end md:gap-14 md:py-14">
          <div>
            <p className="m-0 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Designed and engineered by</p>
            <p className="m-0 mt-4 font-display text-[clamp(44px,7vw,96px)] font-semibold leading-[0.9] tracking-[0.02em] text-ink">
              SNOWBROS
            </p>
          </div>
          <div>
            <p className="m-0 max-w-[52ch] text-[16px] leading-relaxed text-ink-2">
              The independent software studio founded by the technical lead. It built the software:
              the architecture, the research pipeline and models, batch docking, the database, the
              interface and its art direction, and the testing behind them. The research belongs to the
              whole team.
            </p>
            <a
              href="https://snowbros.me"
              target="_blank"
              rel="noreferrer"
              className="amr-cred-link mt-5 inline-flex min-h-11 items-center gap-2 font-display text-[15px] font-semibold text-ink"
            >
              Explore SNOWBROS <span aria-hidden="true" className="text-accent">↗</span>
            </a>
          </div>
        </div>
      </Chapter>

      {/* --- 04 Recognition -------------------------------------------------- */}
      <Chapter n={4} label="Academic context" title="Where the work was done, and how it was received.">
        <dl className="m-0 border-t border-rule">
          <Row d={0} kind="Academic context" name="Ganpat University" note="The project was carried out for the university's pharmacy college. The team studies there." />
          {RECOGNITION.map((r, i) => (
            <Row key={r.what} d={i + 1} kind="Recognition" name={`${r.what} · ${r.where}`} note={r.note} />
          ))}
        </dl>
        <Note>
          Academic context is not endorsement. No institution named here has sponsored, partnered in
          or approved the results this site shows.
        </Note>
      </Chapter>

      {/* --- 05 Knowledge: an index of sources -------------------------------- */}
      <Chapter n={5} label="Public knowledge" title="The scientific knowledge we build upon.">
        <ol className="m-0 list-none border-t border-ink p-0">
          {RESOURCES.flatMap((g) => g.items.map((r) => ({ ...r, group: g.group }))).map((r, i) => (
            <li
              key={r.name}
              className="amr-stagger grid gap-x-10 gap-y-2 border-b border-rule py-6 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)_auto] md:items-baseline"
              style={{ ["--d" as string]: Math.min(i, 5) }}
            >
              <div>
                <p className="m-0 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">{r.group}</p>
                <h3 className="m-0 mt-1.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">{r.name}</h3>
                <p className="m-0 mt-0.5 text-[13px] text-muted">{r.by}</p>
              </div>
              <div className="md:pt-5">
                <p className="m-0 max-w-[60ch] text-[15px] leading-relaxed text-ink-2">{r.role}</p>
                {r.terms ? <p className="m-0 mt-2 font-mono text-[11px] leading-relaxed text-muted">{r.terms}</p> : null}
              </div>
              <a
                href={r.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`${r.name}, official site`}
                className="amr-cred-link inline-flex min-h-11 items-center gap-1.5 justify-self-start font-mono text-[12px] text-ink md:pt-5"
              >
                Visit <span aria-hidden="true" className="text-accent">↗</span>
              </a>
            </li>
          ))}
        </ol>
        <Note>
          These resources are public. Using them implies no endorsement by the organisations that
          publish them, and none of them has reviewed this project&rsquo;s results.
        </Note>
      </Chapter>

      {/* --- 06 Software: a spec sheet ---------------------------------------- */}
      <Chapter n={6} label="Open source" title="The software underneath.">
        <ul className="m-0 grid list-none grid-cols-1 border-l border-t border-rule p-0 sm:grid-cols-2 lg:grid-cols-3">
          {STACK.flatMap((g) => g.items.map((t) => ({ ...t, group: g.group }))).map((t, i) => (
            <li
              key={t.name}
              className="amr-stagger flex min-h-[132px] flex-col border-b border-r border-rule p-5 md:p-6"
              style={{ ["--d" as string]: Math.min(i, 8) }}
            >
              <p className="m-0 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">{t.group}</p>
              <a
                href={t.href}
                target="_blank"
                rel="noreferrer"
                className="amr-cred-link mt-2 self-start font-display text-[19px] font-semibold tracking-[-0.015em] text-ink"
              >
                {t.name}
              </a>
              <p className="m-0 mt-1 text-[14px] leading-snug text-ink-2">{t.use}</p>
              <p className="m-0 mt-auto pt-4 font-mono text-[11px] text-muted">{t.licence}</p>
            </li>
          ))}
        </ul>
        <Note>
          Named with thanks to their authors and maintainers. Naming a tool or service implies no
          partnership with its maker.
        </Note>
      </Chapter>

      {/* --- 07 Journey ------------------------------------------------------ */}
      <Chapter n={7} label="The journey" title="How it came together.">
        <ol className="amr-journey m-0 list-none p-0">
          {JOURNEY.map((j) => (
            <li
              key={j.n}
              data-status={j.status}
              className="amr-journey-row grid grid-cols-[28px_minmax(0,1fr)] gap-x-5 pb-9 last:pb-0 md:grid-cols-[150px_28px_minmax(0,1fr)] md:gap-x-6"
            >
              <p className="m-0 hidden pt-0.5 text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted md:block">{j.when}</p>
              <span aria-hidden="true" className="amr-journey-node" />
              <div>
                <p className="m-0 font-mono text-[11px] tabular-nums text-accent">
                  {j.n}
                  <span className="ml-3 text-muted md:hidden">{j.when}</span>
                </p>
                <h3 className="m-0 mt-1 font-display text-[22px] font-semibold tracking-[-0.015em] text-ink">
                  {j.title}
                  {j.status === "planned" ? (
                    <span className="ml-3 inline-block translate-y-[-3px] rounded-tag border border-dashed border-rule-strong px-2 py-0.5 align-middle font-mono text-[10.5px] font-normal uppercase tracking-[0.12em] text-muted">
                      Planned
                    </span>
                  ) : null}
                </h3>
                <p className="m-0 mt-2 max-w-[62ch] text-[15px] leading-relaxed text-ink-2">{j.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Chapter>

      {/* --- Closing title card ------------------------------------------------ */}
      <Reveal className="amr-cred-close amr-ink-card relative mt-24 grid items-center gap-10 overflow-hidden rounded-feature bg-ink px-6 py-14 text-paper md:mt-32 md:grid-cols-[auto_minmax(0,1fr)] md:gap-16 md:px-12 md:py-20 lg:px-16">
        <Signature />
        <div className="amr-cred-close-text relative">
          <h2 className="m-0 max-w-[20ch] text-balance font-display text-[clamp(30px,4vw,54px)] font-semibold leading-[1.02] tracking-[-0.035em]">
            Built by people. Grounded in evidence. <span className="amr-ink-ochre">Driven by questions.</span>
          </h2>
          <p className="m-0 mt-6 max-w-[54ch] text-[16px] leading-relaxed text-paper/75">
            AMR Drug Repurposing is an ongoing research and engineering effort. Every improvement is
            meant to make scientific information more accessible, more transparent and more carefully
            presented.
          </p>
          <nav aria-label="Continue reading" className="mt-9 flex flex-wrap gap-3">
            {[
              { href: "/", label: "Overview" },
              { href: "/methodology", label: "Methodology" },
              { href: "/future", label: "Future Vision" },
            ].map((l) => (
              <Link key={l.href} href={l.href} className="amr-ink-pill">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </Reveal>
    </Page>
  );
}

function Chapter({ n, label, title, children }: { n: number; label: string; title: string; children: React.ReactNode }) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <section aria-labelledby={`${id}-h`} className="mt-24 md:mt-32">
      {/* Reveal marks the chapter when it scrolls in; the stylesheet then
          draws its marker rule, lifts its title and staggers its parts. */}
      <Reveal className="amr-chap">
        <ChapterMarker n={n} of={CHAPTERS} label={label} />
        <h2 id={`${id}-h`} className="amr-chap-title m-0 max-w-[24ch] text-balance font-display text-[clamp(28px,3.6vw,46px)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
          {title}
        </h2>
        <div className="mt-12">{children}</div>
      </Reveal>
    </section>
  );
}

function RollRole({ children }: { children: React.ReactNode }) {
  return <p className="m-0 font-mono text-[11px] uppercase tracking-[0.2em] text-accent">{children}</p>;
}

/** A name in the roll. It rises out of a mask when its chapter arrives. */
function RollName({ children, size, d }: { children: string; size: "xl" | "lg" | "md"; d: number }) {
  const cls = {
    xl: "text-[clamp(40px,6vw,80px)] tracking-[-0.045em]",
    lg: "text-[clamp(36px,5vw,64px)] tracking-[-0.04em]",
    md: "text-[clamp(28px,3.4vw,40px)] tracking-[-0.03em]",
  }[size];
  return (
    <h3 className={`m-0 mt-3 font-display font-semibold leading-[1.05] text-ink ${cls}`}>
      <span className="amr-roll-mask">
        <span style={{ ["--d" as string]: d }}>{children}</span>
      </span>
    </h3>
  );
}

function Study({ text }: { text: string }) {
  return <p className="mx-auto mb-0 mt-3 max-w-[44ch] font-mono text-[11.5px] leading-relaxed text-muted">{text}</p>;
}

function RollRule() {
  return (
    <div aria-hidden="true" className="my-14 flex items-center justify-center gap-3 md:my-16">
      <span className="h-px w-12 bg-rule-strong" />
      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
      <span className="h-px w-12 bg-rule-strong" />
    </div>
  );
}

function PersonLinks({ person }: { person: Person }) {
  if (!person.links?.length) return null;
  return (
    <p className="m-0 mt-3 flex flex-wrap justify-center gap-x-6">
      {person.links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          target="_blank"
          rel="noreferrer"
          aria-label={`${person.name} on ${l.label}`}
          className="amr-cred-link inline-flex min-h-11 items-center gap-1.5 font-mono text-[12px] text-ink-2"
        >
          {l.label} <span aria-hidden="true" className="text-accent">↗</span>
        </a>
      ))}
    </p>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="m-0 mt-8 max-w-[72ch] text-[13px] leading-relaxed text-muted">{children}</p>;
}

function Row({ kind, name, note, d }: { kind: string; name: string; note: string; d: number }) {
  return (
    <div className="amr-stagger grid gap-x-8 gap-y-1 border-b border-rule py-5 md:grid-cols-[200px_minmax(0,1fr)]" style={{ ["--d" as string]: d }}>
      <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted md:pt-1.5">{kind}</dt>
      <dd className="m-0">
        <span className="block font-display text-[19px] font-semibold tracking-[-0.01em] text-ink">{name}</span>
        <span className="mt-1 block text-[14px] leading-relaxed text-ink-2">{note}</span>
      </dd>
    </div>
  );
}

/**
 * Four kinds of contribution drawn as fine lines that meet in the project's
 * mark. A drawing of the idea on this page, not a diagram of any data.
 */
function Convergence() {
  const SOURCES = ["Research", "Engineering", "Design", "Public data"];
  return (
    <figure className="relative m-0">
      <svg
        viewBox="-48 0 568 320"
        className="amr-converge block h-auto w-full"
        role="img"
        aria-label="Research, engineering, design and public data drawn as four lines that meet in the project's mark. An illustration, not data."
      >
        {[36, 54, 74].map((r, i) => (
          <circle
            key={r}
            className="amr-converge-ring"
            cx="436"
            cy="160"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.24 - i * 0.07}
            strokeWidth="1"
            style={{ ["--i" as string]: i }}
          />
        ))}
        {SOURCES.map((label, i) => {
          const y = 40 + i * 80;
          return (
            <g key={label} style={{ ["--i" as string]: i }}>
              <path
                d={`M118 ${y} C250 ${y} 300 160 400 160`}
                pathLength={1}
                fill="none"
                stroke={i === 0 ? "var(--ink-ochre)" : "currentColor"}
                strokeOpacity={i === 0 ? 1 : 0.45}
                strokeWidth="1.25"
              />
              <circle className="amr-converge-dot" cx="108" cy={y} r="4" fill="var(--color-ink)" stroke="currentColor" strokeWidth="1.25" />
              <text className="amr-converge-label" x="94" y={y + 5} textAnchor="end" fontFamily="var(--font-mono)" fontSize="13" fill="currentColor" fillOpacity="0.7" letterSpacing="0.5">
                {label}
              </text>
            </g>
          );
        })}
        <MarkDisc className="amr-converge-mark" x={406} y={130} size={60} clip="amr-converge-clip" />
      </svg>
    </figure>
  );
}

/** Three strands that run apart, then as one ochre line: the disciplines meeting. */
function Braid() {
  return (
    <svg viewBox="0 0 1200 48" preserveAspectRatio="none" className="amr-braid mb-12 block h-12 w-full" aria-hidden="true">
      {[8, 24, 40].map((y, i) => (
        <path
          key={y}
          d={`M0 ${y} H520 C640 ${y} 680 24 800 24`}
          pathLength={1}
          fill="none"
          stroke="var(--color-ink)"
          strokeOpacity="0.4"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          style={{ ["--i" as string]: i }}
        />
      ))}
      <path d="M800 24 H1200" stroke="var(--color-accent)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** The closing signature: the mark inside fine rings that draw around it. */
function Signature() {
  return (
    <svg viewBox="0 0 200 200" className="amr-signature relative block h-auto w-[150px] md:w-[200px]" aria-hidden="true">
      {[64, 80, 96].map((r, i) => (
        <circle
          key={r}
          cx="100"
          cy="100"
          r={r}
          className="amr-sig-ring"
          fill="none"
          stroke={i === 1 ? "var(--ink-ochre)" : "currentColor"}
          strokeOpacity={i === 1 ? 1 : 0.25}
          strokeWidth="1"
          style={{ ["--i" as string]: i }}
        />
      ))}
      <MarkDisc className="amr-signature-mark" x={62} y={62} size={76} clip="amr-signature-clip" />
    </svg>
  );
}
