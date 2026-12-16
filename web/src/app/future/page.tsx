import type { Metadata } from "next";
import Link from "next/link";

import { GlassNav } from "@/components/evidence/GlassNav";
import { PageSection } from "@/components/evidence/PageSection";
import { ConceptFrame, ItemGrid, Outline, Roadmap, StatusChip } from "@/components/future";
import { ComputeArchitecture, EcosystemArchitecture } from "@/components/future/diagrams";
import { Page } from "@/components/primitives";
import { InkCard, Orbit } from "@/components/story/InkCard";
import {
  COMMERCIAL_DIRECTIONS,
  COMPUTE_DIRECTIONS,
  ECOSYSTEM,
  RESEARCH_DIRECTIONS,
  ROADMAP,
  STUDIO_CAPABILITIES,
} from "@/lib/future";

export const metadata: Metadata = {
  title: "Future Vision · AMR Drug Repurposing",
  description:
    "Where the project aims to go: explainable research intelligence, standalone software, governed compute and institutional collaboration. Research directions, not delivered features.",
};

/**
 * The Future Vision page. Everything here is a plan or a research direction.
 * Status words come from `lib/evidence.ts`; the tiles come from `lib/future.ts`,
 * which is tested so a planned capability cannot read as a delivered one.
 * No dates, benchmarks, partners or fake dashboards: none is documented.
 */
export default function Future() {
  const nav = [
    { id: "vision", letter: "1", label: "Vision" },
    { id: "intelligence", letter: "2", label: "Intelligence" },
    { id: "ecosystem", letter: "3", label: "Ecosystem" },
    { id: "studio", letter: "4", label: "Studio" },
    { id: "compute", letter: "5", label: "Compute" },
    { id: "collaboration", letter: "6", label: "Collaboration" },
    { id: "roadmap", letter: "7", label: "Roadmap" },
    { id: "responsibility", letter: "8", label: "Responsibility" },
  ];

  return (
    <Page>
      <InkCard kicker="Future vision" figure={<Orbit />}>
        <h1 className="m-0 mt-6 max-w-[16ch] text-balance font-display text-[clamp(38px,5.4vw,76px)] font-semibold leading-[0.98] tracking-[-0.04em]">
          Beyond Screening. Towards a Global Drug Intelligence <span className="amr-ink-ochre">Ecosystem.</span>
        </h1>
        <p className="m-0 mt-7 max-w-[46ch] font-body text-[17px] leading-[1.55] text-paper/75">
          An ambition, not an inventory. Only the research prototype and this website exist today.
        </p>
      </InkCard>
      <ul className="m-0 mt-6 flex list-none flex-wrap gap-x-5 gap-y-2 p-0" aria-label="Status words used on this page">
        {(["implemented", "in-development", "planned", "research-concept", "requires-validation"] as const).map((s) => (
          <li key={s}>
            <StatusChip status={s} />
          </li>
        ))}
      </ul>

      <GlassNav items={nav} />

      <div className="mt-20 grid gap-28">
        <PageSection id="vision" nav={nav} title="Medicine knowledge is scattered." lead="Labels, classifications, papers and registries each speak differently. Reading them together, with every claim labelled by kind, is what this project is for. No global figure is claimed.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="amr-card p-7">
              <p className="m-0 font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">Exists today</p>
              <p className="m-0 mt-2 text-[15px] leading-snug text-ink-2">Four models. CPU docking. This website.</p>
              <div className="mt-4"><StatusChip status="implemented" /></div>
            </div>
            <div className="amr-card p-7">
              <p className="m-0 font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">Does not exist yet</p>
              <p className="m-0 mt-2 text-[15px] leading-snug text-ink-2">Explanations, independent validation, software, cloud, partners.</p>
              <div className="mt-4"><StatusChip status="planned" /></div>
            </div>
          </div>
        </PageSection>

        <PageSection id="intelligence" nav={nav} title="Next-generation intelligence." lead="Directions for the science. None is a validated method.">
          <ItemGrid items={RESEARCH_DIRECTIONS} lead cols={2} />
        </PageSection>

        <PageSection id="ecosystem" nav={nav} title="One platform, eight working names." lead="Proposed product divisions. Not finalised. Only the website is built.">
          <ItemGrid items={ECOSYSTEM} lead cols={4} />
          <div className="mt-10">
            <EcosystemArchitecture />
          </div>
        </PageSection>

        <PageSection id="studio" nav={nav} title="AMR Studio." lead="A researcher workspace, not a packaged website. Institutional and developer features are later concepts.">
          <ConceptFrame title="Layout concept">
            <div className="grid gap-3 md:grid-cols-[140px_minmax(0,1fr)_160px]">
              <div className="grid content-start gap-3">
                <Outline label="Projects" />
                <Outline label="Medicines" />
                <Outline label="Models" />
              </div>
              <div className="grid gap-3">
                <Outline label="Evidence view" className="min-h-[96px]" />
                <div className="grid grid-cols-2 gap-3">
                  <Outline label="Model transparency" />
                  <Outline label="Molecular view" />
                </div>
              </div>
              <div className="grid content-start gap-3">
                <Outline label="Compute health" />
                <Outline label="Provenance" />
              </div>
            </div>
          </ConceptFrame>
          <div className="mt-4">
            <ItemGrid items={STUDIO_CAPABILITIES} />
          </div>
        </PageSection>

        <PageSection id="compute" nav={nav} title="Beyond CPU. A New Era of Computational Research." lead="Faster is not the same as right. No engine is chosen, installed or benchmarked, and no speed or cost figure exists.">
          <ItemGrid items={COMPUTE_DIRECTIONS} lead cols={2} />
          <div className="mt-10">
            <ComputeArchitecture />
          </div>
        </PageSection>

        <PageSection id="collaboration" nav={nav} title="Built to be checked, and to last." lead="No partnership, licence or revenue exists. These are possibilities only.">
          <ItemGrid
            items={[
              { title: "Independent review", body: "Universities, laboratories and reviewers checking the work.", status: "planned" },
              ...COMMERCIAL_DIRECTIONS,
            ]}
            cols={3}
          />
        </PageSection>

        <PageSection id="roadmap" nav={nav} title="The road, in order." lead="Stages, not a schedule.">
          <Roadmap stages={ROADMAP} />
        </PageSection>

        <PageSection id="responsibility" nav={nav} title="Responsibility comes first.">
          <p className="m-0 max-w-[40ch] font-display text-[clamp(22px,2.8vw,34px)] font-medium leading-[1.2] tracking-[-0.025em] text-ink">
            A score is a reason to run an experiment, not a reason to treat a person.
          </p>
          <p className="m-0 mt-5 max-w-[56ch] text-[15px] leading-relaxed text-ink-2">
            Evidence is labelled by kind. Gaps are shown beside what is known. Training recall is never called
            validation. Anything near a patient needs independent scientific, clinical and ethical review first. Today&rsquo;s
            limits are on the <Link href="/methodology#evaluation">methodology page</Link>.
          </p>
        </PageSection>
      </div>
    </Page>
  );
}
