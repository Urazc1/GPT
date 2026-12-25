import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const executablePath = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL("dist/试玩版.html").href);
  await page.evaluate(() =>
    localStorage.setItem("xch:desktop:v1", '{"booted":true}'),
  );
  await page.reload();
  await page.locator(".desktop").waitFor();
  const pc = '.tasks [data-task="pc"]';
  const close = '.front [title="关闭"]';
  const win = ".window[data-window=pc]";
  const sample = async (selector, kind, at) => {
    const state = await page.evaluate(
      async ({ selector, kind, at }) => {
        document.querySelector(selector).click();
        await Promise.resolve();
        const el = document.querySelector('[data-motion="' + kind + '"]');
        if (!el) throw Error("Missing " + kind + " on " + selector);
        const [anim] = el.getAnimations();
        anim.pause();
        anim.currentTime = at;
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          inert: el.inert,
          opacity: Number(style.opacity),
          width: rect.width,
          center: rect.left + rect.width / 2,
          transform: style.transform,
          duration: anim.effect.getTiming().duration,
        };
      },
      { selector, kind, at },
    );
    assert.equal(state.duration, 250);
    assert.ok(state.opacity > 0 && state.opacity < 1);
    assert.notEqual(state.transform, "none");
    assert.equal(state.inert, kind === "close" || kind === "minimize");
    if (process.env.SHOTS)
      await page.screenshot({ path: "node_modules/aero-" + kind + ".png" });
    return state;
  };
  const resume = async () => {
    await page.evaluate(() =>
      document.querySelector("[data-motion]").getAnimations()[0].play(),
    );
    await page.locator("[data-motion]").waitFor({ state: "detached" });
  };
  const opening = await sample(pc, "open", 60);
  await resume();
  const normal = await page.locator(win).boundingBox();
  assert.ok(opening.width < normal.width);
  const header = page.locator(win + " header");
  const rect = await header.boundingBox();
  await page.mouse.move(rect.x + 110, rect.y + 10);
  await page.mouse.down();
  await page.mouse.move(rect.x + 160, rect.y + 38);
  await page.mouse.up();
  const moved = await page.locator(win).boundingBox();
  assert.equal(moved.x, normal.x + 50);
  assert.equal(moved.y, normal.y + 28);
  const task = await page.locator(pc).boundingBox();
  const small = await sample(pc, "minimize", 195);
  assert.ok(Math.abs(small.center - task.x - task.width / 2) < 40);
  await resume();
  await page.locator(win).waitFor({ state: "hidden" });
  await sample(pc, "restore", 95);
  await resume();
  assert.deepEqual(await page.locator(win).boundingBox(), moved);
  await sample(close, "close", 175);
  await resume();
  assert.equal(await page.locator(win).count(), 0);

  // Reopen while closing, reverse a minimize in flight, then close with Esc.
  await page.evaluate(
    async ({ pc, close }) => {
      for (const s of [pc, close, pc, pc, pc]) {
        document.querySelector(s).click();
        await Promise.resolve();
      }
    },
    { pc, close },
  );
  await page.locator("[data-motion]").first().waitFor({ state: "detached" });
  assert.equal(await page.locator(win).count(), 1);
  assert.ok(await page.locator(win).isVisible());
  await page.locator(win).press("Escape");
  await page.locator(win).waitFor({ state: "detached" });

  const menu = () =>
    page
      .locator(".shortcut")
      .filter({ hasText: "计算机" })
      .first()
      .click({ button: "right" });
  await menu();
  await sample(".menu button:last-child", "open", 55);
  await resume();
  await sample("dialog .controls button", "close", 175);
  assert.equal(await page.locator("dialog:modal").count(), 0);
  await resume();
  assert.equal(await page.locator("dialog").count(), 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(pc).click();
  assert.equal(await page.locator("[data-motion]").count(), 0);
  await page.locator(close).click();
  assert.equal(await page.locator(win).count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Aero open, close, drag, minimize, restore, interruption, modal and reduced motion OK",
  );
} finally {
  await browser.close();
}
