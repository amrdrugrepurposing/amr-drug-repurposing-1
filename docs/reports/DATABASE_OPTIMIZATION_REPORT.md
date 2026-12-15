# Database optimization report

**Date:** 2026-12-15
**Scope:** The Supabase Postgres database the website reads.
**Status:** Measured and proposed. **Nothing was applied.** No schema was changed, no row was
written, and no index exists that did not exist before this work.

Evidence was gathered with `EXPLAIN` only — plan costs, with no `ANALYZE`, so no query under test
was executed — plus timings of the pages themselves over HTTP.

---

## 1. Where the time goes

Page timings against the local dev server, warm, two runs each:

| Request | Run 1 | Run 2 |
| --- | --- | --- |
| `/dashboard` | 2.15 s | 1.67 s |
| `/investigate?pathogen=mrsa` | 0.99 s | 1.11 s |
| `/investigate?pathogen=mrsa&name=aspirin` | 1.04 s | 0.97 s |
| `/api/export/repurposing-candidates?pathogen=mrsa` | 6.71 s | 5.66 s |

Dev-mode rendering inflates the page figures; the CSV export is almost all query time.

Table sizes, read from the live database:

| Table | Rows |
| --- | --- |
| `amr.drugs` | 34,009 |
| distinct `molecule_id` in `amr.drugs` | 1,761 |
| `amr.medicine_use_status` | 1,761 |
| `amr.predictions` | 14,220 |

## 2. The dominant cost: one window query, run again and again

`ONE_PER_MEDICINE` (`web/src/lib/queries/investigate.ts`) picks one product row per medicine with
`row_number()` over **all 34,009 rows** of `amr.drugs`. It is the `from` of every repurposing
query: each count, each list page, each filter, each CSV export — and five separate times inside
the dashboard summary's single statement.

`EXPLAIN` on the candidate count:

```
Aggregate  (cost=3879.19…)
  ->  WindowAgg            (cost=2.08..4146.82  rows=30155)
      ->  Incremental Sort (cost=1.95..3242.17  rows=30155)
          ->  Index Scan using drugs_molecule_id_idx on drugs  (rows=30155)
```

The same filters over a stored one-row-per-medicine relation instead of the window:

```
Aggregate  (cost=408.26…)
```

**3,879 against 408: about 9.5× the planner cost, for a result that changes only when the pipeline
reloads `amr.drugs`.** The remaining nodes are already well served by indexes
(`predictions_pathogen_key_probability_idx`, `molecules_pkey`, and the primary keys).

## 3. The second finding: an unindexed filter

Every candidate query contains `medicine_use_status.is_antibacterial = 'false'`. The planner picks
a sequential scan:

```
Seq Scan on medicine_use_status  (cost=0.00..60.01  rows=1435)
  Filter: (is_antibacterial = 'false'::text)
```

Only `status` is indexed on that table. 1,761 rows is small, but this scan sits inside every
candidate subquery, so it repeats with them.

## 4. The third finding: search cannot use an index at all

The medicine and existing-use search boxes use `like '%text%'`. A leading wildcard rules out a
btree index by definition, so `amr.drugs.generic_name`, `amr.drugs.brand_name` and
`amr.medicine_indications.indication` are matched by scanning. Trigram (`pg_trgm`) GIN indexes are
the standard answer and the only one that does not change what the queries mean.

## 5. What is proposed

`web/supabase/migrations/0006_amr_query_performance.sql`, written and **not applied**:

1. A materialized view `amr.medicine_primary` holding the one-row-per-medicine choice, with a
   unique index so it can be refreshed concurrently.
2. An index on `amr.medicine_use_status (is_antibacterial)`.
3. `pg_trgm` GIN indexes for the three columns searched with a leading wildcard.

It adds no column, changes no row, and alters no existing object.

## 6. Why it was not applied

Task 003 §17 does not authorise production database writes, and a schema change is one. It also
cannot be applied alone and left there: the code would keep running the window query, so the site
would gain nothing while carrying a view nobody refreshes. Adoption is four steps, in order:

1. Apply the migration (owner's decision).
2. Add a refresh to the pipeline after `amr.drugs` is written:
   `refresh materialized view concurrently amr.medicine_primary;`. Without it, a newly loaded
   medicine would be invisible to every candidate page — the one failure mode this change can
   introduce, and the reason step 2 is not optional.
3. Create a matching `medicine_primary` **view** in the research SQLite database, so both engines
   still accept the same SQL. `web/src/lib/db/client.ts` depends on that: one dialect per query,
   never two.
4. Only then change `ONE_PER_MEDICINE` to `select molecule_id, drug_id from medicine_primary`, and
   re-run `npm run test:data`, which compares what each page shows against the database directly
   and would catch a drift in the medicine set immediately.

## 7. What this does not do

- It does not change any number the site shows. The materialized view reproduces the existing
  selection rule exactly: non-combination first, then shortest generic name, then name, then id.
- It does not touch the research SQLite database, the docking schema, or the batch docking queue.
- It does not speed up the model or the predictions; those are precomputed already.
- The CSV export will still build the whole file in one request. If it is still slow after step 4,
  the next thing to measure is the export's own pagination, not the index set.
