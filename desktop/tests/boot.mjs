import { chromium } from "playwright";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const executablePath = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
const browser = await chromium.launch({ executablePath });
const bmp = readFileSync("materials/activity.bmp");
const expected = Array.from({ length: 105 }, (_, n) => {
  const frame = Buffer.alloc(200 * 200 * 4);
  for (let y = 0; y < 200; y++)
    for (let x = 0; x < 200; x++) {
      const i = 54 + ((20999 - n * 200 - y) * 200 + x) * 3,
        j = (y * 200 + x) * 4;
      frame[j] = bmp[i + 2];
      frame[j + 1] = bmp[i + 1];
      frame[j + 2] = bmp[i];
      frame[j + 3] = 255;
    }
  return createHash("sha256").update(frame).digest("hex");
});
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.sample = [];
    window.stages = {
      cursorOn: false,
      cursorOff: false,
      fadingOut: false,
      black: false,
      fadingIn: false,
      overlap: false,
    };
    function check() {
      const state = window.stages,
        cursor = document.querySelector(".dosbox i"),
        welcome = document.querySelector(".boot.welcome");
      if (cursor) {
        state.cursorStart ??= performance.now();
        state.cursorEnd = performance.now();
        if (getComputedStyle(cursor).opacity === "0") state.cursorOff = true;
        else state.cursorOn = true;
      }
      const gap = document.querySelector(".boot.prelogin");
      if (gap) {
        state.gapStart ??= performance.now();
        state.blank =
          !gap.childElementCount &&
          getComputedStyle(gap).backgroundColor === "rgb(0, 0, 0)";
      }
      const desktop = document.querySelector(".desktop");
      if (welcome) {
        state.welcomeStart ??= performance.now();
        const alpha = Number(getComputedStyle(welcome).opacity);
        if (
          welcome.classList.contains("login-leave-active") &&
          alpha > 0 &&
          alpha < 1
        )
          state.fadingOut = true;
        if (desktop.offsetWidth) state.overlap = true;
      }
      if (desktop?.offsetWidth) {
        const alpha = Number(getComputedStyle(desktop).opacity);
        if (
          state.fadingOut &&
          alpha === 0 &&
          getComputedStyle(document.querySelector("#app")).backgroundColor ===
            "rgb(0, 0, 0)"
        )
          state.black = true;
        if (state.black && alpha > 0 && alpha < 1) state.fadingIn = true;
        if (alpha === 1) {
          state.finished = true;
          return;
        }
      }
      requestAnimationFrame(check);
    }
    addEventListener("DOMContentLoaded", () => requestAnimationFrame(check));
    new MutationObserver((records) => {
      for (const r of records) {
        const el = r.target;
        if (el instanceof HTMLElement && el.classList.contains("boot")) {
          if (el.classList.contains("ghost"))
            window.stages.ghostStart ??= performance.now();
          if (el.classList.contains("black"))
            window.stages.ghostEnd ??= performance.now();
          if (el.classList.contains("post"))
            window.stages.postStart ??= performance.now();
        }
        if (el instanceof HTMLCanvasElement && el.dataset.frame !== undefined) {
          const data = el.getContext("2d").getImageData(0, 0, 200, 200).data;
          window.sample.push({
            n: +el.dataset.frame,
            time: performance.now(),
            hash: crypto.subtle
              .digest("SHA-256", data)
              .then((h) =>
                Array.from(new Uint8Array(h), (x) =>
                  x.toString(16).padStart(2, "0"),
                ).join(""),
              ),
          });
        }
      }
    }).observe(document, {
      attributes: true,
      attributeFilter: ["data-frame", "class"],
      subtree: true,
    });
  });
  await p.goto(pathToFileURL("dist/试玩版.html").href);
  await p.locator(".ghostbox").waitFor({ timeout: 2500 });
  await p.locator(".postbox").waitFor();
  const timing = await p.evaluate(() => window.stages);
  assert.ok(timing.ghostEnd - timing.ghostStart >= 4950);
  assert.ok(timing.postStart - timing.ghostEnd >= 800);
  assert.equal(await p.locator(".epa").evaluate((el) => el.naturalWidth), 136);
  await p.keyboard.press("F12");
  await p.getByText("1. Hard Disk — Windows 7").click();
  await p.locator(".dosbox").waitFor();
  await p.locator("canvas").waitFor();
  const rect = await p.locator("canvas").boundingBox();
  assert.equal(Math.round(rect.width), 200);
  assert.equal(Math.round(rect.x + rect.width / 2), 683);
  assert.equal(Math.round(rect.y + rect.height / 2), 384);
  await p.locator(".welcome").waitFor();
  const spinner = await p.locator(".greeting em").evaluate((el) => {
    const css = getComputedStyle(el);
    return [
      css.backgroundImage.startsWith('url("data:image/png'),
      css.animationTimingFunction,
      css.width,
    ];
  });
  assert.deepEqual(spinner, [true, "steps(18)", "25px"]);
  const data = await p.evaluate(() =>
    Promise.all(
      window.sample.map(async (r) => ({
        n: r.n,
        time: r.time,
        hash: await r.hash,
      })),
    ),
  );
  assert.equal(data[0].n, 0);
  assert.equal(data.at(-1).n, 104);
  for (let i = 0; i < data.length; i++) {
    assert.equal(data[i].hash, expected[data[i].n]);
    if (i) assert.ok(data[i].n > data[i - 1].n);
  }
  console.log(
    "Rendered frames:",
    data.length,
    "Duration to last frame:",
    Math.round(data.at(-1).time - data[0].time),
    "ms",
  );
  assert.equal(data.length, 105);
  assert.ok(data.at(-1).time - data[0].time >= 8370);
  await p.locator(".desktop").waitFor();
  assert.equal(
    await p.evaluate(
      () => Array.from(document.images).filter((e) => !e.naturalWidth).length,
    ),
    0,
  );
  await p.locator(".boot").waitFor({ state: "detached" });
  await p.waitForFunction(() => window.stages.finished);
  const stages = await p.evaluate(() => window.stages);
  assert.ok(stages.cursorOn && stages.cursorOff);
  assert.ok(stages.cursorEnd - stages.cursorStart >= 1150);
  console.log(
    "DOS cursor, post-animation black screen and login fades",
    stages,
  );
  assert.ok(
    stages.blank &&
      stages.welcomeStart - stages.gapStart >= 940 &&
      stages.welcomeStart - stages.gapStart < 1300,
  );
  assert.ok(
    stages.fadingOut && stages.black && stages.fadingIn && !stages.overlap,
  );
  await p.reload();
  await p.locator(".welcome").waitFor();
  await p.locator(".boot").waitFor({ state: "detached" });
  await p.waitForFunction(() => window.stages.finished);
  const repeat = await p.evaluate(() => window.stages);
  assert.ok(
    repeat.fadingOut &&
      repeat.black &&
      repeat.fadingIn &&
      !repeat.overlap &&
      !repeat.cursorOn &&
      !repeat.gapStart,
  );
  assert.deepEqual(errors, []);
  console.log("All frames match the source bitmap, all desktop icons loaded.");
} finally {
  await browser.close();
}
