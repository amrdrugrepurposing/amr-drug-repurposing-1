"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { medicineName } from "@/lib/format";

/**
 * The Research Explorer: the site's one search, opened from the navigation.
 *
 * It unfolds from beneath the header as part of the page rather than as a
 * floating palette: a numbered research index on the left, the search and its
 * results in the middle, and a preview on the right that describes whatever
 * result has the pointer or the keyboard.
 *
 * It searches only what the site already serves. Medicines come from
 * `/api/search` (generic and brand names in the approved library), conditions
 * from `/api/conditions` (the four modelled pathogens plus conditions that
 * registered studies name). Pathogens, evidence pages and platform pages are a
 * fixed list of existing routes. Nothing is ranked as promising: a result is a
 * place to read, not a recommendation. The preview repeats only what the
 * result itself carries or what the destination page states.
 *
 * Built on the native modal `<dialog>` with a transparent backdrop: the browser
 * makes the rest of the page inert, keeps focus inside and closes on Escape,
 * while the page stays visible behind it. The input follows the ARIA combobox
 * pattern with `aria-activedescendant`, so the arrow keys move through results
 * without moving focus out of the field.
 *
 * Opened from any `SearchTrigger`, from Ctrl K or Cmd K, or by dispatching the
 * `amr:search` event.
 */

export type SearchCategory = "all" | "medicines" | "pathogens" | "evidence" | "platform";

const OPEN_EVENT = "amr:search";
const RECENT_KEY = "amr.recent.v1";
const RECENT_MAX = 6;
/** Matches the server's cap in the search routes. */
export const MAX_TERM = 80;

export function openSearch(category: SearchCategory = "all") {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: category }));
}

/* Open state, shared with every trigger so each can say it is expanded. */
let explorerOpen = false;
const openListeners = new Set<() => void>();
function setExplorerOpen(value: boolean) {
  explorerOpen = value;
  openListeners.forEach((l) => l());
}
function subscribeOpen(l: () => void) {
  openListeners.add(l);
  return () => {
    openListeners.delete(l);
  };
}

type Group = "medicines" | "pathogens" | "conditions" | "evidence" | "platform" | "recent" | "examples";
type Searched = "medicines" | "pathogens" | "conditions" | "evidence" | "platform";

interface Option {
  key: string;
  group: Group;
  label: string;
  note?: string;
  href?: string;
  /** Short identifier shown in mono: a pathogen code or an InChIKey. */
  code?: string;
  /** What the destination holds, for the preview. Existing page copy only. */
  about?: string;
  modelled?: boolean;
  /** An example search fills the field instead of navigating. */
  fill?: { term: string; category: SearchCategory };
  /** Extra words a fixed entry also answers to. */
  words?: string;
}

const INDEX: { key: SearchCategory; label: string; groups: Searched[] }[] = [
  { key: "all", label: "Everything", groups: ["medicines", "pathogens", "conditions", "evidence", "platform"] },
  { key: "medicines", label: "Medicines", groups: ["medicines"] },
  { key: "pathogens", label: "Pathogens", groups: ["pathogens"] },
  { key: "evidence", label: "Research & Evidence", groups: ["conditions", "evidence"] },
  { key: "platform", label: "Platform", groups: ["platform"] },
];

const GROUP_LABEL: Record<Group, string> = {
  medicines: "Medicines",
  pathogens: "Modelled pathogens",
  conditions: "Conditions",
  evidence: "Research & evidence",
  platform: "Platform",
  recent: "Recently viewed",
  examples: "Try",
};

const PATHOGEN_ABOUT =
  "One of the four bacteria with an AI activity model in this project. The page lists the medicines already documented for it and the other approved medicines the model surfaces. A model score is a screening signal, not a clinical probability.";

const PATHOGENS: Option[] = [
  { key: "p-mrsa", group: "pathogens", code: "MRSA", label: "Staphylococcus aureus", note: "methicillin-resistant", href: "/investigate?pathogen=mrsa", words: "staph", about: PATHOGEN_ABOUT },
  { key: "p-ecoli", group: "pathogens", code: "E. coli", label: "Escherichia coli", note: "Gram-negative", href: "/investigate?pathogen=ecoli", words: "ecoli", about: PATHOGEN_ABOUT },
  { key: "p-kpn", group: "pathogens", code: "K. pneumoniae", label: "Klebsiella pneumoniae", note: "Gram-negative", href: "/investigate?pathogen=kpneumoniae", words: "klebsiella", about: PATHOGEN_ABOUT },
  { key: "p-mtb", group: "pathogens", code: "M. tuberculosis", label: "Mycobacterium tuberculosis", note: "causes tuberculosis", href: "/investigate?pathogen=mtb", words: "tb", about: PATHOGEN_ABOUT },
];

const PLATFORM: Option[] = [
  { key: "n-dash", group: "platform", label: "Research dashboard", note: "Counts, coverage, registered studies", href: "/dashboard", words: "statistics overview", about: "The dataset in figures: how many medicines were screened, pathogen coverage, and the registered studies linked to them, with a filter for the studies." },
  { key: "n-inv", group: "platform", label: "Investigate", note: "Search by condition or medicine", href: "/investigate", words: "candidates search medicine condition", about: "Start from a condition to see the medicines documented for it and the ones the model surfaces, or from a medicine to see all four of its predictions." },
  { key: "n-meth", group: "platform", label: "Methodology", note: "Sources, models, evidence, limits", href: "/methodology", words: "method how", about: "How the screen works, in six parts: the approach, the data sources, the four models, how they were evaluated, how to read each kind of evidence, and what the site discloses." },
  { key: "n-models", group: "platform", label: "Model information", note: "The four models and their cards", href: "/methodology#models", words: "model card random forest", about: "The four production models, one per pathogen, each with a model card recording its training data, internal validation and known limits. Internal validation is not external validation." },
  { key: "n-future", group: "platform", label: "Future Vision", note: "Plans, marked as not built", href: "/future", words: "roadmap studio", about: "Where the project could go next. Everything on that page is a proposal labelled with its status; none of it is a current capability." },
  { key: "n-credits", group: "platform", label: "Behind the Research", note: "Credits and acknowledgements", href: "/credits", words: "credits team people acknowledgements about founders snowbros sources software open source", about: "The people behind the project, the public scientific resources and open-source software it uses, and how it came together. Naming a source implies no endorsement." },
  { key: "n-home", group: "platform", label: "Overview", note: "What this project is", href: "/", words: "home start", about: "The project on one page: the question it asks, how the screen works, and its limits." },
];

const EVIDENCE_PAGES: Option[] = [
  { key: "e-kinds", group: "evidence", label: "Reading each kind of evidence", note: "Methodology", href: "/methodology#evidence", words: "evidence types prediction docking clinical laboratory", about: "Predictions, laboratory measurements, docking results and registered studies answer different questions. This section explains each one and why they are never merged into one score." },
  { key: "e-eval", group: "evidence", label: "Model evaluation and limits", note: "Methodology", href: "/methodology#evaluation", words: "limits calibration validation auc", about: "How the models were validated, what the metrics do and do not mean, and the limits that apply to every prediction." },
  { key: "e-src", group: "evidence", label: "Data sources and provenance", note: "Methodology", href: "/methodology#sources", words: "chembl fda orange book clinicaltrials pdb", about: "Where every record comes from: ChEMBL, the FDA Orange Book, ClinicalTrials.gov and the Protein Data Bank." },
  { key: "e-studies", group: "evidence", label: "Registered studies", note: "Dashboard", href: "/dashboard#studies", words: "trials clinicaltrials.gov registry", about: "Studies registered on ClinicalTrials.gov that name an approved medicine in the library. A registered study is not a successful study." },
];

const EXAMPLES: Option[] = [
  { key: "x-cipro", group: "examples", label: "Ciprofloxacin", note: "a medicine", fill: { term: "Ciprofloxacin", category: "all" } },
  { key: "x-levo", group: "examples", label: "Levoketoconazole", note: "a medicine", fill: { term: "Levoketoconazole", category: "all" } },
  { key: "x-tb", group: "examples", label: "Tuberculosis", note: "a condition", fill: { term: "Tuberculosis", category: "evidence" } },
];

/** The dossier's sections after its identity header (A), named as its own navigation names them. */
const DOSSIER_SECTIONS = ["Summary", "Predictions", "Understanding", "Medical", "Laboratory", "Docking", "Studies", "Limits"];

/* ------------------------------------------------------------------ */
/* Recently viewed: this browser only, never sent anywhere.            */
/* ------------------------------------------------------------------ */

interface Recent {
  label: string;
  href: string;
  note?: string;
}

/** Only same-site paths: a stored value is never trusted as a URL. */
function safePath(href: unknown): href is string {
  return typeof href === "string" && href.startsWith("/") && !href.startsWith("//") && href.length < 300;
}

function readRecent(): Recent[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((r): r is Recent => r && typeof r.label === "string" && safePath(r.href))
      .slice(0, RECENT_MAX)
      .map((r) => ({ label: r.label.slice(0, 120), href: r.href, note: typeof r.note === "string" ? r.note.slice(0, 80) : undefined }));
  } catch {
    return [];
  }
}

/** Remember a visited page. Silently skipped when storage is unavailable. */
export function rememberVisit(entry: Recent) {
  if (!safePath(entry.href)) return;
  try {
    const next = [entry, ...readRecent().filter((r) => r.href !== entry.href)].slice(0, RECENT_MAX);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* private mode or storage full: history is a convenience, not a feature */
  }
}

/* ------------------------------------------------------------------ */

function matches(o: Option, needle: string) {
  return `${o.code ?? ""} ${o.label} ${o.note ?? ""} ${o.words ?? ""}`.toLowerCase().includes(needle);
}

/** Wraps the first match in <mark>. Plain text nodes only: nothing is parsed as HTML. */
function Highlight({ text, term }: { text: string; term: string }) {
  const needle = term.trim().toLowerCase();
  const at = needle.length >= 2 ? text.toLowerCase().indexOf(needle) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="amr-rx-hit">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}

const noSubscribe = () => () => {};

type Status = "idle" | "loading" | "ready" | "error";

export function CommandSearch() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const seq = useRef(0);
  const listId = useId();
  const optId = (key: string) => `${listId}-${key}`;

  const [category, setCategory] = useState<SearchCategory>("all");
  const [term, setTerm] = useState("");
  const [medicines, setMedicines] = useState<Option[]>([]);
  const [conditions, setConditions] = useState<Option[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  // -1: nothing chosen yet, so the preview shows its introduction.
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<Recent[]>([]);

  const open = useCallback((cat: SearchCategory = "all") => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    // Anchor the panel to the bottom edge of the header, wherever the page is scrolled.
    const header = document.querySelector(".amr-header");
    dialog.style.setProperty("--rx-top", `${Math.max(0, Math.round(header?.getBoundingClientRect().bottom ?? 0))}px`);
    setCategory(cat);
    setRecent(readRecent());
    setActive(-1);
    dialog.showModal();
    setExplorerOpen(true);
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const close = useCallback(() => dialogRef.current?.close(), []);

  // Global entry points: the shortcut and any trigger on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) close();
        else open();
      }
    };
    const onOpen = (e: Event) => open((e as CustomEvent<SearchCategory>).detail ?? "all");
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, [open, close]);

  // Both sources are searched at once, so the index can count every chapter.
  // Debounced, aborted when the term changes, and an older response is
  // dropped even if it arrives after a newer one.
  const needle = term.trim();
  useEffect(() => {
    if (needle.length < 2) return;
    const mine = ++seq.current;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const get = async (url: string) => {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as unknown;
        if (!Array.isArray(body)) throw new Error("unexpected response");
        return body as Record<string, unknown>[];
      };
      const q = encodeURIComponent(needle);
      const [meds, conds] = await Promise.allSettled([get(`/api/search?q=${q}`), get(`/api/conditions?q=${q}`)]);
      if (mine !== seq.current || controller.signal.aborted) return;
      setMedicines(
        meds.status === "fulfilled"
          ? meds.value.filter((r) => safePath(r.href)).map((r, i) => {
              const note = r.note == null ? undefined : String(r.note);
              return {
                key: `m${i}`,
                group: "medicines" as const,
                label: medicineName(String(r.name ?? "")),
                // Brands arrive upper-case; explanatory notes are sentences and stay as written.
                note: note && note === note.toUpperCase() ? medicineName(note) : note,
                code: typeof r.moleculeId === "string" ? r.moleculeId : undefined,
                href: String(r.href),
              };
            })
          : [],
      );
      setConditions(
        conds.status === "fulfilled"
          ? conds.value.map((r, i) => ({
              key: `c${i}`,
              group: "conditions" as const,
              label: String(r.name ?? ""),
              modelled: r.modelled === true,
              note: r.modelled === true ? "AI activity model" : "Registered studies",
              href: `/investigate?condition=${encodeURIComponent(String(r.name ?? ""))}`,
            }))
          : [],
      );
      setStatus(meds.status === "rejected" && conds.status === "rejected" ? "error" : "ready");
      setActive(-1);
    }, 160);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [needle]);

  const searching = needle.length >= 2;
  const loading = searching && status === "loading";

  // Every match per group, whatever chapter is chosen.
  const found = useMemo<Record<Searched, Option[]>>(() => {
    const lower = needle.toLowerCase();
    const settled = status === "ready" || status === "error";
    return {
      medicines: settled ? medicines : [],
      pathogens: PATHOGENS.filter((o) => matches(o, lower)),
      conditions: settled ? conditions : [],
      evidence: EVIDENCE_PAGES.filter((o) => matches(o, lower)),
      platform: PLATFORM.filter((o) => matches(o, lower)),
    };
  }, [needle, status, medicines, conditions]);

  const groups = useMemo(() => {
    const out: { group: Group; options: Option[] }[] = [];
    if (searching) {
      for (const g of INDEX.find((c) => c.key === category)!.groups) {
        if (found[g].length) out.push({ group: g, options: found[g] });
      }
      return out;
    }
    const recentOptions: Option[] = recent.map((r, i) => ({ key: `r${i}`, group: "recent", label: r.label, note: r.note, href: r.href }));
    if (category === "all") {
      out.push({ group: "pathogens", options: PATHOGENS });
      if (recentOptions.length) out.push({ group: "recent", options: recentOptions.slice(0, 4) });
      out.push({ group: "platform", options: PLATFORM.slice(0, 5) });
      out.push({ group: "examples", options: EXAMPLES });
    } else if (category === "medicines") {
      const dossiers = recentOptions.filter((o) => o.href?.startsWith("/investigate/"));
      if (dossiers.length) out.push({ group: "recent", options: dossiers });
      out.push({ group: "examples", options: EXAMPLES.filter((x) => x.note === "a medicine") });
    } else if (category === "pathogens") {
      out.push({ group: "pathogens", options: PATHOGENS });
    } else if (category === "evidence") {
      out.push({ group: "evidence", options: EVIDENCE_PAGES });
      out.push({ group: "examples", options: EXAMPLES.filter((x) => x.note === "a condition") });
    } else {
      out.push({ group: "platform", options: PLATFORM });
    }
    return out;
  }, [searching, category, recent, found]);

  const counts = useMemo(
    () => Object.fromEntries(INDEX.map((c) => [c.key, c.groups.reduce((n, g) => n + found[g].length, 0)])) as Record<SearchCategory, number>,
    [found],
  );

  const flat = useMemo(() => groups.flatMap((g) => g.options), [groups]);
  const current = active >= 0 ? flat[Math.min(active, flat.length - 1)] : undefined;
  const viewAll =
    searching && (category === "all" || category === "medicines")
      ? { href: `/investigate?medicine=${encodeURIComponent(needle)}`, label: `Every medicine matching “${needle}”` }
      : searching && category === "evidence"
        ? { href: `/investigate?condition=${encodeURIComponent(needle)}`, label: `Investigate the condition “${needle}”` }
        : null;

  const navigate = (href: string) => {
    close();
    router.push(href);
  };

  const go = (o: Option | undefined) => {
    if (!o) return;
    if (o.fill) {
      if (o.fill.term !== needle) setStatus("loading");
      setCategory(o.fill.category);
      setTerm(o.fill.term);
      setActive(-1);
      inputRef.current?.focus();
      return;
    }
    if (!o.href) return;
    rememberVisit({
      label: o.group === "pathogens" && o.code ? o.code : o.label,
      href: o.href,
      note: o.group === "recent" ? o.note : GROUP_LABEL[o.group],
    });
    navigate(o.href);
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      const down = e.key === "ArrowDown";
      setActive((i) => (i < 0 ? (down ? 0 : flat.length - 1) : (Math.min(i, flat.length - 1) + (down ? 1 : -1) + flat.length) % flat.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      // With nothing chosen, Enter opens the first match, never a default suggestion.
      if (current) go(current);
      else if (searching && !loading && flat[0]) go(flat[0]);
    }
  };

  // Keep the selected option in view while arrowing through a long list.
  useEffect(() => {
    if (current) document.getElementById(optId(current.key))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.key]);

  const total = flat.length;
  const announce = !searching
    ? ""
    : loading
      ? "Searching"
      : status === "error"
        ? "Medicines and conditions could not be searched right now"
        : `${total} ${total === 1 ? "result" : "results"}`;

  let index = -1;
  const optionProps = (o: Option) => {
    index += 1;
    const position = index;
    return {
      id: optId(o.key),
      role: "option" as const,
      "aria-selected": current?.key === o.key,
      tabIndex: -1,
      href: o.href ?? "#",
      onMouseEnter: () => setActive(position),
      onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
        // Modified clicks open a new tab the browser's own way.
        if (o.href && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return;
        e.preventDefault();
        go(o);
      },
    };
  };

  const renderGroup = ({ group, options }: { group: Group; options: Option[] }) => {
    const headingId = `${listId}-h-${group}`;
    let body: React.ReactNode;
    if (group === "pathogens") {
      body = (
        <div className="amr-rx-organisms">
          {options.map((o) => (
            <a key={o.key} {...optionProps(o)} className="amr-rx-organism">
              <span className="amr-rx-organism-code"><Highlight text={o.code ?? ""} term={term} /></span>
              <span className="amr-rx-organism-name"><Highlight text={o.label} term={term} /></span>
            </a>
          ))}
        </div>
      );
    } else if (group === "medicines") {
      body = options.map((o) => (
        <a key={o.key} {...optionProps(o)} className="amr-rx-medicine">
          <span className="amr-rx-medicine-name"><Highlight text={o.label} term={term} /></span>
          {o.note ? <span className="amr-rx-medicine-note"><Highlight text={o.note} term={term} /></span> : null}
          {o.code ? <span className="amr-rx-medicine-code" aria-hidden="true">{o.code.slice(0, 14)}</span> : null}
        </a>
      ));
    } else if (group === "examples") {
      body = (
        <p className="amr-rx-try">
          {options.map((o, i) => (
            <span key={o.key}>
              {i ? <span aria-hidden="true" className="amr-rx-try-sep">·</span> : null}
              <a {...optionProps(o)} className="amr-rx-try-link">{o.label}</a>
            </span>
          ))}
        </p>
      );
    } else if (group === "recent") {
      body = (
        <div className="amr-rx-recent">
          {options.map((o) => (
            <a key={o.key} {...optionProps(o)} className="amr-rx-recent-item">
              <span className="amr-rx-recent-label">{o.label}</span>
              {o.note ? <span className="amr-rx-recent-note">{o.note}</span> : null}
            </a>
          ))}
        </div>
      );
    } else {
      // Conditions, evidence pages and platform pages: a two-column reference list.
      body = (
        <div className="amr-rx-links">
          {options.map((o) => (
            <a key={o.key} {...optionProps(o)} className="amr-rx-link">
              <span className="amr-rx-link-label"><Highlight text={o.label} term={term} /></span>
              {o.note ? <span className={`amr-rx-link-note${group === "conditions" && o.modelled ? " amr-rx-link-note-model" : ""}`}>{o.note}</span> : null}
            </a>
          ))}
        </div>
      );
    }
    return (
      <div key={group} role="group" aria-labelledby={headingId} className={`amr-rx-group amr-rx-group-${group}`}>
        <p id={headingId} className="amr-rx-heading">{GROUP_LABEL[group]}</p>
        {body}
      </div>
    );
  };

  const at = INDEX.findIndex((c) => c.key === category);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Research explorer: search medicines, pathogens and evidence"
      className="amr-rx"
      onClose={() => {
        setExplorerOpen(false);
        setTerm("");
        setStatus("idle");
        returnFocus.current?.focus?.();
      }}
      // A click that lands on the dialog itself, not its panel, is outside it.
      onClick={(e) => {
        if (e.target === dialogRef.current) close();
      }}
    >
      <div className="amr-rx-panel">
        <span aria-hidden="true" className="amr-rx-line" />

        {/* Research index: the chapters of the search. */}
        <nav aria-label="Research index" className="amr-rx-index">
          <p className="amr-rx-kicker">Research index</p>
          <div className="amr-rx-chapters" style={{ "--at": at } as React.CSSProperties}>
            <span aria-hidden="true" className="amr-rx-marker" />
            <ol>
              {INDEX.map((c, i) => (
                <li key={c.key}>
                  <button
                    type="button"
                    aria-pressed={category === c.key}
                    onClick={() => {
                      setCategory(c.key);
                      setActive(-1);
                      inputRef.current?.focus();
                    }}
                    className="amr-rx-chapter"
                  >
                    <span className="amr-rx-chapter-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                    <span className="amr-rx-chapter-label">{c.label}</span>
                    {searching && !loading ? (
                      <span className="amr-rx-chapter-count">
                        {counts[c.key]}
                        <span className="sr-only"> {counts[c.key] === 1 ? "result" : "results"}</span>
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ol>
          </div>
          {recent.length && !searching ? (
            <button
              type="button"
              className="amr-rx-forget"
              onClick={() => {
                try {
                  localStorage.removeItem(RECENT_KEY);
                } catch {
                  /* nothing stored */
                }
                setRecent([]);
                setActive(-1);
                inputRef.current?.focus();
              }}
            >
              Clear recently viewed
            </button>
          ) : null}
        </nav>

        {/* Search and discovery. */}
        <div className="amr-rx-main">
          <p className="amr-rx-kicker" aria-hidden="true">
            {searching ? (loading ? "Searching the records" : "Results") : "Explore the research"}
          </p>
          <div className="amr-rx-inputrow">
            <svg aria-hidden="true" viewBox="0 0 16 16" width="20" height="20" className="amr-rx-lens">
              <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={current ? optId(current.key) : undefined}
              aria-label="Search medicines, pathogens and evidence"
              placeholder="Medicine, pathogen or condition"
              autoComplete="off"
              spellCheck={false}
              maxLength={MAX_TERM}
              value={term}
              onChange={(e) => {
                const next = e.target.value.trim();
                setTerm(e.target.value);
                setActive(-1);
                // Remote results for the previous term are never shown under the new one.
                if (next.length < 2) setStatus("idle");
                else if (next !== needle) setStatus("loading");
              }}
              onKeyDown={onInputKey}
              className="amr-rx-input"
            />
            {term ? (
              <button
                type="button"
                className="amr-rx-text-btn"
                onClick={() => {
                  setTerm("");
                  setStatus("idle");
                  setActive(-1);
                  inputRef.current?.focus();
                }}
              >
                Clear
              </button>
            ) : null}
          </div>

          <p role="status" className="sr-only">{announce}</p>

          <div className="amr-rx-results" key={searching ? "results" : `discovery-${category}`}>
            <div id={listId} role="listbox" aria-label="Results" className="amr-rx-list">
              {groups.map(renderGroup)}
            </div>

            {loading && !total ? <p className="amr-rx-state">Searching medicines, conditions and pages…</p> : null}
            {loading && total ? <p className="amr-rx-state amr-rx-state-quiet">Still searching medicines and registered studies…</p> : null}
            {searching && status === "error" ? (
              <p className="amr-rx-state">
                The database could not be reached, so medicines and conditions were not searched. This is not a
                statement that nothing matches. Try again in a moment.
              </p>
            ) : null}
            {searching && status === "ready" && !total ? (
              <p className="amr-rx-state">
                Nothing in this site’s records matches “{needle}”
                {category === "all" ? "" : ` under ${INDEX[at].label}`}. That is a statement about these records,
                not about any medicine.
              </p>
            ) : null}
            {category === "medicines" && !searching ? (
              <p className="amr-rx-state amr-rx-state-quiet">Type two or more letters of a generic or brand name.</p>
            ) : null}

            {viewAll && !loading && total ? (
              <a
                href={viewAll.href}
                className="amr-rx-viewall"
                onClick={(e) => {
                  e.preventDefault();
                  navigate(viewAll.href);
                }}
              >
                {viewAll.label} <span aria-hidden="true">→</span>
              </a>
            ) : null}
          </div>
        </div>

        {/* Contextual preview. */}
        <aside aria-label="Preview" className="amr-rx-preview">
          <Preview option={current} onOpen={go} />
        </aside>

        <button type="button" className="amr-rx-close" onClick={close} aria-label="Close search">
          <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="amr-rx-close-text">Close</span>
        </button>
      </div>
    </dialog>
  );
}

/** Describes the chosen result using only what it carries or what its page states. */
function Preview({ option, onOpen }: { option: Option | undefined; onOpen: (o: Option) => void }) {
  if (!option) {
    return (
      <div className="amr-rx-preview-body" key="intro">
        <p className="amr-rx-kicker">How to read this</p>
        <p className="amr-rx-preview-lede">Results are places to read, not recommendations.</p>
        <p className="amr-rx-preview-text">
          Medicines come from the approved-medicine library, conditions from registered studies, and the rest from
          the pages that explain the method. Point at a result, or use the arrow keys, to see what it holds.
        </p>
      </div>
    );
  }
  const action = (label: string) =>
    option.href ? (
      <a
        href={option.href}
        className="amr-rx-preview-action"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          onOpen(option);
        }}
      >
        {label} <span aria-hidden="true">→</span>
      </a>
    ) : null;

  let kicker = GROUP_LABEL[option.group];
  let body: React.ReactNode;
  let act: React.ReactNode = null;

  if (option.group === "medicines") {
    kicker = "Medicine dossier";
    body = (
      <>
        <dl className="amr-rx-facts">
          {option.note ? (
            <div>
              <dt>Listed as</dt>
              <dd>{option.note}</dd>
            </div>
          ) : null}
          {option.code ? (
            <div>
              <dt>InChIKey</dt>
              <dd className="amr-rx-mono">{option.code}</dd>
            </div>
          ) : null}
        </dl>
        <p className="amr-rx-preview-text">The dossier keeps each kind of evidence in its own section:</p>
        <ol className="amr-rx-sections">
          {DOSSIER_SECTIONS.map((s, i) => (
            <li key={s}>
              <span className="amr-rx-mono">{String.fromCharCode(66 + i)}</span>
              {s}
            </li>
          ))}
        </ol>
      </>
    );
    act = action("Open the dossier");
  } else if (option.group === "pathogens") {
    kicker = "Modelled pathogen";
    body = (
      <>
        <p className="amr-rx-preview-species">
          {option.label}
          {option.note ? <span>, {option.note}</span> : null}
        </p>
        <p className="amr-rx-preview-text">{option.about}</p>
      </>
    );
    act = action(`Investigate ${option.code}`);
  } else if (option.group === "conditions") {
    kicker = option.modelled ? "Condition with a model" : "Condition from registered studies";
    body = (
      <p className="amr-rx-preview-text">
        {option.modelled
          ? "This condition matches one of the four modelled bacteria, so its page shows model scores alongside the documented evidence. A model score is not a clinical probability."
          : "Registered studies name this condition. No AI model exists for it, so its page shows documented evidence only. A registered study is not a successful study."}
      </p>
    );
    act = action("Investigate this condition");
  } else if (option.group === "examples") {
    kicker = "Example search";
    body = <p className="amr-rx-preview-text">Fills the search with “{option.label}”, {option.note}, and shows what matches.</p>;
  } else if (option.group === "recent") {
    body = (
      <p className="amr-rx-preview-text">
        {option.note ? `${option.note}, opened earlier in this browser. ` : "Opened earlier in this browser. "}
        The list stays on this device and is never sent anywhere.
      </p>
    );
    act = action("Open again");
  } else {
    body = <p className="amr-rx-preview-text">{option.about}</p>;
    act = action(option.group === "evidence" ? "Read this section" : "Go to the page");
  }

  return (
    <div className="amr-rx-preview-body" key={option.key}>
      <p className="amr-rx-kicker">{kicker}</p>
      <p className="amr-rx-preview-title">{option.group === "pathogens" ? option.code : option.label}</p>
      {body}
      {act}
    </div>
  );
}

/**
 * The button that opens the explorer. `size="hero"` is the large trigger on
 * the overview and dashboard; the default sits in the header.
 */
export function SearchTrigger({ size = "compact", category = "all" }: { size?: "compact" | "hero"; category?: SearchCategory }) {
  // The shortcut label depends on the platform, which the server cannot know.
  // The server snapshot says "Ctrl K"; React swaps in the client's answer after
  // hydration, so there is no mismatch.
  const mac = useSyncExternalStore(
    noSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => false,
  );
  const expanded = useSyncExternalStore(subscribeOpen, () => explorerOpen, () => false);
  return (
    <button
      type="button"
      onClick={() => openSearch(category)}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-keyshortcuts="Control+K Meta+K"
      className={`amr-rx-trigger${size === "hero" ? " amr-rx-trigger-hero" : ""}`}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" width={size === "hero" ? 18 : 15} height={size === "hero" ? 18 : 15} className="shrink-0">
        <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="min-w-0 flex-1 truncate text-left">Explore medicines, pathogens and evidence</span>
      <kbd aria-hidden="true" className="amr-rx-kbd">{mac ? "⌘ K" : "Ctrl K"}</kbd>
    </button>
  );
}

/** Records a dossier visit for "Recently viewed". Renders nothing. */
export function RememberVisit({ label, href, note }: Recent) {
  useEffect(() => {
    rememberVisit({ label, href, note });
  }, [label, href, note]);
  return null;
}
