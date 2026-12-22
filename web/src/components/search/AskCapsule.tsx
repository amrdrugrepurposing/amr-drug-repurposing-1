"use client";

import { useEffect, useRef, useState } from "react";

import { openSearch } from "./CommandSearch";

/** What can be asked about, one of each kind the search answers. */
const ASKS = [
  { kind: "a medicine", word: "Posaconazole" },
  { kind: "a condition", word: "Tuberculosis" },
  { kind: "a pathogen", word: "E. coli" },
  { kind: "a medicine", word: "Oxytocin" },
  { kind: "anything", word: "Your question" },
];

/**
 * The search as one great capsule: the question in one half, the answer's door
 * in the other. The examples run through once when it is first seen, and rest
 * on the reader's own question. Pressing it opens the research explorer.
 */
export function AskCapsule() {
  const ref = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState(ASKS.length - 1);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        let i = 0;
        setAt(0);
        timer = window.setInterval(() => {
          setAt(++i);
          if (i >= ASKS.length - 1) window.clearInterval(timer);
        }, 1500);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => openSearch()}
      aria-haspopup="dialog"
      aria-label="Search medicines and pathogens"
      className="amr-ask"
    >
      <span className="amr-ask-word" aria-hidden="true">
        <span className="block text-[clamp(14px,1.3vw,18px)] text-ink-2">Ask about {ASKS[at].kind}</span>
        <span key={at} className="amr-ask-term">
          {ASKS[at].word}
        </span>
      </span>
      <span className="amr-ask-go" aria-hidden="true">
        <span className="hidden sm:inline">Search</span>
        <AskLens />
      </span>
    </button>
  );
}

/** The lens on its ochre disc, as on every other call to action. */
export function AskLens() {
  return (
    <span className="amr-ask-lens" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="44%" height="44%">
        <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** The same door as a plain button, for pages where the search is one way on. */
export function SearchButton() {
  return (
    <button type="button" onClick={() => openSearch()} aria-haspopup="dialog" className="amr-btn">
      Search the medicines <span data-arrow aria-hidden="true">→</span>
    </button>
  );
}
