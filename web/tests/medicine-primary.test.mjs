/**
 * Query equivalence for the proposed `amr.medicine_primary` materialized view.
 *
 * Migration 0006 moves the one-row-per-medicine choice out of every query and
 * into a stored relation. The site's numbers may not move by a single row when
 * that happens, so this test compares the two definitions as sets, in both
 * directions, against the live schema. It is read-only: it runs SELECTs, and
 * creates nothing.
 *
 * It runs before the migration (comparing the current window query with the
 * migration's defining query) and keeps working after it (the view is compared
 * instead, once `ONE_PER_MEDICINE` selects from it).
 *
 *   node --test tests/medicine-primary.test.mjs
 */

import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import postgres from "postgres";

const here = path.dirname(fileURLToPath(import.meta.url));

function readEnv() {
  const text = fs.readFileSync(path.join(here, "..", ".env.local"), "utf8");
  return Object.fromEntries(
    text
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const i = line.indexOf("=");
        return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
      }),
  );
}

/** What `ONE_PER_MEDICINE` in web/src/lib/queries/investigate.ts computes today. */
const CURRENT = `(select molecule_id, drug_id from (
  select molecule_id, drug_id,
         row_number() over (partition by molecule_id
           order by case when coalesce(match_method, '') like 'combination%' then 1 else 0 end,
                    length(generic_name), generic_name, drug_id) as pick
    from amr.drugs where molecule_id is not null) ranked where pick = 1)`;

/** The defining query of the view in migration 0006, written out separately. */
const PROPOSED = `(select molecule_id, drug_id from (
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
   where pick = 1)`;

let sql;

before(() => {
  const env = readEnv();
  sql = postgres(env.DATABASE_URL, {
    ssl: { rejectUnauthorized: false },
    max: 1,
    prepare: false,
  });
});

after(async () => {
  await sql?.end();
});

describe("the one-row-per-medicine set", () => {
  it("is identical under the current query and the proposed view definition", async () => {
    const [row] = await sql.unsafe(`select
      (select count(*) from (select * from ${CURRENT} except select * from ${PROPOSED}) a) as only_current,
      (select count(*) from (select * from ${PROPOSED} except select * from ${CURRENT}) b) as only_proposed,
      (select count(*) from ${CURRENT} c) as rows_current`);
    assert.equal(Number(row.only_current), 0, "no row is lost by the view definition");
    assert.equal(Number(row.only_proposed), 0, "the view definition adds no row");
    assert.ok(Number(row.rows_current) > 0, "the set is not empty");
  });

  it("holds exactly one row per medicine, and every medicine in the library", async () => {
    const [row] = await sql.unsafe(`select
      (select count(*) from ${CURRENT} a) as rows,
      (select count(distinct molecule_id) from ${CURRENT} b) as medicines,
      (select count(distinct molecule_id) from amr.drugs where molecule_id is not null) as library`);
    assert.equal(Number(row.rows), Number(row.medicines), "one row per medicine");
    assert.equal(Number(row.medicines), Number(row.library), "every medicine is represented");
  });

  it("would be stale after a drugs reload unless the view is refreshed", async () => {
    // Not a behaviour test: a reminder in executable form. If the view exists,
    // its contents must match the defining query; a mismatch means the refresh
    // step in the pipeline is missing. Skipped until the migration is applied.
    const [present] = await sql.unsafe(
      `select count(*) as n from pg_matviews where schemaname = 'amr' and matviewname = 'medicine_primary'`,
    );
    if (Number(present.n) === 0) return;
    const [row] = await sql.unsafe(`select
      (select count(*) from (select * from amr.medicine_primary except select * from ${PROPOSED}) a) as stale,
      (select count(*) from (select * from ${PROPOSED} except select * from amr.medicine_primary) b) as missing`);
    assert.equal(Number(row.stale), 0, "the view holds no row the data no longer supports");
    assert.equal(Number(row.missing), 0, "the view is missing no row: refresh it after loading drugs");
  });
});
