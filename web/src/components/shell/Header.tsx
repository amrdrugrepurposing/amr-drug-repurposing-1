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
 * Built from the site's one action shape, the capsule: the brand sits in a
 * capsule chip with the mark, and the navigation is a capsule switch whose ink
 * pill slides to the page you are on. A hairline along the lower edge fills as
 * the page is read.
 *
 * One row at every width, by design rather than by luck. From lg the capsule
 * sits on the page's centre line between equal columns, with the brand and the
 * search holding the edges. Below lg the search folds to its lens; below md the
 * capsule folds into the menu.
 */
export function Header({ showDocking = false }: { showDocking?: boolean }) {
  const NAV = showDocking ? [...BASE_NAV, DOCKING_NAV] : BASE_NAV;
  const pathname = usePathname();
  const at = NAV.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className="amr-header sticky top-0 z-40 border-b border-rule bg-[rgba(246,244,239,0.94)] backdrop-blur-[8px]"
    >
      <span aria-hidden="true" className="amr-progress" />
      <div className="mx-auto flex max-w-shell items-center justify-between gap-2 px-4 py-2 md:gap-4 md:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-5 lg:px-12">
        <Link href="/" aria-label="AMR Drug Repurposing, Smart Screening: overview" className="amr-brand flex min-h-11 min-w-0 items-center gap-2.5 justify-self-start rounded-full no-underline sm:gap-3">
          <Mark size={36} className="shrink-0 rounded-full" />
          <span className="flex min-w-0 flex-col leading-none lg:pr-3">
            <span className="font-display text-[14px] font-semibold tracking-[-0.01em] text-ink max-[374px]:max-w-[10ch] max-[374px]:leading-[1.1] sm:text-[15px]">
              AMR Drug Repurposing
            </span>
            <span className="mt-1.5 flex items-center gap-1.5 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.14em] text-muted max-[374px]:hidden">
              Smart Screening
              <span aria-hidden="true" className="hidden h-px w-3 bg-rule-strong xl:block" />
              <span className="hidden normal-case tracking-normal xl:inline">research prototype</span>
            </span>
          </span>
        </Link>

        <nav
          aria-label="Main"
          className="amr-navpill relative hidden rounded-full md:grid"
          style={{
            gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))`,
            ["--at" as string]: Math.max(at, 0),
            ["--n" as string]: NAV.length,
          }}
          data-none={at < 0 ? "" : undefined}
        >
          <span aria-hidden="true" className="amr-navpill-ink" />
          {NAV.map((item) => {
            const on = NAV[at]?.href === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className="amr-navlink relative z-[1] inline-flex min-h-11 items-center justify-center rounded-full px-2.5 text-center font-display text-[13px] font-semibold leading-tight no-underline lg:px-3 xl:px-5"
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="amr-header-search ml-auto min-w-0 md:ml-0 lg:w-full lg:max-w-[400px] lg:justify-self-end">
          <SearchTrigger />
        </div>

        {/* Below md the capsule switch cannot hold every page legibly; the menu
            button opens them as a bento sheet instead. */}
        <MobileMenu items={NAV} at={at} />
        <CommandSearch />
      </div>
    </header>
  );
}
