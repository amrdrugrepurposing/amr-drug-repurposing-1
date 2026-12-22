"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Mark } from "./Mark";

type Item = { href: string; label: string };

/** One line under each page's name in the menu. */
const NOTES: Record<string, string> = {
  "/": "What this project is, in one page",
  "/dashboard": "Counts, coverage and registered studies",
  "/methodology": "Sources, models, evidence and limits",
  "/credits": "The people, sources and software",
  "/docking": "Local docking operations",
};

/**
 * The navigation on a phone: a capsule button whose two lines fold into a
 * cross, opening every page as a bento sheet. The first tile, the overview,
 * is the large ink one; the page you are on carries the ochre dot.
 *
 * A native modal <dialog>: it traps focus, closes on Escape and returns focus
 * to the button by itself. It also closes when a link changes the page.
 */
export function MobileMenu({ items, at }: { items: Item[]; at: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    ref.current?.close();
  }, [pathname]);

  const toggle = () => {
    const d = ref.current;
    if (!d) return;
    if (d.open) d.close();
    else d.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="amr-menu"
        className="amr-menu-btn inline-flex shrink-0 min-h-11 min-w-11 items-center justify-center gap-2.5 rounded-full border border-rule-strong bg-raised px-3 font-display text-[13px] font-semibold text-ink min-[440px]:pl-4 md:hidden"
      >
        <span className="max-[439px]:sr-only">Menu</span>
        <span aria-hidden="true" className="amr-menu-icon" data-open={open ? "" : undefined}>
          <span />
          <span />
        </span>
      </button>

      <dialog
        id="amr-menu"
        ref={ref}
        aria-label="Site menu"
        onClose={() => setOpen(false)}
        onToggle={(e) => setOpen((e.target as HTMLDialogElement).open)}
        onClick={(e) => {
          // A tap on the sheet's own padding (not a tile) closes it.
          if (e.target === e.currentTarget) ref.current?.close();
        }}
        className="amr-menu m-0 h-dvh max-h-none w-full max-w-none bg-paper p-0 text-ink md:hidden"
      >
        <div className="flex min-h-full flex-col px-4 pb-8 pt-3">
          <div className="flex items-center gap-3">
            <Mark size={36} className="rounded-full" />
            <span className="font-display text-[15px] font-semibold tracking-[-0.01em]">AMR Drug Repurposing</span>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="ml-auto inline-flex min-h-11 items-center gap-2.5 rounded-full border border-rule-strong bg-raised pl-4 pr-3 font-display text-[13px] font-semibold text-ink"
            >
              Close
              <span aria-hidden="true" className="amr-menu-icon" data-open="">
                <span />
                <span />
              </span>
            </button>
          </div>

          <nav aria-label="Pages" className="mt-6">
            <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0">
              {items.map((item, i) => {
                const on = i === at;
                const first = i === 0;
                // An even count leaves the last tile alone on its row: it takes the whole row.
                const wide = first || (i === items.length - 1 && items.length % 2 === 0);
                return (
                  <li key={item.href} className={`amr-menu-tile ${wide ? "col-span-2" : ""}`} style={{ ["--i" as string]: i }}>
                    <Link
                      href={item.href}
                      aria-current={on ? "page" : undefined}
                      onClick={() => ref.current?.close()}
                      className={`relative flex h-full flex-col rounded-card border p-4 no-underline ${
                        first ? "min-h-[150px] border-ink bg-ink text-paper" : "min-h-[124px] border-rule bg-raised text-ink"
                      }`}
                    >
                      <span className={`font-mono text-[11px] tabular-nums ${first ? "text-paper/60" : "text-muted"}`}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {on ? <span aria-hidden="true" className="absolute right-4 top-4 h-2 w-2 rounded-full bg-accent" /> : null}
                      <span className={`mt-auto font-display font-semibold leading-none tracking-[-0.03em] ${first ? "text-[34px]" : "text-[22px]"}`}>
                        {item.label}
                      </span>
                      <span className={`mt-2 text-[12.5px] leading-snug ${first ? "text-paper/70" : "text-ink-2"}`}>{NOTES[item.href]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <p className="m-0 mt-auto pt-8 font-mono text-[11px] leading-relaxed text-muted">
            Research prototype. Computational screening only; nothing here establishes that a medicine treats a disease.
          </p>
        </div>
      </dialog>
    </>
  );
}
