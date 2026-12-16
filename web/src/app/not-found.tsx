import Link from "next/link";

import { Mark } from "@/components/shell/Mark";

/**
 * A page that does not exist, or a record this site does not hold.
 *
 * The distinction matters here more than on most sites: "we hold no record
 * under that address" is not "this medicine has no evidence" and not "this
 * model does not exist". The wording keeps those apart, and offers the two
 * places a reader can carry on from.
 */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-shell px-4 py-16 md:px-8 md:py-24 lg:px-12">
      <div className="max-w-[68ch]">
        {/* The mark says which site this is: a reader who lands here from a
            broken link may never have seen the rest of it. */}
        <div className="mb-7 flex items-center gap-3">
          <Mark size={40} className="rounded-full" />
          <span className="font-display text-[15px] font-semibold text-ink">AMR Drug Repurposing</span>
        </div>
        <p className="m-0 mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          Not found
        </p>
        <h1 className="m-0 font-display text-[clamp(26px,3vw,40px)] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
          This site holds no record at that address.
        </h1>
        <p className="m-0 mt-5 text-[16px] leading-relaxed text-ink-2">
          Either the address is wrong, or the medicine, model or docking job it names is not in this
          database. That is a statement about this site&rsquo;s records, not about the medicine: it
          is not &ldquo;no evidence found&rdquo;, and it is not &ldquo;no effect&rdquo;.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/investigate" className="amr-btn">
            Search the medicines <span data-arrow aria-hidden="true">→</span>
          </Link>
          <Link href="/" className="amr-btn-quiet">
            Back to the overview
          </Link>
        </div>
      </div>
    </main>
  );
}
