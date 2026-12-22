import Link from "next/link";

/**
 * The footer. Quiet, like the header: the one sentence every page owes its
 * reader, the places to go, where the records come from and who made it, in
 * plain columns on a card of ink. Beneath them the site's mark rises from the
 * card's lower edge at full width: half a capsule and a molecular ring, which
 * meet as the reader arrives.
 */

const SOURCES = ["FDA Orange Book", "ChEMBL", "ClinicalTrials.gov", "Protein Data Bank"];

const EXPLORE = [
  { href: "/", label: "Overview" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/methodology", label: "Methodology" },
  { href: "/credits", label: "Credits" },
];

const PEOPLE = [
  {
    name: "Ved Chauhan",
    role: "Crafted by",
    links: [
      { label: "GitHub", href: "https://github.com/VED2107" },
      { label: "Portfolio", href: "https://ved.snowbros.me" },
    ],
  },
  {
    name: "Yash Prajapati",
    role: "Contributor",
    links: [{ label: "LinkedIn", href: "https://www.linkedin.com/in/yash-prajapati-a39544324/" }],
  },
];

export function Footer() {
  return (
    <footer className="amr-foot amr-on-ink">
      <div className="mx-auto max-w-[1464px]">
        <div className="amr-foot-cols">
          <p className="amr-foot-say">
            Research prototype,
            <br />
            not medical advice.
          </p>
          <p className="amr-lede amr-foot-wide m-0 text-ink-2 lg:self-end">
            Nothing here shows that a medicine treats a disease. Every candidate is a lead for
            laboratory testing.
          </p>

          <nav aria-label="Footer">
            <p className="amr-foot-label">Explore</p>
            <ul className="amr-foot-list">
              {EXPLORE.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="amr-foot-link">{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="amr-foot-label">Sources</p>
            <ul className="amr-foot-list">
              {SOURCES.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          {PEOPLE.map((p) => (
            <div key={p.name} className="amr-foot-person">
              <p className="amr-foot-label">{p.role}</p>
              <p className="amr-foot-name">{p.name}</p>
              <p className="m-0 mt-4 flex flex-wrap gap-2">
                {p.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer" aria-label={`${p.name}: ${l.label}`} className="amr-foot-pill">
                    <span>{l.label}</span>
                    <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32">
                      <circle cx="16" cy="16" r="16" fill="#b45309" />
                      <path className="amr-foot-out" d="M12 20 20 12M13.4 12H20v6.6" fill="none" stroke="#fffef9" strokeWidth="1.6" />
                    </svg>
                  </a>
                ))}
              </p>
            </div>
          ))}
        </div>

        <p className="m-0 mt-[clamp(28px,3.4vw,48px)] text-[14px] text-muted">
          Computational screening only. No new patient or laboratory experiments were performed.
        </p>
      </div>

      <svg aria-hidden="true" focusable="false" viewBox="19.5 72 217 112" preserveAspectRatio="xMidYMin slice" className="amr-foot-mark">
        <path className="amr-foot-half" d="M131.5 72V184H75.5A56 56 0 0 1 75.5 72Z" fill="#f6f4ef" />
        <path
          className="amr-foot-ring"
          fillRule="evenodd"
          fill="#b45309"
          d="M188 72L236.5 100L236.5 156L188 184L139.5 156L139.5 100ZM188 94L217.44 111L217.44 145L188 162L158.56 145L158.56 111Z"
        />
      </svg>
    </footer>
  );
}
