/**
 * Research Explorer interaction tests: the header search dialog, driven in a
 * real browser against a running server.
 *
 *   BASE_URL=http://127.0.0.1:3300 npm run test:explorer
 *
 * Uses playwright-core with the installed Chrome (channel "chrome"); no
 * browser is downloaded. Set PW_CHANNEL to use another installed channel.
 * Read-only: the tests search and navigate, and write nothing but the
 * browser's own localStorage history.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { chromium } from "playwright-core";

const BASE = (process.env.BASE_URL ?? "http://127.0.0.1:3222").replace(/\/$/, "");
const MOD = process.platform === "darwin" ? "Meta" : "Control";

let browser;
before(async () => {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
});
after(async () => {
  await browser?.close();
});

async function page() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/`, { waitUntil: "networkidle" });
  return p;
}

const dialogOpen = (p) => p.evaluate(() => document.querySelector("dialog.amr-rx")?.open === true);
const input = (p) => p.locator('dialog.amr-rx [role="combobox"]');

test("Ctrl/Cmd+K opens the explorer with the field focused, and toggles it shut", async () => {
  const p = await page();
  await p.keyboard.press(`${MOD}+k`);
  assert.equal(await dialogOpen(p), true);
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute("role")), "combobox");
  await p.keyboard.press(`${MOD}+k`);
  assert.equal(await dialogOpen(p), false);
  await p.context().close();
});

test("Escape closes the explorer and returns focus to the trigger that opened it", async () => {
  const p = await page();
  // The search trigger, not the phone menu button (also a dialog opener).
  const trigger = p.locator('header button[aria-haspopup="dialog"]:not(.amr-menu-btn)').first();
  await trigger.click();
  assert.equal(await dialogOpen(p), true);
  await p.keyboard.press("Escape");
  assert.equal(await dialogOpen(p), false);
  assert.equal(await trigger.evaluate((el) => el === document.activeElement), true);
  await p.context().close();
});

test("a click outside the panel dismisses the explorer", async () => {
  const p = await page();
  await p.keyboard.press(`${MOD}+k`);
  // The panel hangs from the header; the bottom edge of the viewport is outside it.
  await p.mouse.click(720, 895);
  assert.equal(await dialogOpen(p), false);
  await p.context().close();
});

test("typing searches, announces a count, and the arrow keys move the active option", async () => {
  const p = await page();
  await p.keyboard.press(`${MOD}+k`);
  await input(p).fill("metformin");
  const option = p.locator('dialog.amr-rx [role="option"]', { hasText: /metformin/i }).first();
  await option.waitFor({ timeout: 15000 });
  const status = await p.locator('dialog.amr-rx [role="status"]').textContent();
  assert.match(status ?? "", /^\d+ results?$/);
  assert.equal(await input(p).getAttribute("aria-activedescendant"), null);
  await p.keyboard.press("ArrowDown");
  const active = await input(p).getAttribute("aria-activedescendant");
  assert.ok(active, "ArrowDown sets aria-activedescendant");
  assert.equal(await p.locator(`[id="${active}"]`).getAttribute("aria-selected"), "true");
  await p.context().close();
});

test("Enter opens the chosen medicine's dossier and closes the explorer", async () => {
  const p = await page();
  await p.keyboard.press(`${MOD}+k`);
  await input(p).fill("metformin");
  await p.locator('dialog.amr-rx [role="option"]', { hasText: /metformin/i }).first().waitFor({ timeout: 15000 });
  await p.keyboard.press("ArrowDown");
  await Promise.all([p.waitForURL(/\/investigate\//, { timeout: 30000 }), p.keyboard.press("Enter")]);
  assert.equal(await dialogOpen(p), false);
  await p.context().close();
});

test("a slow, older response never replaces the results of a newer search", async () => {
  const p = await page();
  // Hold the first search back until the second has answered.
  let release;
  const held = new Promise((r) => (release = r));
  await p.route(/\/api\/(search|conditions)\?q=aspirin/, async (route) => {
    await held;
    await route.continue();
  });
  await p.keyboard.press(`${MOD}+k`);
  await input(p).fill("aspirin");
  await p.waitForTimeout(400); // past the debounce, so the aspirin request is in flight
  await input(p).fill("metformin");
  await p.locator('dialog.amr-rx [role="option"]', { hasText: /metformin/i }).first().waitFor({ timeout: 15000 });
  release();
  await p.waitForTimeout(800);
  const labels = await p.locator('dialog.amr-rx [role="option"]').allTextContents();
  assert.ok(labels.some((l) => /metformin/i.test(l)), "metformin results stay");
  assert.ok(!labels.some((l) => /aspirin/i.test(l)), "no aspirin result leaks in");
  await p.context().close();
});

/* The phone menu: a capsule button opening every page as a sheet. */
test("on a phone the menu button opens every page, Escape closes it, and a link navigates", async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/methodology`, { waitUntil: "networkidle" });
  const menuOpen = () => p.evaluate(() => document.querySelector("#amr-menu")?.open === true);
  const button = p.locator(".amr-menu-btn");
  assert.equal(await p.locator("nav.amr-navpill").isVisible(), false, "the capsule switch is hidden on a phone");
  await button.click();
  assert.equal(await menuOpen(), true);
  for (const href of ["/", "/dashboard", "/methodology", "/credits"]) {
    assert.equal(await p.locator(`#amr-menu a[href="${href}"]`).count(), 1, `menu lists ${href}`);
  }
  assert.equal(await p.locator('#amr-menu a[href="/future"]').count(), 0, "Future Vision is not public");
  assert.equal(await p.locator('#amr-menu a[aria-current="page"]').getAttribute("href"), "/methodology");
  await p.keyboard.press("Escape");
  assert.equal(await menuOpen(), false);
  assert.equal(await button.evaluate((el) => el === document.activeElement), true, "focus returns to the button");
  await button.click();
  await p.locator('#amr-menu a[href="/credits"]').click();
  await p.waitForURL(/\/credits$/);
  assert.equal(await menuOpen(), false, "the sheet closes on navigation");
  await ctx.close();
});

/* Task 003F: the client's four chapters. */
const chapter = (p, i) => p.locator("dialog.amr-rx .amr-rx-chapter").nth(i);
const pressed = (p) => p.locator('dialog.amr-rx .amr-rx-chapter[aria-pressed="true"] .amr-rx-chapter-label').textContent();

test("the index holds the client's four chapters in order, opening on Medicines", async () => {
  const p = await page();
  await p.keyboard.press(`${MOD}+k`);
  assert.deepEqual(await p.locator("dialog.amr-rx .amr-rx-chapter-label").allTextContents(), [
    "Medicines",
    "Pathogens",
    "Investigational New Drug (IND)",
    "Drug Combination",
  ]);
  assert.deepEqual(await p.locator("dialog.amr-rx .amr-rx-chapter-n").allTextContents(), ["01", "02", "03", "04"]);
  assert.equal(await pressed(p), "Medicines");
  await p.context().close();
});

for (const [i, name] of [[2, "Investigational New Drug (IND)"], [3, "Drug Combination"]]) {
  test(`${name} says it is not available and offers no records`, async () => {
    const p = await page();
    await p.keyboard.press(`${MOD}+k`);
    // By keyboard: the chapters are buttons in the tab order.
    await chapter(p, i).focus();
    await p.keyboard.press("Enter");
    const text = await p.locator("dialog.amr-rx .amr-rx-main").innerText();
    assert.match(text, /Not currently available/);
    assert.match(text, /This research area is not currently available/);
    assert.match(await p.locator('dialog.amr-rx [role="status"]').textContent(), /not currently available/);
    assert.doesNotMatch(text, /\d+(\.\d+)?\s?%/, "no score of any kind");
    const hrefs = await p.locator('dialog.amr-rx [role="option"]').evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    assert.ok(hrefs.length > 0 && !hrefs.some((h) => h.startsWith("/investigate/")), `links to pages, never to a compound: ${hrefs}`);
    // Typing is a search, so it returns to a chapter that can answer one.
    await input(p).fill("metformin");
    await p.locator("dialog.amr-rx .amr-rx-medicine").first().waitFor({ timeout: 15000 });
    assert.equal(await pressed(p), "Medicines");
    await p.context().close();
  });
}

test("a search that names an organism opens Pathogens; a chosen chapter is never overridden", async () => {
  const p = await page();
  await p.keyboard.press(`${MOD}+k`);
  await input(p).fill("MRSA");
  await p.locator("dialog.amr-rx .amr-rx-organism").first().waitFor({ timeout: 15000 });
  assert.equal(await pressed(p), "Pathogens");
  await chapter(p, 0).click();
  await input(p).fill("klebsiella");
  await p.locator("dialog.amr-rx .amr-rx-inline-btn").waitFor({ timeout: 15000 });
  assert.equal(await pressed(p), "Medicines", "the reader chose Medicines");
  await p.locator("dialog.amr-rx .amr-rx-inline-btn").click();
  assert.equal(await pressed(p), "Pathogens");
  await p.context().close();
});

test("the site's own pages still answer a search", async () => {
  const p = await page();
  await p.keyboard.press(`${MOD}+k`);
  await input(p).fill("credits");
  await p.locator('dialog.amr-rx [role="option"][href="/credits"]').waitFor({ timeout: 15000 });
  await input(p).fill("future vision");
  await p.locator("dialog.amr-rx .amr-rx-state").waitFor({ timeout: 15000 });
  assert.equal(await p.locator('dialog.amr-rx [href^="/future"]').count(), 0);
  await p.context().close();
});

test("the header is one row at every width, and no page or panel runs off the side", async () => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/investigate/XMAYWYJOQHXEEK-ZEQKJWHPSA-N`, { waitUntil: "networkidle" });
  // 911 and 853 are 1366 and 1280 at 150% zoom; 1093 is 1366 at 125%.
  for (const width of [1920, 1440, 1366, 1280, 1093, 1024, 911, 853, 820, 768, 430, 390, 360, 320]) {
    await p.setViewportSize({ width, height: 768 });
    const m = await p.evaluate(() => {
      const row = document.querySelector("header.amr-header > div");
      const kids = [...row.children].filter((c) => c.tagName !== "DIALOG" && c.getBoundingClientRect().width > 0).map((c) => c.getBoundingClientRect());
      return {
        height: row.parentElement.offsetHeight,
        overlap: kids.some((k, i) => i > 0 && k.left < kids[i - 1].right - 1),
        off: kids.some((k) => k.right > document.documentElement.clientWidth || k.left < 0),
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    assert.ok(m.height <= 72, `${width}px: header is ${m.height}px tall`);
    assert.ok(!m.overlap && !m.off, `${width}px: header parts keep apart and on screen`);
    assert.ok(m.page <= 0, `${width}px: page overflows by ${m.page}px`);
    await p.keyboard.press(`${MOD}+k`);
    for (const i of [2, 3]) {
      await chapter(p, i).click();
      const wide = await p.evaluate(() =>
        [...document.querySelectorAll("dialog.amr-rx .amr-rx-chapter, dialog.amr-rx .amr-rx-main, dialog.amr-rx .amr-rx-index")]
          .filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 && el.matches(".amr-rx-chapter"))
          .map((el) => el.className));
      assert.deepEqual(wide, [], `${width}px, chapter ${i + 1}`);
    }
    await p.keyboard.press("Escape");
  }
  await ctx.close();
});

test("the library field names a medicine under the pointer and opens its dossier", async () => {
  const p = await page();
  const field = await (await fetch(`${BASE}/api/library`)).json();
  const names = new Map(field.map((m) => [m[1], m[0]]));
  const stage = await p.locator(".amr-field-canvas").boundingBox();
  // Right of the words, where the field always is on a desktop.
  const at = { x: stage.x + stage.width * 0.86, y: stage.y + stage.height * 0.4 };
  await p.locator('.amr-field-key[aria-pressed="false"]').first().waitFor();
  await p.waitForFunction(() => performance.getEntriesByName(`${location.origin}/api/library`).length > 0);
  await p.mouse.move(at.x - 4, at.y);
  await p.mouse.move(at.x, at.y);
  const name = await p.locator(".amr-field-tip .font-display").textContent({ timeout: 10000 });
  assert.ok(names.has(name), `${name} is a library medicine`);
  await p.mouse.click(at.x, at.y);
  await p.waitForURL(/\/investigate\//, { timeout: 20000 });
  const dossier = new URL(p.url()).pathname.split("/").pop();
  assert.ok(field.some((m) => m[0] === dossier && m[1] === name), "the dossier is that medicine's");
  await p.context().close();
});

test("no editorial page runs off the side at any width", async () => {
  await Promise.all(
    ["/", "/dashboard", "/methodology", "/credits"].map(async (route) => {
      const ctx = await browser.newContext({ reducedMotion: "reduce" });
      const p = await ctx.newPage();
      const errors = [];
      p.on("pageerror", (x) => errors.push(String(x)));
      p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      // Settled first: resizing while a streamed section is still being revealed
      // makes the browser abort that reveal, which is not what this measures.
      await p.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
      await p.waitForFunction(() => !document.documentElement.matches(":active-view-transition"));
      for (const width of [1920, 1440, 1366, 1280, 1024, 911, 820, 768, 430, 390, 360, 320]) {
        await p.setViewportSize({ width, height: 768 });
        const bad = await p.evaluate(() => {
          const r = document.documentElement;
          const cut = [...document.querySelectorAll("main h1, main h2, main h3, main dd, .amr-wordmark-text")].filter((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const b = range.getBoundingClientRect();
            return b.width > 0 && b.right > r.clientWidth + 1 && !el.closest("details:not([open]), .sr-only, .overflow-x-auto");
          });
          return [r.scrollWidth - r.clientWidth, cut.map((el) => el.textContent.slice(0, 30))];
        });
        assert.ok(bad[0] <= 0, `${route} at ${width}px overflows by ${bad[0]}px`);
        assert.deepEqual(bad[1], [], `${route} at ${width}px`);
      }
      assert.deepEqual(errors, [], `${route} logs no error`);
      await ctx.close();
    }),
  );
});
