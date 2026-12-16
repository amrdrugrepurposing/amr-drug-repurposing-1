-- 0006 — query performance for the repurposing pages.
--
-- STATUS: APPLIED to the production database on 2026-12-15 (commit ba2c719
-- records it; the objects were confirmed present, read-only, on 2026-12-16).
-- It was written as a proposal and applied by the owner. It changes no row of
-- data: it adds one materialized view and its indexes, one btree index and
-- three trigram indexes. The adoption steps below are all done.
--
-- Why, measured on the live schema with EXPLAIN (plan cost, no execution):
--
--   candidate count, today                      top cost 3,879
--   same filters over a stored one-row relation   top cost   408
--
-- The difference is one window query. `ONE_PER_MEDICINE` in
-- web/src/lib/queries/investigate.ts picks one product row per medicine with
-- row_number() over all 34,009 rows of amr.drugs, and every candidate count,
-- list, filter and CSV export runs it again — five times in the dashboard
-- summary alone. The result changes only when the pipeline reloads drugs.
--
-- Adoption also needs, in this order:
--   1. this migration applied;
--   2. a refresh step in the pipeline after drugs are written
--      (refresh materialized view concurrently amr.medicine_primary);
--   3. the matching view in the research SQLite database, so both engines
--      still run the same SQL (see docs/reports/DATABASE_OPTIMIZATION_REPORT.md);
--   4. only then, ONE_PER_MEDICINE changed to select from medicine_primary.
-- Applying this file alone changes nothing about what the site runs.

begin;

-- One product row per medicine, computed once instead of per query.
-- Same rule as ONE_PER_MEDICINE: prefer a non-combination product, then the
-- shortest generic name, then the name, then the id, so the choice is stable.
create materialized view if not exists amr.medicine_primary as
  select molecule_id, drug_id
    from (
      select molecule_id,
             drug_id,
             row_number() over (
               partition by molecule_id
               order by case when coalesce(match_method, '') like 'combination%' then 1 else 0 end,
                        length(generic_name),
                        generic_name,
                        drug_id
             ) as pick
        from amr.drugs
       where molecule_id is not null
    ) ranked
   where pick = 1;

-- Unique, so the view can be refreshed concurrently and readers never block.
create unique index if not exists medicine_primary_molecule_idx
  on amr.medicine_primary (molecule_id);
create index if not exists medicine_primary_drug_idx
  on amr.medicine_primary (drug_id);

-- Every candidate query filters on this column; the planner was choosing a
-- sequential scan of all 1,761 rows because nothing indexed it.
create index if not exists medicine_use_status_antibacterial_idx
  on amr.medicine_use_status (is_antibacterial);

-- The medicine and existing-use search boxes use `like '%text%'`. A leading
-- wildcard cannot use a btree index at all; trigram indexes can.
create extension if not exists pg_trgm;

create index if not exists drugs_generic_name_trgm_idx
  on amr.drugs using gin (lower(generic_name) gin_trgm_ops);
create index if not exists drugs_brand_name_trgm_idx
  on amr.drugs using gin (lower(coalesce(brand_name, '')) gin_trgm_ops);
create index if not exists medicine_indications_trgm_idx
  on amr.medicine_indications using gin (lower(indication) gin_trgm_ops);

commit;

-- Rollback. The website now reads amr.medicine_primary, so the order matters:
--   0. first revert ONE_PER_MEDICINE in web/src/lib/queries/investigate.ts to the
--      window query (commit ba2c719 shows it) and deploy that build; dropping
--      the view while the deployed site reads it takes every candidate page down;
--   1. remove the refresh step in scripts/export_to_postgres.py;
--   drop index if exists amr.drugs_generic_name_trgm_idx;
--   drop index if exists amr.drugs_brand_name_trgm_idx;
--   drop index if exists amr.medicine_indications_trgm_idx;
--   drop index if exists amr.medicine_use_status_antibacterial_idx;
--   drop materialized view if exists amr.medicine_primary;
-- The pg_trgm extension is left in place; dropping it is not required and
-- other objects may come to depend on it.
