"use client";

import { useEffect, useRef, useState } from "react";

interface Item {
  id: string;
  letter: string;
  label: string;
}

const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The chapters of a long page, set as a blister strip: one cell per chapter,
 * each with its number. The site's own grammar carries the state — a solid
 * capsule for a chapter already read, the ochre one for the chapter being read,
 * a dashed outline for one still ahead — so the strip says how far along the
 * reader is without a separate progress bar.
 *
 * Links are plain anchors and work without JavaScript. The script adds the
 * scroll-spy and the offset that keeps a landed chapter clear of both sticky
 * bars. The spy is an IntersectionObserver reading the rectangles the browser
 * hands it, so scrolling costs no layout of ours.
 */
export function GlassNav({ items, label = "Sections of this page" }: { items: Item[]; label?: string }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const at = Math.max(0, items.findIndex((i) => i.id === active));

  /** Height of everything sticky above a landed chapter. */
  const stack = () => {
    const header = document.querySelector<HTMLElement>("header.amr-header");
    return (header?.offsetHeight ?? 0) + (root.current?.offsetHeight ?? 0) + 16;
  };

  // Sit just under the site header, whatever height it is.
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("header.amr-header");
    const el = root.current;
    if (!header || !el) return;
    const set = () => el.style.setProperty("--glass-top", `${header.offsetHeight + 8}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  // The chapter being read: the last one whose top has passed the reading line.
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (els.length === 0) return;
    const tops = new Map<string, number>();
    let quiet = 0;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) tops.set(e.target.id, e.boundingClientRect.top);
        if (performance.now() < quiet) return;
        let current = els[0].id;
        for (const e of els) if ((tops.get(e.id) ?? Infinity) <= window.innerHeight * 0.34) current = e.id;
        setActive(current);
      },
      // One callback per chapter edge crossed, at a handful of points each, is
      // enough to follow the reader and costs nothing in between.
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    for (const e of els) io.observe(e);
    const hold = () => {
      quiet = performance.now() + 700;
    };
    window.addEventListener("amr-chapter-jump", hold);
    return () => {
      io.disconnect();
      window.removeEventListener("amr-chapter-jump", hold);
    };
  }, [items]);

  // Keep the chapter being read inside the strip when the strip has to scroll.
  useEffect(() => {
    const t = track.current;
    const a = t?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!t || !a || t.scrollWidth <= t.clientWidth) return;
    t.scrollTo({ left: a.offsetLeft - (t.clientWidth - a.offsetWidth) / 2, behavior: prefersReduced() ? "auto" : "smooth" });
  }, [active]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    setActive(id);
    window.dispatchEvent(new Event("amr-chapter-jump"));
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - stack() + 8,
      behavior: prefersReduced() ? "auto" : "smooth",
    });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav ref={root} aria-label={label} className="amr-strip" style={{ ["--at" as string]: at }}>
      <p className="amr-strip-of" aria-hidden="true">
        <span>{items[at]?.letter}</span>/{items.length}
      </p>
      <ol ref={track} className="amr-strip-track">
        {items.map((i, k) => (
          <li key={i.id} data-id={i.id} data-state={k < at ? "read" : k === at ? "here" : undefined}>
            <a href={`#${i.id}`} onClick={(e) => go(e, i.id)} aria-current={active === i.id ? "location" : undefined}>
              <span className="amr-strip-num">{i.letter}</span>
              <span className="amr-strip-label">{i.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
