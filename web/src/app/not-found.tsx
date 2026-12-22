import Link from "next/link";

import { SearchButton } from "@/components/search/AskCapsule";

export const metadata = { title: "Page not found · AMR Drug Repurposing" };

/**
 * A page that does not exist, or a record this site does not hold: a 404 whose
 * zero is a capsule that opens and turns out to be empty. As everywhere on the
 * site, the dashed line stands for what is not there.
 *
 * The distinction matters here more than on most sites: "we hold no record
 * under that address" is not "this medicine has no evidence" and not "this
 * model does not exist". The wording keeps those apart, and offers two ways to
 * carry on.
 */
export default function NotFound() {
  return (
    <main className="amr-lost mx-auto max-w-shell px-4 md:px-8 lg:px-12">
      <p className="amr-lost-code">
        <span className="sr-only">Error 404</span>
        <span aria-hidden="true">4</span>
        <svg aria-hidden="true" focusable="false" viewBox="0 0 120 260">
          <path d="M12 82V178M108 82V178" fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeDasharray="7 7" />
          <path className="amr-lost-cap" d="M10 130V60a50 50 0 0 1 100 0v70Z" fill="var(--color-accent)" />
          <path className="amr-lost-body" d="M10 130v70a50 50 0 0 0 100 0v-70Z" fill="var(--color-ink)" />
        </svg>
        <span aria-hidden="true">4</span>
      </p>

      <div className="grid gap-x-16 gap-y-6 border-t border-ink pt-7 lg:grid-cols-2">
        <h1 className="amr-display-3 m-0 max-w-[18ch] text-ink">This site holds no record at that address.</h1>
        <div>
          <p className="m-0 max-w-[58ch] text-[17px] leading-relaxed text-ink-2">
            Either the address is wrong, or the medicine, model or docking job it names is not in this
            database. That is a statement about this site&rsquo;s records, not about the medicine: it
            is not &ldquo;no evidence found&rdquo;, and it is not &ldquo;no effect&rdquo;.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <SearchButton />
            <Link href="/" className="amr-btn-quiet">
              Back to the overview
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
