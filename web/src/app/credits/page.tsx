import type { Metadata } from "next";
import Link from "next/link";

import { ChapterMarker } from "@/components/evidence/PageSection";
import { Page } from "@/components/primitives";
import { InkCard } from "@/components/story/InkCard";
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
      <InkCard kicker="Behind the research" figure={<Stack />}>
        <h1 className="amr-display-1 m-0 mt-6 max-w-[12ch] text-balance">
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
        <RollRole>Co-founders · Research</RollRole>
        <div className="mt-6 grid gap-x-12 gap-y-14 md:grid-cols-2">
          {FOUNDERS.map((p, i) => (
            <div key={p.name} className="amr-person amr-stagger" style={{ ["--d" as string]: i }}>
              <Portrait person={p} tone="ink" lean={i === 0 ? -9 : 7} />
              <RollName size="xl" d={i}>
                {p.name}
              </RollName>
              {p.study ? <Study text={p.study} /> : null}
            </div>
          ))}
        </div>
        <p className="amr-stagger mb-0 mt-12 max-w-[46ch] text-pretty text-[clamp(18px,1.9vw,24px)] leading-relaxed text-ink" style={{ ["--d" as string]: 2 }}>
          {FOUNDERS_WORK}
        </p>

        <div
          className="amr-person amr-stagger mt-16 grid items-center gap-x-16 gap-y-8 border-t border-ink pt-12 md:mt-24 md:pt-16 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
          style={{ ["--d" as string]: 3 }}
        >
          <div className="lg:order-last">
            <Portrait person={LEAD} tone="ochre" lean={-14} />
          </div>
          <div>
            <RollRole>{LEAD.role}</RollRole>
            <RollName size="xl" d={3}>
              {LEAD.name}
            </RollName>
            <p className="m-0 mt-6 max-w-[56ch] text-pretty text-[17px] leading-relaxed text-ink-2">{LEAD.work}</p>
            {LEAD.study ? <Study text={LEAD.study} /> : null}
            <PersonLinks person={LEAD} />
          </div>
        </div>

        {CONTRIBUTORS.map((p, i) => (
          <div
            key={p.name}
            className="amr-person amr-stagger mt-16 grid items-center gap-x-10 gap-y-6 border-t border-rule pt-10 sm:grid-cols-[180px_minmax(0,1fr)]"
            style={{ ["--d" as string]: 4 + i }}
          >
            <Portrait person={p} tone="ink" lean={8} small />
            <div>
              <RollRole>{p.role}</RollRole>
              <RollName size="md" d={4 + i}>
                {p.name}
              </RollName>
              <PersonLinks person={p} />
            </div>
          </div>
        ))}
      </Chapter>

      {/* --- 02 Disciplines -------------------------------------------------- */}
      <Chapter n={2} label="The disciplines" title="Three disciplines. One shared purpose.">
        {/* One capsule in three parts across a desktop; three on a phone. */}
        <ol className="amr-dose m-0 grid list-none gap-x-0 gap-y-12 p-0 md:grid-cols-3">
          {DISCIPLINES.map((d, i) => (
            <li key={d.key} className="amr-stagger" style={{ ["--d" as string]: i }}>
              <h3 className="amr-dose-part amr-display-3 m-0">{d.name}</h3>
              <div className={`mt-8 ${i < 2 ? "md:pr-10" : ""}`}>
                <p className="m-0 max-w-[30ch] text-[19px] leading-snug text-ink">{d.line}</p>
                <ul className="m-0 mt-5 list-none p-0">
                  {d.work.map((w) => (
                    <li key={w} className="border-t border-rule py-3 text-[15px] leading-snug text-ink-2">
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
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
        <div className="amr-wordmark amr-stagger">
          <p className="m-0 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Designed and engineered by</p>
          <p className="amr-wordmark-text m-0 mt-3 font-display font-semibold text-ink">SNOWBROS</p>
        </div>
        <div className="amr-stagger mt-8 grid gap-x-16 gap-y-5 border-t border-ink pt-7 md:grid-cols-[minmax(0,1.6fr)_auto] md:items-end" style={{ ["--d" as string]: 1 }}>
          <p className="m-0 max-w-[64ch] text-[17px] leading-relaxed text-ink-2">
            The independent software studio founded by the technical lead. It built the software: the
            architecture, the research pipeline and models, batch docking, the database, the
            interface and its art direction, and the testing behind them. The research belongs to the
            whole team.
          </p>
          <a
            href="https://snowbros.me"
            target="_blank"
            rel="noreferrer"
            className="amr-cred-link inline-flex min-h-11 items-center gap-2 font-display text-[17px] font-semibold text-ink"
          >
            Explore SNOWBROS <span aria-hidden="true" className="text-accent">↗</span>
          </a>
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
              className="amr-index amr-stagger grid gap-x-12 gap-y-3 border-b border-rule py-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] md:items-end"
              style={{ ["--d" as string]: Math.min(i, 5) }}
            >
              <div>
                <p className="m-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{r.group}</p>
                <h3 className="amr-index-name amr-display-3 m-0 mt-2 text-ink">{r.name}</h3>
                <p className="m-0 mt-2 text-[14px] text-muted">{r.by}</p>
              </div>
              <div>
                <p className="m-0 max-w-[52ch] text-[15px] leading-relaxed text-ink-2">{r.role}</p>
                {r.terms ? <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-muted">{r.terms}</p> : null}
              </div>
              <a
                href={r.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`${r.name}, official site`}
                className="amr-cred-link inline-flex min-h-11 items-center gap-1.5 justify-self-start font-mono text-[12px] text-ink"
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
        <dl className="m-0 border-t border-ink">
          {STACK.map((g, i) => (
            <div
              key={g.group}
              className="amr-stagger grid gap-x-10 gap-y-4 border-b border-rule py-8 md:grid-cols-[180px_minmax(0,1fr)]"
              style={{ ["--d" as string]: i }}
            >
              <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted md:pt-2.5">{g.group}</dt>
              <dd className="m-0">
                <ul className="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-8 p-0 lg:grid-cols-3">
                  {g.items.map((t) => (
                    <li key={t.name}>
                      <a
                        href={t.href}
                        target="_blank"
                        rel="noreferrer"
                        className="amr-cred-link font-display text-[clamp(18px,2vw,27px)] font-semibold leading-tight tracking-[-0.025em] text-ink"
                      >
                        {t.name}
                      </a>
                      <span className="mt-1.5 block text-[13px] leading-snug text-ink-2">{t.use}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-muted">{t.licence}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
        <Note>
          Named with thanks to their authors and maintainers. Naming a tool or service implies no
          partnership with its maker.
        </Note>
      </Chapter>

      {/* --- 07 Journey ------------------------------------------------------ */}
      <Chapter n={7} label="The journey" title="How it came together.">
        <ol className="amr-path m-0 list-none p-0">
          {JOURNEY.map((j, i) => (
            <li key={j.n} data-status={j.status} className="amr-path-step" style={{ ["--i" as string]: i }}>
              <span aria-hidden="true" className="amr-path-node">
                <svg viewBox="0 0 60 60" width="44" height="44">
                  <g strokeWidth="2.6" fill="none">
                    <path d="M30 18h14a12 12 0 0 1 0 24H30Z" />
                    <rect x="4" y="18" width="52" height="24" rx="12" />
                    <path d="M30 18v24" />
                  </g>
                </svg>
              </span>
              <div>
                <p className="m-0 font-mono text-[11px] tabular-nums text-muted">{j.when}</p>
                <h3 className="m-0 mt-2 text-balance font-display text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink">{j.title}</h3>
                <p className="m-0 mt-2.5 text-[14px] leading-relaxed text-ink-2">{j.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Chapter>

      {/* --- Closing title card ------------------------------------------------ */}
      <Reveal className="amr-cred-close amr-ink-card amr-gap relative overflow-hidden rounded-feature bg-ink px-6 py-14 text-paper md:px-12 md:py-20 lg:px-16">
        {/* The cast takes its bow: everyone named above, side by side. */}
        <div aria-hidden="true" className="amr-cast">
          {[...FOUNDERS, LEAD, ...CONTRIBUTORS].map((p, i) => (
            <Portrait key={p.name} person={p} tone={p === LEAD ? "ochre" : "paper"} lean={[-7, 6, -9, 5][i % 4]} />
          ))}
        </div>
        <div className="amr-cred-close-text relative mt-10 md:mt-14">
          <h2 className="amr-display-2 m-0 max-w-[18ch] text-balance">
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
              { href: "/dashboard", label: "Dashboard" },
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
    <section aria-labelledby={`${id}-h`} className="amr-gap">
      {/* Reveal marks the chapter when it scrolls in; the stylesheet then
          draws its marker rule, lifts its title and staggers its parts. */}
      <Reveal className="amr-chap">
        <ChapterMarker n={n} of={CHAPTERS} label={label} />
        <h2 id={`${id}-h`} className="amr-chap-title amr-display-2 m-0 max-w-[18ch] text-balance text-ink">
          {title}
        </h2>
        <div className="amr-head-gap">{children}</div>
      </Reveal>
    </section>
  );
}

function RollRole({ children }: { children: React.ReactNode }) {
  return <p className="m-0 font-mono text-[11px] uppercase tracking-[0.2em] text-accent">{children}</p>;
}

/** A name in the roll. It rises out of a mask when its chapter arrives. */
function RollName({ children, size, d }: { children: string; size: "xl" | "md"; d: number }) {
  const cls = {
    xl: "amr-display-2",
    md: "amr-display-3",
  }[size];
  return (
    <h3 className={`m-0 mt-3 text-ink ${cls}`}>
      <span className="amr-roll-mask">
        <span style={{ ["--d" as string]: d }}>{children}</span>
      </span>
    </h3>
  );
}

function Study({ text }: { text: string }) {
  return <p className="mb-0 mt-3 max-w-[52ch] font-mono text-[11.5px] leading-relaxed text-muted">{text}</p>;
}

/**
 * A person, as the project would draw one: a capsule carrying their initials,
 * one letter to each half. The page publishes no photographs. The name is
 * beside it in text, so the drawing is hidden from assistive technology.
 */
function Portrait({ person, tone, lean, small = false }: { person: Person; tone: "ink" | "ochre" | "paper"; lean: number; small?: boolean }) {
  const fill = tone === "ochre" ? "var(--color-accent)" : "var(--color-ink)";
  // On an ink ground the dark half needs a paper edge to be seen at all.
  const edge = tone === "paper" ? "var(--color-paper)" : fill;
  const [a, b] = person.monogram;
  const letter = { textAnchor: "middle", dominantBaseline: "central", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 84 } as const;
  return (
    <svg
      viewBox="34 12 332 196"
      aria-hidden="true"
      className={`amr-portrait block h-auto w-full ${small ? "max-w-[180px]" : "max-w-[460px]"}`}
      style={{ ["--lean" as string]: `${lean}deg` }}
    >
      <g className="amr-portrait-cap">
        <rect x="42" y="42" width="316" height="136" rx="68" fill="var(--color-raised)" />
        <path d="M200 42h90a68 68 0 0 1 0 136h-90Z" fill={fill} />
        <rect x="42" y="42" width="316" height="136" rx="68" fill="none" stroke={edge} strokeWidth="3" />
        <text x="126" y="112" fill="var(--color-ink)" {...letter}>{a}</text>
        <text x="274" y="112" fill="var(--color-paper)" {...letter}>{b}</text>
      </g>
    </svg>
  );
}

function PersonLinks({ person }: { person: Person }) {
  if (!person.links?.length) return null;
  return (
    <p className="m-0 mt-3 flex flex-wrap gap-x-6">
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
    <div className="amr-stagger grid gap-x-8 gap-y-1 border-b border-rule py-8 md:grid-cols-[200px_minmax(0,1fr)]" style={{ ["--d" as string]: d }}>
      <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted md:pt-1.5">{kind}</dt>
      <dd className="m-0">
        <span className="amr-display-3 block text-balance text-ink">{name}</span>
        <span className="mt-2 block text-[15px] leading-relaxed text-ink-2">{note}</span>
      </dd>
    </div>
  );
}

/**
 * Capsules stacked three, two, one: what the project stands on, with its
 * question resting on top. Take one away and the rest come down. A drawing of
 * the idea on this page, not a diagram of any data.
 */
function Stack() {
  const W = 156;
  const H = 62;
  const rows = [
    { y: 214, x: 6, labels: ["Public data", "Research", "Open source"] },
    { y: 148, x: 87, labels: ["Engineering", "Design"] },
  ];
  return (
    <svg
      viewBox="0 50 492 236"
      className="amr-stack block h-auto w-full"
      role="img"
      aria-label="Capsules stacked in a pyramid: public data, research and open source at the base, engineering and design above them, and one question on top. An illustration, not data."
    >
      <path d="M0 278H492" stroke="currentColor" strokeOpacity="0.35" />
      {rows.flatMap((r, k) =>
        r.labels.map((label, i) => {
          const x = r.x + i * (W + 6);
          return (
            <g key={label} className="amr-stack-cap" style={{ ["--i" as string]: k * 3 + i }}>
              <rect x={x} y={r.y} width={W} height={H} rx={H / 2} fill="var(--color-ink)" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.8" />
              <text className="amr-stack-label" x={x + W / 2} y={r.y + H / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily="var(--font-display)" fontWeight="600" fontSize="19" fill="currentColor">
                {label}
              </text>
            </g>
          );
        }),
      )}
      <g className="amr-stack-top">
        <rect x="168" y="82" width={W} height={H} rx={H / 2} fill="var(--ink-ochre)" />
        <text className="amr-stack-label" x="246" y="114" textAnchor="middle" dominantBaseline="central" fontFamily="var(--font-display)" fontWeight="600" fontSize="19" fill="var(--color-ink)">
          One question
        </text>
      </g>
    </svg>
  );
}
