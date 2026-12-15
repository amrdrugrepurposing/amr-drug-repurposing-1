"""Local model-refinement experiments.

Nothing in this package writes to the production registry, the production
database or the production model artifacts. Experiments read the frozen
dataset version, score the production artifacts and write their own output
under models/experimental/ and docs/reports/experiments/.
"""
