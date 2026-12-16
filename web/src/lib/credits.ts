/**
 * Everything the credits page says, in one typed place. Order is the owner's:
 * the co-founders first, then the technical lead, then contributors.
 *
 * Every line here is sourced. People and roles are as the project owner stated
 * them (Task 003E, 2026-12-16), with programme and college taken from each
 * person's own CV. Dates come from the repository's history and the model
 * manifest. Nothing that could not be checked is published: no contact
 * details, no photographs, no mentor or institution names the owner has not
 * confirmed (see TASK_003E_FINAL_CRAFTSMANSHIP_REPORT.md, "Owner confirmation").
 */

export type Person = {
  name: string;
  monogram: string;
  /** The role, in the owner's words. */
  role: string;
  /** What they did on this project. Only documented work. */
  work?: string;
  /** Programme and college, from the person's own CV. */
  study?: string;
  links?: { label: string; href: string }[];
};

export const LEAD: Person = {
  name: "Ved Chauhan",
  monogram: "VC",
  role: "Technical lead and principal engineer",
  work:
    "Designed and built the platform end to end: the data pipeline, the model training and scoring code, the batch docking system and its database, and this website. Also part of the research.",
  study: "B.Tech Computer Engineering, U.V. Patel College of Engineering, Ganpat University",
  links: [
    { label: "GitHub", href: "https://github.com/VED2107" },
    { label: "Portfolio", href: "https://ved.snowbros.me" },
  ],
};

export const FOUNDERS: Person[] = [
  {
    name: "Kush Patel",
    monogram: "KP",
    role: "Co-founder, research",
    study: "B.Pharm, S.K. Patel College of Pharmaceutical Education and Research, Ganpat University",
  },
  {
    name: "Aryan Modi",
    monogram: "AM",
    role: "Co-founder, research",
    study: "B.Pharm, S.K. Patel College of Pharmaceutical Education and Research, Ganpat University",
  },
];

/** Said once for both co-founders, under their names. */
export const FOUNDERS_WORK =
  "The pharmaceutical research behind the project. Together they presented it at the Research Conclave 2026, Ganpat University, where it took second prize.";

export const CONTRIBUTORS: Person[] = [
  {
    name: "Yash Prajapati",
    monogram: "YP",
    role: "Contributor",
    links: [{ label: "LinkedIn", href: "https://www.linkedin.com/in/yash-prajapati-a39544324/" }],
  },
];

/** The three kinds of work, each tied to what was actually built or done. */
export const DISCIPLINES = [
  {
    key: "research",
    name: "Research",
    line: "The question, and the evidence it is answered against.",
    work: [
      "The research question: which approved medicines might act against four drug-resistant bacteria",
      "Laboratory measurements from published literature, read as labels",
      "Approved-use, registry and classification records for every medicine",
      "The limits the site states beside every result",
    ],
  },
  {
    key: "engineering",
    name: "Engineering",
    line: "The systems that read, score and dock, and keep their records.",
    work: [
      "A data pipeline from public sources to one database",
      "Four random-forest models, one per pathogen, with stored provenance",
      "Batch docking: a queue of every medicine against every target",
      "A website that reads the database on every request",
    ],
  },
  {
    key: "design",
    name: "Design",
    line: "How a non-specialist tells one kind of statement from another.",
    work: [
      "Evidence marks drawn as shapes as well as colours",
      "A model score that is never shown as a clinical probability",
      "Diagrams that say they are schematic",
      "Keyboard, screen-reader and reduced-motion support",
    ],
  },
] as const;

/** Recognition, as the team members' own CVs record it. */
export const RECOGNITION = [
  { what: "Second prize", where: "Research Conclave 2026, Ganpat University", note: "For this project, AI-driven drug repurposing, presented by co-founders Kush Patel and Aryan Modi" },
  { what: "Letter of Appreciation", where: "Ganpat University", note: "For the project, recorded on the technical lead's CV" },
] as const;

export type Resource = {
  name: string;
  by: string;
  role: string;
  href: string;
  /** The attribution or licence the provider asks for, where it asks for one. */
  terms?: string;
};

/** Public scientific resources the project reads. Use implies no endorsement. */
export const RESOURCES: { group: string; items: Resource[] }[] = [
  {
    group: "Molecules and laboratory measurements",
    items: [
      {
        name: "ChEMBL",
        by: "EMBL-EBI",
        role: "Bioactive molecules and the published laboratory measurements the models learn from; WHO ATC codes for each medicine.",
        href: "https://www.ebi.ac.uk/chembl/",
        terms: "Data under CC BY-SA 3.0.",
      },
    ],
  },
  {
    group: "Approved medicines",
    items: [
      {
        name: "Orange Book",
        by: "U.S. Food and Drug Administration",
        role: "The library of approved medicines that is screened.",
        href: "https://www.fda.gov/drugs/drug-approvals-and-databases/approved-drug-products-therapeutic-equivalence-evaluations-orange-book",
      },
      {
        name: "openFDA",
        by: "U.S. Food and Drug Administration",
        role: "Pharmacologic classes, used with ATC codes to set existing antimicrobials aside.",
        href: "https://open.fda.gov/",
      },
      {
        name: "ATC classification",
        by: "WHO Collaborating Centre for Drug Statistics Methodology",
        role: "The therapeutic groups behind “already an antimicrobial” and the related-medicine lists, read through ChEMBL.",
        href: "https://atcddd.fhi.no/",
      },
    ],
  },
  {
    group: "Proteins",
    items: [
      {
        name: "Protein Data Bank",
        by: "RCSB PDB",
        role: "The experimentally solved protein structures each medicine is docked against.",
        href: "https://www.rcsb.org/",
        terms: "Cite the structure's primary publication and the PDB (Berman et al., 2000).",
      },
      {
        name: "UniProt",
        by: "UniProt Consortium",
        role: "The protein identifier recorded for each docking target.",
        href: "https://www.uniprot.org/",
        terms: "Data under CC BY 4.0.",
      },
    ],
  },
  {
    group: "Registered studies",
    items: [
      {
        name: "ClinicalTrials.gov",
        by: "U.S. National Library of Medicine",
        role: "Registered clinical studies for each medicine. A registration is not a result.",
        href: "https://clinicaltrials.gov/",
      },
    ],
  },
];

export type Tool = { name: string; use: string; licence: string; href: string };

/** The software stack, as the repository declares it (package.json, pyproject.toml). */
export const STACK: { group: string; items: Tool[] }[] = [
  {
    group: "Scientific computing",
    items: [
      { name: "RDKit", use: "Structure standardisation, fingerprints, drawings", licence: "BSD-3-Clause", href: "https://www.rdkit.org/" },
      { name: "scikit-learn", use: "The four random-forest models", licence: "BSD-3-Clause", href: "https://scikit-learn.org/" },
      { name: "AutoDock Vina 1.2.5", use: "Molecular docking", licence: "Apache-2.0", href: "https://vina.scripps.edu/" },
      { name: "Meeko", use: "Ligand preparation for docking", licence: "LGPL-2.1", href: "https://github.com/forlilab/Meeko" },
      { name: "Gemmi", use: "Reading protein structure files", licence: "MPL-2.0", href: "https://gemmi.readthedocs.io/" },
      { name: "NumPy, pandas, SciPy", use: "Numerical work in the pipeline", licence: "BSD-3-Clause", href: "https://numpy.org/" },
    ],
  },
  {
    group: "Application",
    items: [
      { name: "Next.js", use: "The website", licence: "MIT", href: "https://nextjs.org/" },
      { name: "React", use: "Interface components", licence: "MIT", href: "https://react.dev/" },
      { name: "TypeScript", use: "The website's language", licence: "Apache-2.0", href: "https://www.typescriptlang.org/" },
      { name: "Python", use: "The research pipeline and workers", licence: "PSF License", href: "https://www.python.org/" },
    ],
  },
  {
    group: "Data",
    items: [
      { name: "PostgreSQL", use: "The research database and docking queue", licence: "PostgreSQL License", href: "https://www.postgresql.org/" },
      { name: "Supabase", use: "Hosted Postgres", licence: "Service", href: "https://supabase.com/" },
    ],
  },
  {
    group: "Design",
    items: [
      { name: "Tailwind CSS", use: "Styling", licence: "MIT", href: "https://tailwindcss.com/" },
      { name: "Bricolage Grotesque", use: "Headings and figures", licence: "SIL OFL 1.1", href: "https://fonts.google.com/specimen/Bricolage+Grotesque" },
      { name: "Literata", use: "Reading text", licence: "SIL OFL 1.1", href: "https://fonts.google.com/specimen/Literata" },
      { name: "Geist Mono", use: "Identifiers and labels", licence: "SIL OFL 1.1", href: "https://vercel.com/font" },
    ],
  },
  {
    group: "Delivery",
    items: [
      { name: "Vercel", use: "Hosting the website", licence: "Service", href: "https://vercel.com/" },
      { name: "Docker", use: "The docking and update workers", licence: "Apache-2.0", href: "https://www.docker.com/" },
    ],
  },
];

/** The project's path, from the repository's history and the model manifest. */
export const JOURNEY = [
  {
    n: "01",
    title: "The research question",
    when: "2026",
    text: "Could a medicine that is already approved for something else also act against a drug-resistant bacterium? Asked for the pharmacy college of Ganpat University.",
    status: "done" as const,
  },
  {
    n: "02",
    title: "The scientific foundation",
    when: "21 Sep 2026",
    text: "Four models trained, one per pathogen, on laboratory measurements from ChEMBL. The versions the site uses today date from this day.",
    status: "done" as const,
  },
  {
    n: "03",
    title: "The computational platform",
    when: "22 Sep – 3 Oct 2026",
    text: "The research system placed under version control, then batch docking: every approved medicine against one solved protein per pathogen, from a shared queue.",
    status: "done" as const,
  },
  {
    n: "04",
    title: "The web experience",
    when: "Sep – Oct 2026",
    text: "The website reduced to a search and an investigation view, then given the presentation's figures, diagrams and method.",
    status: "done" as const,
  },
  {
    n: "05",
    title: "AMR Intelligence 2.0",
    when: "14 – 16 Dec 2026",
    text: "Methodology and model cards, a rebuilt medicine dossier, the Research Explorer, security hardening, and one art direction across the site.",
    status: "done" as const,
  },
  {
    n: "06",
    title: "The road ahead",
    when: "Planned",
    text: "Independent review, broader evidence and the products described on the vision page. Directions, not results.",
    status: "planned" as const,
  },
];
