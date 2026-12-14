"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Item {
  id: string;
  letter: string;
  label: string;
}

const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A sticky glass capsule of section links. A bubble slides to the chapter being
 * read, the capsule scrolls itself so that chapter stays in view, and a hairline
 * fills as the page is read. Links are plain anchors, so it works without
 * JavaScript; the script only adds the scroll-spy, the bubble and the offset
 * that keeps a landed section clear of both sticky bars.
 */
export function GlassNav({ items, label = "Sections of this page" }: { items: Item[]; label?: string }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const [stuck, setStuck] = useState(false);
  const [bubble, setBubble] = useState<{ x: number; w: number } | null>(null);
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const clicked = useRef<number>(0);

  /** Height of everything sticky above a landed section. */
  const stack = useCallback(() => {
    const header = document.querySelector<HTMLElement>("header.amr-header");
    return (header?.offsetHeight ?? 0) + (root.current?.offsetHeight ?? 0) + 16;
  }, []);

  // Keep the capsule just under the site header, whatever height the header wraps to.
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("header.amr-header");
    if (!header || !root.current) return;
    const el = root.current;
    const set = () => el.style.setProperty("--glass-top", `${header.offsetHeight + 10}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  // Scroll-spy: the last section whose top has passed the reading line.
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = stack() + window.innerHeight * 0.3;
      let current = els[0]?.id ?? "";
      for (const e of els) if (e.getBoundingClientRect().top <= line) current = e.id;
      if (performance.now() - clicked.current > 700) setActive(current);
      const top = parseFloat(root.current?.style.getPropertyValue("--glass-top") || "82");
      setStuck((root.current?.getBoundingClientRect().top ?? 99) <= top + 1 && window.scrollY > 40);
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      bar.current?.style.setProperty("transform", `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [items, stack]);

  // Place the bubble under the active link and keep that link in view inside the capsule.
  useEffect(() => {
    const place = () => {
      const t = track.current;
      const a = t?.querySelector<HTMLElement>(`[data-id="${active}"]`);
      if (!t || !a) return;
      setBubble({ x: a.offsetLeft, w: a.offsetWidth });
      const want = a.offsetLeft - (t.clientWidth - a.offsetWidth) / 2;
      if (t.scrollWidth > t.clientWidth) t.scrollTo({ left: want, behavior: prefersReduced() ? "auto" : "smooth" });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [active]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    clicked.current = e.timeStamp;
    setActive(id);
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - stack() + 8,
      behavior: prefersReduced() ? "auto" : "smooth",
    });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav ref={root} aria-label={label} className="amr-glass" data-stuck={stuck ? "" : undefined}>
      <ol ref={track} className="amr-glass-track">
        <span
          aria-hidden="true"
          className="amr-glass-bubble"
          style={bubble ? { transform: `translateX(${bubble.x}px)`, width: bubble.w, opacity: 1 } : undefined}
        />
        {items.map((i) => (
          <li key={i.id} data-id={i.id} className="shrink-0">
            <a
              href={`#${i.id}`}
              onClick={(e) => go(e, i.id)}
              aria-current={active === i.id ? "location" : undefined}
              className="amr-glass-link"
            >
              <span className="amr-glass-num">{i.letter}</span>
              {i.label}
            </a>
          </li>
        ))}
      </ol>
      <span aria-hidden="true" ref={bar} className="amr-glass-progress" />
    </nav>
  );
}
