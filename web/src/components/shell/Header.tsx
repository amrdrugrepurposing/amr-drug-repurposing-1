"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { CommandSearch, SearchTrigger } from "@/components/search/CommandSearch";
import { Mark } from "./Mark";
import { MobileMenu } from "./MobileMenu";

const BASE_NAV = [
  { href: "/", label: "Overview" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/methodology", label: "Methodology" },
  { href: "/credits", label: "Credits" },
];
/** Local-only: shown where the docking operations pages exist (see lib/dockingOps). */
const DOCKING_NAV = { href: "/docking", label: "Docking" };

/**
 * Identity, the places to start, and the search trigger. The one search
 * dialog for the whole site is mounted here, so every page shares it and
 * Ctrl K / Cmd K works everywhere.
 *
 * The header is the site's own button at full size: an ink capsule afloat over
 * the page, with an ochre disc at its end that opens the search. A small
 * two-part capsule stands beneath the page you are on, and glides to the one
 * you point at.
 *
 * One row at every width, by design rather than by luck. From lg the pages
 * sit on the page's centre line between equal columns, with the brand and the
 * search holding the edges. Below lg the search folds to its lens; below md the
 * pages fold into the menu.
 */
export function Header({ showDocking = false }: { showDocking?: boolean }) {
  const NAV = showDocking ? [...BASE_NAV, DOCKING_NAV] : BASE_NAV;
  const pathname = usePathname();
  const at = NAV.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  return (
    <header style={{ viewTransitionName: "site-header" }} className="amr-header sticky top-0 z-40">
      <div style={{ ["--n" as string]: NAV.length }} className="amr-header-bar flex items-center justify-between gap-2 md:gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Link href="/" aria-label="AMR Drug Repurposing, Smart Screening: overview" className="amr-brand flex min-h-11 min-w-0 items-center gap-3 justify-self-start no-underline">
          <Mark size={34} className="shrink-0" />
          <span className="whitespace-nowrap font-display text-[16px] font-semibold tracking-[-0.02em] text-[#fffef9] max-[374px]:whitespace-normal max-[374px]:text-[14px] max-[374px]:leading-[1.15] md:max-[899px]:hidden">
            AMR Drug Repurposing
          </span>
        </Link>

        <nav
          aria-label="Main"
          className="amr-navpill relative hidden md:grid"
          style={{
            gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))`,
            ["--at" as string]: Math.max(at, 0),
          }}
          data-none={at < 0 ? "" : undefined}
        >
          <span aria-hidden="true" className="amr-navpill-ink">
            <svg viewBox="0 0 24 8" width="24" height="8">
              <path d="M11 0H4a4 4 0 0 0 0 8h7Z" fill="#fffef9" />
              <path d="M13 0h7a4 4 0 0 1 0 8h-7Z" fill="#e07f2e" />
            </svg>
          </span>
          {NAV.map((item) => {
            const on = NAV[at]?.href === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className="amr-navlink inline-flex min-h-11 items-center justify-center px-3 font-display text-[15px] font-medium tracking-[-0.01em] no-underline lg:px-4"
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="amr-header-search ml-auto min-w-0 md:ml-0 lg:w-full lg:max-w-[176px] xl:max-w-[212px] lg:justify-self-end">
          <SearchTrigger />
        </div>

        {/* Below md the row cannot hold every page legibly; the menu button
            opens them as a bento sheet instead. */}
        <MobileMenu items={NAV} at={at} />
        <CommandSearch />
      </div>
    </header>
  );
}
