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
    if (/^https?:/i.test(r.url())) errors.push(r.url());
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      "xch:desktop:v1",
      JSON.stringify({
        booted: true,
        pinned: ["control", "pc"],
        recent: ["control"],
      }),
    ),
  );
  await page.goto(pathToFileURL("dist/试玩版.html").href);
  await page.locator(".orb").click();
  await page.getByPlaceholder("搜索程序和文件").fill("控制面板");
  await page.locator(".programList").getByText("没有匹配项").waitFor();
  assert.equal(await page.getByText("控制面板", { exact: true }).count(), 0);
  await page.keyboard.press("Escape");
  await page.locator('[data-task="pc"]').click();
  await page.locator(".sides aside").getByText("游戏 (E:)").click();
  const row = (name) =>
    page
      .locator(".entry")
      .filter({ has: page.getByText(name, { exact: true }) });
  await row("Ra2").dblclick();
  const items = page.locator(".entry");
  await row("Ra2.exe").waitFor();
  assert.equal(await items.count(), 169);
  const verifyImages = async () =>
    page
      .locator(".entry img,dialog img")
      .evaluateAll(async (nodes) =>
        Promise.all(nodes.map((img) => img.decode())),
      );
  await verifyImages();
  await row("Ra2.exe").click();
  if (process.env.SHOTS) await page.screenshot({ path: "previews/ra2.png" });
  await row("Ra2.exe").press("Alt+Enter");
  await page
    .locator("dialog")
    .getByText(/应用程序/)
    .waitFor();
  await verifyImages();
  await page.locator("dialog").getByText("确定").click();
  const notice = page.locator("dialog:modal");
  const checkFit = async () => {
    const overflow = await notice.evaluate((d) => [
      d.scrollWidth - d.clientWidth,
      d.scrollHeight - d.clientHeight,
    ]);
    assert.deepEqual(overflow, [0, 0]);
  };
  for (const name of ["game.exe", "RA2MD.exe"]) {
    await row(name).dblclick();
    await notice.getByText(/无法访问指定/).waitFor();
    await checkFit();
    await notice.getByRole("button", { name: "关闭" }).hover();
    await checkFit();
    await notice.getByText("确定").click();
  }
  await row("红警2无限金钱修改器").dblclick();
  await row("Ra2Money.exe").waitFor();
  assert.equal(await items.count(), 3);
  await verifyImages();
  await page.locator(".crumbs").getByText("Ra2", { exact: true }).click();
  await row("3dm").dblclick();
  await row("main_files").dblclick();
  await page.locator(".crumbs").getByText("main_files").waitFor();
  assert.equal(await items.count(), 7);
  assert.deepEqual(errors, []);
  console.log(
    "Ra2 folders, icons, properties, inert EXEs and removal from old saves OK",
  );
} finally {
  await browser.close();
}
