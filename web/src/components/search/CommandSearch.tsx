"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { EvidenceStatus } from "@/components/evidence/EvidenceMark";
import { OrganismCell } from "@/components/story/diagrams";
import { medicineName } from "@/lib/format";
import { PATHOGEN_KEYS, type PathogenKey } from "@/lib/types";

/**
 * The Research Explorer: the site's one search, opened from the navigation.
 *
 * It grows out of the search button as one large sheet beneath the header: a
 * numbered research index on the left, the search and its
 * results in the middle, and a preview on the right that describes whatever
 * result has the pointer or the keyboard.
 *
 * Four chapters, set by the client (Task 003F). Two of them search what the
 * site already serves: medicines from `/api/search` (generic and brand names in
 * the approved library), pathogens from a fixed list plus the conditions that
 * registered studies name (`/api/conditions`). The other two, Investigational
 * New Drug and Drug Combination, have no records behind them, so they say so
 * and offer nothing to search. The site's own pages have no chapter: they
 * answer a search from below the records. Nothing is ranked as promising: a
 * result is a place to read, not a recommendation.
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

export type SearchCategory = "medicines" | "pathogens" | "ind" | "combination";

const OPEN_EVENT = "amr:search";
const RECENT_KEY = "amr.recent.v1";
const RECENT_MAX = 6;
/** Matches the server's cap in the search routes. */
export const MAX_TERM = 80;

export function openSearch(category: SearchCategory = "medicines") {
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

type Searched = "medicines" | "pathogens" | "conditions" | "pages";
type Group = Searched | "recent" | "examples";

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

/** `groups` empty: a chapter the client asked for that this site holds no records for. */
const INDEX: { key: SearchCategory; label: string; groups: Searched[] }[] = [
  { key: "medicines", label: "Medicines", groups: ["medicines"] },
  { key: "pathogens", label: "Pathogens", groups: ["pathogens", "conditions"] },
  { key: "ind", label: "Investigational New Drug (IND)", groups: [] },
  { key: "combination", label: "Drug Combination", groups: [] },
];

const GROUP_LABEL: Record<Group, string> = {
  medicines: "Medicines",
  pathogens: "Modelled pathogens",
  conditions: "Conditions",
  pages: "Pages on this site",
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

const PAGES: Option[] = [
  { key: "n-dash", group: "pages", label: "Research dashboard", note: "Counts, coverage, registered studies", href: "/dashboard", words: "statistics overview", about: "The dataset in figures: how many medicines were screened, pathogen coverage, and the registered studies linked to them, with a filter for the studies." },
  { key: "n-inv", group: "pages", label: "Investigate", note: "Search by condition or medicine", href: "/investigate", words: "candidates search medicine condition", about: "Start from a condition to see the medicines documented for it and the ones the model surfaces, or from a medicine to see all four of its predictions." },
  { key: "n-meth", group: "pages", label: "Methodology", note: "Sources, models, evidence, limits", href: "/methodology", words: "method how", about: "How the screen works, in six parts: the approach, the data sources, the four models, how they were evaluated, how to read each kind of evidence, and what the site discloses." },
  { key: "n-models", group: "pages", label: "Model information", note: "The four models and their cards", href: "/methodology#models", words: "model card random forest", about: "The four production models, one per pathogen, each with a model card recording its training data, internal validation and known limits. Internal validation is not external validation." },
  { key: "n-credits", group: "pages", label: "Behind the Research", note: "Credits and acknowledgements", href: "/credits", words: "credits team people acknowledgements about founders snowbros sources software open source", about: "The people behind the project, the public scientific resources and open-source software it uses, and how it came together. Naming a source implies no endorsement." },
  { key: "n-home", group: "pages", label: "Overview", note: "What this project is", href: "/", words: "home start", about: "The project on one page: the question it asks, how the screen works, and its limits." },
  { key: "e-kinds", group: "pages", label: "Reading each kind of evidence", note: "Methodology", href: "/methodology#evidence", words: "evidence types prediction docking clinical laboratory", about: "Predictions, laboratory measurements, docking results and registered studies answer different questions. This section explains each one and why they are never merged into one score." },
  { key: "e-eval", group: "pages", label: "Model evaluation and limits", note: "Methodology", href: "/methodology#evaluation", words: "limits calibration validation auc", about: "How the models were validated, what the metrics do and do not mean, and the limits that apply to every prediction." },
  { key: "e-src", group: "pages", label: "Data sources and provenance", note: "Methodology", href: "/methodology#sources", words: "chembl fda orange book clinicaltrials pdb", about: "Where every record comes from: ChEMBL, the FDA Orange Book, ClinicalTrials.gov and the Protein Data Bank." },
  { key: "e-studies", group: "pages", label: "Registered studies", note: "Dashboard", href: "/dashboard#studies", words: "trials clinicaltrials.gov registry", about: "Studies registered on ClinicalTrials.gov that name an approved medicine in the library. A registered study is not a successful study." },
];
const pagesByKey = (...keys: string[]) => PAGES.filter((p) => keys.includes(p.key));

/**
 * The chapters with no records. Each states what the term means, what this
 * database does not hold, and what must not be read into it. No compound,
 * pairing or regulatory status is named, because none is recorded.
 */
const UNAVAILABLE: Partial<Record<SearchCategory, { title: string; lede: string; facts: { head: string; body: string }[]; instead: Option[] }>> = {
  ind: {
    title: "Investigational New Drug (IND)",
    lede: "This research area is not currently available. No IND records are held on this site.",
    facts: [
      { head: "The term", body: "An IND is an application to the US Food and Drug Administration to study an investigational drug in people." },
      { head: "Not recorded here", body: "The database holds no IND applications, numbers or statuses, for any medicine or from any sponsor." },
      { head: "Not implied", body: "A medicine screened by a model is not an investigational new drug on that account, and nothing here is a regulatory submission or authorisation." },
    ],
    instead: pagesByKey("e-studies", "e-kinds"),
  },
  combination: {
    title: "Drug Combination",
    lede: "This research area is not currently available. No combination has been studied by this project.",
    facts: [
      { head: "One at a time", body: "Every prediction and docking score on this site describes a single medicine against a single organism." },
      { head: "Not recorded here", body: "The database holds no pairings and no synergy, efficacy or safety findings for medicines used together." },
      { head: "Not implied", body: "Two medicines that each have a high model score are not a suggested combination." },
    ],
    instead: pagesByKey("n-inv", "n-meth"),
  },
};

const EXAMPLES: Option[] = [
  { key: "x-cipro", group: "examples", label: "Ciprofloxacin", note: "a medicine", fill: { term: "Ciprofloxacin", category: "medicines" } },
  { key: "x-levo", group: "examples", label: "Levoketoconazole", note: "a medicine", fill: { term: "Levoketoconazole", category: "medicines" } },
  { key: "x-tb", group: "examples", label: "Tuberculosis", note: "a condition", fill: { term: "Tuberculosis", category: "pathogens" } },
];

/** The dossier's sections, A to F, as its own navigation names them. */
const DOSSIER_SECTIONS = ["Approved use", "Predictions", "Docking", "Meaning", "Studies", "Evidence summary"];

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
  /** True once the reader chose a chapter: the search then never moves them. */
  const picked = useRef(false);
  const listId = useId();
  const optId = (key: string) => `${listId}-${key}`;

  const [category, setCategory] = useState<SearchCategory>("medicines");
  const [term, setTerm] = useState("");
  const [medicines, setMedicines] = useState<Option[]>([]);
  const [conditions, setConditions] = useState<Option[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  // -1: nothing chosen yet, so the preview shows its introduction.
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<Recent[]>([]);

  const open = useCallback((cat: SearchCategory = "medicines") => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    // Anchor the panel to the bottom edge of the header, wherever the page is scrolled.
    const header = document.querySelector(".amr-header");
    dialog.style.setProperty("--rx-top", `${Math.max(0, Math.round(header?.getBoundingClientRect().bottom ?? 0))}px`);
    picked.current = false;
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
    const onOpen = (e: Event) => open((e as CustomEvent<SearchCategory>).detail ?? "medicines");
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
      // A search that names an organism or condition, and no medicine, opens its own chapter.
      if (!picked.current && meds.status === "fulfilled") {
        const organism =
          PATHOGENS.some((o) => matches(o, needle.toLowerCase())) || (conds.status === "fulfilled" && conds.value.length > 0);
        setCategory(!meds.value.length && organism ? "pathogens" : "medicines");
      }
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
      pages: PAGES.filter((o) => matches(o, lower)),
    };
  }, [needle, status, medicines, conditions]);

  const unavailable = UNAVAILABLE[category];

  const groups = useMemo(() => {
    const out: { group: Group; options: Option[] }[] = [];
    if (unavailable) return [{ group: "pages" as Group, options: unavailable.instead }];
    if (searching) {
      for (const g of [...INDEX.find((c) => c.key === category)!.groups, "pages" as const]) {
        if (found[g].length) out.push({ group: g, options: found[g] });
      }
      return out;
    }
    // Medicines recall dossiers, Pathogens recall searches by organism or condition.
    const recentOptions: Option[] = recent
      .filter((r) => r.href.startsWith(category === "medicines" ? "/investigate/" : "/investigate?"))
      .map((r, i) => ({ key: `r${i}`, group: "recent", label: r.label, note: r.note, href: r.href }));
    if (category === "pathogens") out.push({ group: "pathogens", options: PATHOGENS });
    if (recentOptions.length) out.push({ group: "recent", options: recentOptions });
    out.push({ group: "examples", options: EXAMPLES.filter((x) => x.fill?.category === category) });
    return out;
  }, [unavailable, searching, category, recent, found]);

  const counts = useMemo(
    () => Object.fromEntries(INDEX.map((c) => [c.key, c.groups.reduce((n, g) => n + found[g].length, 0)])) as Record<SearchCategory, number>,
    [found],
  );

  const flat = useMemo(() => groups.flatMap((g) => g.options), [groups]);
  const current = active >= 0 ? flat[Math.min(active, flat.length - 1)] : undefined;
  const viewAll = !searching || unavailable
    ? null
    : category === "medicines"
      ? { href: `/investigate?medicine=${encodeURIComponent(needle)}`, label: `Every medicine matching “${needle}”` }
      : { href: `/investigate?condition=${encodeURIComponent(needle)}`, label: `Investigate the condition “${needle}”` };
  // The other searchable chapter, offered when this one has nothing.
  const other = INDEX.find((c) => c.groups.length > 0 && c.key !== category && counts[c.key] > 0);

  const choose = (key: SearchCategory) => {
    picked.current = true;
    setCategory(key);
    setActive(-1);
    inputRef.current?.focus();
  };

  const navigate = (href: string) => {
    close();
    router.push(href);
  };

  const go = (o: Option | undefined) => {
    if (!o) return;
    if (o.fill) {
      if (o.fill.term !== needle) setStatus("loading");
      picked.current = true;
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
  const announce = unavailable
    ? unavailable.lede
    : !searching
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
              {organismOf(o) ? <OrganismCell pathogen={organismOf(o)!} size={72} /> : null}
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
          {options.map((o) => (
            <span key={o.key}>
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
      // Conditions and the site's own pages: a two-column reference list.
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
        <p id={headingId} className="amr-rx-heading">{unavailable ? "Available today" : GROUP_LABEL[group]}</p>
        {body}
      </div>
    );
  };

  const at = INDEX.findIndex((c) => c.key === category);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Research explorer: search medicines and pathogens"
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
        {/* Research index: the chapters of the search. */}
        <nav aria-label="Research index" className="amr-rx-index amr-on-ink">
          <p className="amr-rx-kicker">Research index</p>
          <div className="amr-rx-chapters" style={{ "--at": at } as React.CSSProperties}>
            <span aria-hidden="true" className="amr-rx-marker" />
            <ol>
              {INDEX.map((c, i) => (
                <li key={c.key}>
                  <button
                    type="button"
                    aria-pressed={category === c.key}
                    onClick={() => choose(c.key)}
                    className="amr-rx-chapter"
                  >
                    <span className="amr-rx-chapter-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                    <span className="amr-rx-chapter-label">{c.label}</span>
                    {!c.groups.length ? (
                      <span className="amr-rx-chapter-none">
                        <span className="sr-only">, not currently available</span>
                      </span>
                    ) : searching && !loading ? (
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
          {!searching && groups.some((g) => g.group === "recent") ? (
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
            {unavailable || !searching ? "Explore the research" : loading ? "Searching the records" : "Results"}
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
              aria-label="Search medicines, pathogens and conditions"
              placeholder="Medicine, pathogen or condition"
              autoComplete="off"
              spellCheck={false}
              maxLength={MAX_TERM}
              value={term}
              onChange={(e) => {
                const next = e.target.value.trim();
                setTerm(e.target.value);
                setActive(-1);
                // Typing is a search, and a chapter without records has nothing to search.
                if (unavailable) {
                  picked.current = false;
                  setCategory("medicines");
                }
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

          <div className="amr-rx-results" key={searching && !unavailable ? "results" : `discovery-${category}`}>
            {unavailable ? <Unavailable category={category} area={unavailable} /> : null}

            <div id={listId} role="listbox" aria-label="Results" className="amr-rx-list">
              {groups.map(renderGroup)}
            </div>

            {unavailable && searching ? (
              <p className="amr-rx-state amr-rx-state-quiet">
                “{needle}” was not searched in this area, because it holds no records.
              </p>
            ) : null}
            {!unavailable && loading && !total ? <p className="amr-rx-state">Searching medicines, conditions and pages…</p> : null}
            {!unavailable && loading && total ? <p className="amr-rx-state amr-rx-state-quiet">Still searching medicines and registered studies…</p> : null}
            {!unavailable && searching && status === "error" ? (
              <p className="amr-rx-state">
                The database could not be reached, so medicines and conditions were not searched. This is not a
                statement that nothing matches. Try again in a moment.
              </p>
            ) : null}
            {!unavailable && searching && status === "ready" && counts[category] === 0 ? (
              <p className="amr-rx-state">
                Nothing in this site’s records matches “{needle}” under {INDEX[at].label}. That is a statement about
                these records, not about any medicine.
                {other ? (
                  <>
                    {" "}
                    <button type="button" className="amr-rx-inline-btn" onClick={() => choose(other.key)}>
                      See {counts[other.key]} under {other.label}
                    </button>
                  </>
                ) : null}
              </p>
            ) : null}
            {category === "medicines" && !searching ? (
              <>
                <p className="amr-rx-state amr-rx-state-quiet">Type two or more letters of a generic or brand name.</p>
                <div className="amr-rx-group">
                  <p className="amr-rx-heading">What each medicine’s dossier holds</p>
                  <DossierContents />
                </div>
              </>
            ) : null}

            {viewAll && !loading && counts[category] > 0 ? (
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
          <Preview option={current} category={category} onOpen={go} />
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

/** The dossier's lettered sections, so a reader knows what a medicine opens onto. */
function DossierContents() {
  return (
    <ol className="amr-rx-sections">
      {DOSSIER_SECTIONS.map((s, i) => (
        <li key={s}>
          <span className="amr-rx-mono">{String.fromCharCode(65 + i)}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}

/** A chapter with no records: said plainly, with what the term does and does not mean here. */
function Unavailable({ category, area }: { category: SearchCategory; area: NonNullable<(typeof UNAVAILABLE)[SearchCategory]> }) {
  return (
    <section aria-labelledby="rx-area-h" className="amr-rx-area">
      <div className="amr-rx-area-head">
        <AreaFigure category={category} />
        <div>
          <EvidenceStatus kind="unavailable" label="Not currently available" />
          <h2 id="rx-area-h" className="amr-rx-area-title">{area.title}</h2>
          <p className="amr-rx-area-lede">{area.lede}</p>
        </div>
      </div>
      <dl className="amr-rx-area-facts">
        {area.facts.map((x) => (
          <div key={x.head}>
            <dt>{x.head}</dt>
            <dd>{x.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * An outline waiting to be filled: an unwritten dossier page, or two empty
 * capsules. Dashed means "not here", as on the dossier's undocked targets.
 */
function AreaFigure({ category }: { category: SearchCategory }) {
  const dashed = { fill: "none", stroke: "var(--color-rule-strong)", strokeWidth: 1.5, strokeDasharray: "4 4" };
  return (
    <svg aria-hidden="true" viewBox="0 0 120 96" width="120" height="96" className="amr-rx-area-figure">
      {category === "ind" ? (
        <>
          <path d="M34 8h38l16 16v64H34Z" {...dashed} />
          <path d="M72 8v16h16" {...dashed} />
          <path d="M44 40h34M44 52h34M44 64h20" stroke="var(--color-rule)" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="78" cy="74" r="7" fill="none" stroke="var(--color-accent)" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <rect x="8" y="34" width="66" height="28" rx="14" {...dashed} transform="rotate(-24 41 48)" />
          <rect x="46" y="34" width="66" height="28" rx="14" {...dashed} transform="rotate(24 79 48)" />
          <circle cx="60" cy="48" r="4" fill="none" stroke="var(--color-accent)" strokeWidth="1.5" />
        </>
      )}
    </svg>
  );
}

/** The preview before anything is chosen, one per chapter. */
const INTRO: Record<SearchCategory, { lede: string; text: string }> = {
  medicines: {
    lede: "Results are places to read, not recommendations.",
    text: "Medicines come from the approved-medicine library, by generic or brand name. Point at a result, or use the arrow keys, to see what it holds.",
  },
  pathogens: {
    lede: "Four bacteria have a model. Other conditions have documents only.",
    text: "Conditions come from registered studies. One without a model shows its documented evidence and never a score.",
  },
  ind: {
    lede: "Registered studies are the nearest records this site holds.",
    text: "They come from ClinicalTrials.gov and name approved medicines. A registration is not an IND, and it does not say a study succeeded.",
  },
  combination: {
    lede: "Approved combination products are listed by ingredient.",
    text: "Where one approved product holds several medicines, each ingredient has its own dossier. That is how the library is organised, not a finding about using them together.",
  },
};

/** The modelled species an option opens, read from its own link. */
function organismOf(o: Option): PathogenKey | undefined {
  const key = o.href?.match(/[?&]pathogen=([a-z]+)/)?.[1];
  return PATHOGEN_KEYS.find((k) => k === key);
}

/** What was chosen, drawn: the medicine's recorded structure, or the species. */
function OptionFigure({ option }: { option: Option }) {
  const [missing, setMissing] = useState(false);
  const organism = organismOf(option);
  if (organism) {
    return (
      <div className="amr-rx-figure" aria-hidden="true">
        <OrganismCell pathogen={organism} size={176} />
      </div>
    );
  }
  const id = option.group === "medicines" ? option.href?.match(/^\/investigate\/([^?#]+)/)?.[1] : undefined;
  // A record without a usable structure shows none, never a stand-in.
  if (!id || missing) return <div className="mt-6" />;
  return (
    <div className="amr-rx-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/structure/${id}?size=sm`} alt={`Chemical structure of ${option.label}`} width={184} height={140} onError={() => setMissing(true)} />
    </div>
  );
}

/** One quiet drawing per chapter, in the shapes the rest of the site uses. */
function IntroFigure({ category }: { category: SearchCategory }) {
  if (category === "pathogens") {
    return (
      <div className="amr-rx-figure" aria-hidden="true">
        <OrganismCell pathogen="mrsa" size={176} />
      </div>
    );
  }
  const empty = category !== "medicines";
  return (
    <div className="amr-rx-figure" aria-hidden="true">
      <svg viewBox="0 0 220 176">
        <g transform="rotate(-32 110 88)" stroke="var(--color-ink)" strokeWidth="2" strokeDasharray={empty ? "6 6" : undefined}>
          <path d="M110 48h52a40 40 0 0 1 0 80h-52Z" fill={empty ? "none" : "var(--color-ink)"} stroke={empty ? undefined : "none"} />
          <path d="M106 48H58a40 40 0 0 0 0 80h48Z" fill={empty ? "none" : "var(--color-raised)"} />
        </g>
      </svg>
    </div>
  );
}

/** Describes the chosen result using only what it carries or what its page states. */
function Preview({ option, category, onOpen }: { option: Option | undefined; category: SearchCategory; onOpen: (o: Option) => void }) {
  if (!option) {
    return (
      <div className="amr-rx-preview-body" key={`intro-${category}`}>
        <p className="amr-rx-kicker">How to read this</p>
        <IntroFigure category={category} />
        <p className="amr-rx-preview-lede">{INTRO[category].lede}</p>
        <p className="amr-rx-preview-text">{INTRO[category].text}</p>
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
        <p className="amr-rx-preview-text">The dossier keeps each kind of evidence in its own section.</p>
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
    act = action(option.href?.includes("#") ? "Read this section" : "Go to the page");
  }

  return (
    <div className="amr-rx-preview-body" key={option.key}>
      <p className="amr-rx-kicker">{kicker}</p>
      <OptionFigure key={option.href} option={option} />
      <p className="amr-rx-preview-title">{option.group === "pathogens" ? option.code : option.label}</p>
      {body}
      {act}
    </div>
  );
}

/**
 * The button in the header that opens the explorer.
 */
export function SearchTrigger() {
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
      onClick={() => openSearch()}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-keyshortcuts="Control+K Meta+K"
      className="amr-rx-trigger"
    >
      <span className="flex-1 text-left">
        Search<span className="sr-only"> medicines and pathogens</span>
      </span>
      <kbd aria-hidden="true" className="amr-rx-kbd">{mac ? "⌘ K" : "Ctrl K"}</kbd>
      <svg aria-hidden="true" viewBox="0 0 32 32" width={36} height={36} className="amr-rx-trigger-lens shrink-0">
        <circle cx="16" cy="16" r="16" fill="var(--color-accent)" />
        <circle cx="15" cy="15" r="4.6" fill="none" stroke="#fffef9" strokeWidth="1.7" />
        <path d="M18.4 18.4 22 22" stroke="#fffef9" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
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
