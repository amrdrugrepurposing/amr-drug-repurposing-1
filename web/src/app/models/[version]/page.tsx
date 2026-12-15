import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ModelCard } from "@/components/evidence/ModelCard";
import { Page as PageShell } from "@/components/primitives";
import { getPathogens } from "@/lib/queries/core";
import { getActiveModels, getModelCoverage } from "@/lib/queries/models";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ version: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { version } = await params;
  return {
    title: `Model card ${version} · AMR Drug Repurposing`,
    description:
      "The stored record for one production model: provenance, held-out evaluation, calibration and limits.",
  };
}

/**
 * One model card at its own address, so a score on a medicine page can link
 * straight to the record behind it. Everything shown is read from the stored
 * `model_versions` row; nothing is written per model here.
 */
export default async function ModelCardPage({ params }: Props) {
  const { version } = await params;
  const [models, coverage, pathogens] = await Promise.all([
    getActiveModels(),
    getModelCoverage().catch(() => null),
    getPathogens(),
  ]);

  const model = models.find((m) => m.version === version);
  if (!model) notFound();

  const c = coverage?.find((x) => x.modelVersion === model.version);
  const pathogen = pathogens.find((p) => p.key === model.pathogenKey);

  return (
    <PageShell>
      <p className="m-0 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
        Production model card
      </p>
      <h1 className="m-0 mt-2 font-display text-[clamp(30px,4.4vw,52px)] font-semibold leading-[1.03] tracking-[-0.03em] text-ink">
        {model.version}
      </h1>
      <p className="m-0 mt-4 max-w-[58ch] font-body text-[16px] leading-[1.55] text-ink-2">
        The stored record for the model that scores {pathogen?.label ?? model.pathogenKey}. Its
        figures come from the model registry, so they cannot drift from the model they describe. A
        score from this model is a model score, not a probability that a medicine treats an
        infection.
      </p>

      <div className="mt-10">
        <ModelCard
          model={model}
          pathogen={pathogen}
          coverage={c ? { scored: c.scored, inTraining: c.inTraining } : undefined}
        />
      </div>

      <nav aria-label="Other model cards" className="mt-10">
        <p className="m-0 font-display text-[14px] font-semibold text-ink">The other models</p>
        <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0">
          {models
            .filter((m) => m.version !== model.version)
            .map((m) => (
              <li key={m.version}>
                <Link href={`/models/${m.version}`} className="amr-btn-quiet font-mono text-[12px]">
                  {m.version}
                </Link>
              </li>
            ))}
        </ul>
      </nav>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/methodology#models" className="amr-btn">
          Back to methodology <span data-arrow aria-hidden="true">→</span>
        </Link>
      </div>
    </PageShell>
  );
}
