-- 0007 — a read-only role for the website.
--
-- STATUS: APPLIED to production on 2026-12-23, steps 1 only. It changed no row of data.
-- Step 2 (the password) and step 3 (DATABASE_URL on a preview, then production)
-- are the owner's: until a password is set, nobody can connect as amr_site and
-- the site keeps using its present credential. Do not re-run this file.
--
-- Why: the site connects as `postgres`, which can write every table, create
-- roles and bypass row-level security. Every statement the site sends is a
-- read, so a flaw in the site should not be able to do more than read.
--
-- To adopt, in this order:
--   1. run this file as `postgres` while no docking worker is running
--      (creating a policy briefly locks each docking table);
--   2. set a password in the SQL editor, never in this repository:
--        alter role amr_site with password '...';
--   3. put the new connection string in Vercel as DATABASE_URL on a preview
--      deployment (pooler user: amr_site.<project ref>), check it, then production;
--   4. keep the present credential for the pipeline, the update worker and the
--      local docking operator actions, which do write.

begin;

create role amr_site login noinherit nosuperuser nocreatedb nocreaterole nobypassrls;
alter role amr_site set default_transaction_read_only = on;

grant usage on schema amr, docking to amr_site;
grant select on all tables in schema amr, docking to amr_site;
alter default privileges in schema amr grant select on tables to amr_site;
alter default privileges in schema docking grant select on tables to amr_site;

-- Row-level security is on for every table; the existing policies name only
-- the API roles, so the site's role needs its own, for reading alone.
do $$
declare t record;
begin
  for t in
    select n.nspname, c.relname
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in ('amr', 'docking') and c.relkind = 'r'
  loop
    execute format('create policy amr_site_read on %I.%I for select to amr_site using (true)', t.nspname, t.relname);
  end loop;
end $$;

-- Views answer with the caller's rights instead of their owner's.
alter view amr.v_active_predictions set (security_invoker = on);
alter view amr.v_best_docking set (security_invoker = on);
alter view amr.v_coverage_summary set (security_invoker = on);
alter view amr.v_measured_activity set (security_invoker = on);
alter view amr.v_medicines set (security_invoker = on);
alter view amr.v_pathogen_coverage set (security_invoker = on);

commit;

-- Rollback: point DATABASE_URL back first, then drop each `amr_site_read`
-- policy, `drop owned by amr_site; drop role amr_site;`, and
-- `alter view ... reset (security_invoker)`.
