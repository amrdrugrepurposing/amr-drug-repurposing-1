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
  for (const href of ["/", "/dashboard", "/methodology", "/future", "/credits"]) {
    assert.equal(await p.locator(`#amr-menu a[href="${href}"]`).count(), 1, `menu lists ${href}`);
  }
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
