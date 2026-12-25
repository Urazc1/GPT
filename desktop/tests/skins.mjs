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
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await page.addInitScript(() =>
    localStorage.setItem("xch:desktop:v1", '{"booted":true}'),
  );
  await page.goto(pathToFileURL("dist/试玩版.html").href);
  const front = page.locator(".window.front");
  const key = (name) => front.getByRole("button", { name, exact: true });
  const click = (name) => key(name).click();
  const music = page.locator('[data-task="music"]');
  const qq = page.locator(".shortcut").filter({ hasText: "腾讯 QQ" });
  const shape = async (w, h) => {
    await front.waitFor();
    await page.locator("[data-motion]").first().waitFor({ state: "detached" });
    const r = await front.boundingBox();
    assert.equal(Math.round(r.width), w);
    assert.equal(Math.round(r.height), h);
  };
  await music.click();
  await shape(327, 486);
  assert.equal(await front.locator(".band input").count(), 11);
  await click("均衡器");
  await shape(327, 387);
  await click("均衡器");
  await click("预设");
  await page.locator(".menu").getByText("摇滚").click();
  assert.equal(await front.locator(".band input").nth(1).inputValue(), "5");
  await click("重置均衡器");
  assert.equal(await front.locator(".band input").nth(1).inputValue(), "0");
  await click("播放");
  await page
    .locator("dialog:modal")
    .getByText(/找不到文件/)
    .waitFor();
  await page.locator("dialog:modal").getByText("确定").click();
  await click("音乐窗");
  await shape(807, 486);
  await click("关闭音乐窗");
  await click("迷你模式");
  await shape(383, 25);
  await click("最小化");
  await music.click();
  await shape(383, 25);
  await click("标准模式");
  await shape(327, 486);
  await click("关闭");
  await qq.dblclick();
  await shape(376, 292);
  const checkFrame = async () => {
    const corners = await front.locator(".qq-login").evaluate((el) => {
      const css = getComputedStyle(el);
      return [
        css.borderTopLeftRadius,
        css.borderTopRightRadius,
        css.borderBottomRightRadius,
        css.borderBottomLeftRadius,
      ];
    });
    assert.deepEqual(corners, Array(4).fill("5px"));
  };
  await checkFrame();
  assert.equal(await front.locator("input:not([type=checkbox])").count(), 0);
  await click("登录状态");
  await click("隐身");
  await click("设置");
  await click("切换到山景背景");
  await checkFrame();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.waitForFunction(
    () => document.querySelector(".window.front").offsetWidth === innerWidth,
  );
  await shape(320, 249);
  await click("登 录");
  await key("进入离线模式").waitFor();
  await checkFrame();
  await click("进入离线模式");
  await click("◉　小卷");
  await page.getByText(/黄票/).first().waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "TT skin, panels, EQ, missing recording, taskbar, QQ login, narrow screen and offline contacts OK",
  );
} finally {
  await browser.close();
}
