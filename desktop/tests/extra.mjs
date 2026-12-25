import { chromium } from "playwright";
import { preview } from "vite";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
const browser = await chromium.launch({ executablePath: chrome });
let server;
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).last();
  const click = async (n) => button(n).click();
  const icon = (n) => page.locator(".shortcut").filter({ hasText: n }).first();
  const close = () => page.locator('.front [title="关闭"]').click();
  const desk = () => page.locator(".desktop").waitFor();
  await page.goto(pathToFileURL("dist/试玩版.html").href);
  await page.locator(".ghostbox").waitFor();
  await page.evaluate(() =>
    localStorage.setItem("xch:desktop:v1", '{"booted":true}'),
  );
  await page.reload();
  await desk();
  assert.equal(
    await icon("Internet Explorer")
      .locator("img")
      .first()
      .evaluate((img) => img.naturalWidth),
    48,
  );
  assert.equal(
    await page
      .locator('[data-task="web"] img')
      .first()
      .evaluate((img) => img.naturalWidth),
    32,
  );
  await click("显示隐藏的图标");
  await page.locator(".tray-more").waitFor();
  await click("显示隐藏的图标");
  await page.locator(".tray-more").waitFor({ state: "detached" });
  await icon("腾讯 QQ").dblclick();
  await click("登 录");
  await click("进入离线模式");
  await click("◉　小卷");
  await page.locator("pre").filter({ hasText: "黄票" }).waitFor();
  await click("消息管理器");
  await page.getByPlaceholder("查找本地消息").fill("黄色车票");
  await click("小卷");
  assert.equal(await page.getByLabel("消息日期").inputValue(), "2013-07-21");
  await close();
  await icon("计算机").dblclick();
  const search = page.getByPlaceholder("搜索计算机");
  const query = async (text) => {
    await search.fill(text);
    await search.press("Enter");
  };
  await query("冲印清单");
  await page.getByText(/没有匹配项/).waitFor();
  await click("文件夹选项");
  await page.getByRole("checkbox", { name: /显示隐藏的文件/ }).check();
  await click("确定");
  await page.locator(".entry").filter({ hasText: "冲印清单" }).waitFor();
  await query("冲印备份");
  await page.locator(".entry").filter({ hasText: "冲印备份" }).dblclick();
  await click("查看");
  await page.getByLabel("压缩包密码").fill("20130716");
  await click("确定解压");
  await page.locator("textarea").waitFor();
  assert.match(await page.locator("textarea").inputValue(), /洗第一张/);
  await close();
  await close();
  await query("");
  await page.locator(".entry").filter({ hasText: "冲印记录" }).waitFor();
  await close();
  await page
    .locator(".wall")
    .click({ position: { x: 460, y: 300 }, button: "right" });
  await click("新建文本文档");
  await page.getByLabel("名称", { exact: true }).fill("调查笔记");
  await page.locator("dialog").getByText("确定").click();
  await page.locator("textarea").fill("测试记录 704");
  await page.reload();
  await desk();
  await icon("调查笔记").dblclick();
  assert.equal(await page.locator("textarea").inputValue(), "测试记录 704");
  await close();
  await icon("调查笔记").click({ button: "right" });
  await click("重命名");
  await page.getByLabel("名称", { exact: true }).fill("留存笔记.txt");
  await page.keyboard.press("Enter");
  await icon("留存笔记").dblclick();
  await click("关于与退出");
  const beforeReplay = await page.evaluate(
    () => localStorage["xch:desktop:v1"],
  );
  await click("重播 Ghost 和开机过程（保留存档）");
  await page.locator(".ghostbox").waitFor();
  await page.locator(".postbox").waitFor({ timeout: 8500 });
  await click("跳过 ›");
  await desk();
  assert.equal(
    await page.evaluate(() => localStorage["xch:desktop:v1"]),
    beforeReplay,
  );
  await close();
  assert.equal(await page.locator("textarea").inputValue(), "测试记录 704");
  await close();
  await icon("回收站").dblclick();
  await page.locator(".entry").filter({ hasText: "旧标题" }).dblclick();
  await page.getByText(/已还原到/).waitFor();
  await click("确定");
  await close();
  await click("开始");
  await page.locator(".shut button").last().click();
  await click("重新启动");
  await page.locator(".postbox").waitFor();
  await page.locator(".dosbox").waitFor();
  await page.locator("canvas.animation").waitFor();
  await click("跳过 ›");
  await desk();
  await click("开始");
  await click("关机");
  await click("启动计算机");
  await page.locator(".postbox").waitFor();
  await page.keyboard.press("F12");
  await click("2. Ghost Recovery — 系统还原");
  await click("继续还原");
  assert.ok(
    (await page.evaluate(() => localStorage["xch:desktop:v1"])).includes(
      "测试记录",
    ),
  );
  await click("确认清除游戏存档");
  await page.locator(".ghostbox").waitFor();
  assert.ok(
    !(await page.evaluate(() => localStorage["xch:desktop:v1"] || "")).includes(
      "测试记录",
    ),
  );
  console.log(
    "Portable build: QQ, notes, restore, shutdown, two-stage reset OK",
  );
  server = await preview({
    base: "/try/",
    preview: { host: "127.0.0.1", port: 5193, open: false },
  });
  const url = server.resolvedUrls.local[0];
  await page.goto(url);
  await page.locator(".ghostbox").waitFor();
  await page.evaluate(() => localStorage.setItem("xch:desktop:v1", "{bad"));
  await page.reload();
  await page.locator(".ghostbox").waitFor();
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("denied");
      },
    }),
  );
  await page.reload();
  await page.locator(".ghostbox").waitFor();
  assert.deepEqual(errors, []);
  console.log("Subpath, corrupt storage and denied storage startup OK");
} finally {
  await browser.close();
  server?.httpServer.close();
}
