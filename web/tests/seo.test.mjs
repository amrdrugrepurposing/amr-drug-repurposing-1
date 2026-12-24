/** What search engines and link previews read. Runs against a live server (BASE_URL). */
import assert from "node:assert/strict";
import { test } from "node:test";

const BASE = process.env.BASE_URL ?? "http://localhost:3222";
const SITE = "https://amr-drug-repurposing.yaploft.tech";
const get = async (path) => (await fetch(`${BASE}${path}`)).text();
const attr = (html, pattern) => html.match(pattern)?.[1]?.replaceAll("&amp;", "&");
const canonical = (html) => attr(html, /<link rel="canonical" href="([^"]*)"/);

test("the sitemap lists each public page, pathogen view and approved medicine once", async () => {
  const [xml, library] = await Promise.all([get("/sitemap.xml"), get("/api/library").then(JSON.parse)]);
  const urls = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(urls).size, urls.length);
  assert.equal(urls.filter((u) => /\/investigate\/[^/]+$/.test(u)).length, library.length);
  assert.equal(urls.filter((u) => u.includes("?pathogen=")).length, 4);
  for (const path of ["/", "/dashboard", "/methodology", "/credits"]) assert.ok(urls.includes(`${SITE}${path}`), path);
  assert.ok(!urls.some((u) => /\/(future|docking|api)/.test(u)));
});

test("robots.txt names the sitemap and keeps crawlers out of the API", async () => {
  const robots = await get("/robots.txt");
  assert.match(robots, /Sitemap: https:\/\/amr-drug-repurposing\.yaploft\.tech\/sitemap\.xml/);
  assert.match(robots, /Disallow: \/api\//);
});

test("each page has its own title, description, canonical address and share image", async () => {
  const id = JSON.parse(await get("/api/library"))[0][0];
  const pages = {
    "/": SITE,
    "/dashboard?sc=Pneumonia": `${SITE}/dashboard`,
    "/methodology": `${SITE}/methodology`,
    "/credits": `${SITE}/credits`,
    "/investigate?pathogen=mrsa": `${SITE}/investigate?pathogen=mrsa`,
    [`/investigate/${id}`]: `${SITE}/investigate/${id}`,
  };
  const seen = new Set();
  for (const [path, address] of Object.entries(pages)) {
    const html = await get(path);
    const title = attr(html, /<title>([^<]*)/);
    const description = attr(html, /<meta name="description" content="([^"]*)"/);
    assert.ok(title && description, path);
    assert.ok(!seen.has(title) && !seen.has(description), `${path} repeats another page`);
    seen.add(title).add(description);
    assert.equal(canonical(html), address, path);
    assert.equal(attr(html, /<meta property="og:url" content="([^"]*)"/), address, path);
    assert.match(html, /<meta property="og:image" content="https:\/\/amr-drug-repurposing\.yaploft\.tech\/opengraph-image/, path);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, path);
    // A search result is read without the page around it, so it may not promise a treatment.
    assert.doesNotMatch(`${title} ${description}`, /\b(cure|effective|efficacy|success)/i, path);
  }
});

test("free-text searches and missing pages stay out of the index", async () => {
  for (const path of ["/investigate?condition=Pneumonia", "/future"]) {
    assert.match(await get(path), /<meta name="robots" content="noindex/, path);
  }
});
