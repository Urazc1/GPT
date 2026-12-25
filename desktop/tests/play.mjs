import { chromium } from "playwright";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
const browser = await chromium.launch({ executablePath: chrome });
import { pathToFileURL } from "node:url";
const url = process.env.DESKTOP_URL || pathToFileURL("dist/试玩版.html").href;
const errors = [];
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
      hasTouch: mobile,
    });
    p.setDefaultTimeout(6500);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).last();
    const shortcut = async (n) => {
      const el = p.locator(".shortcut").filter({ hasText: n }).first();
      await (mobile ? el.tap() : el.dblclick());
    };
    const entry = async (n) => {
      const el = p.locator(".front .entry").filter({ hasText: n }).first();
      await (mobile ? el.tap() : el.dblclick());
    };
    const close = () => p.locator('.front [title="关闭"]').click();
    const query = async (placeholder, text) => {
      let i = p.locator(".front").getByPlaceholder(placeholder);
      await i.fill(text);
      await i.press("Enter");
    };
    const shot = async (s) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: "node_modules/" + s + ".png" });
    };
    try {
      await p.goto(url);
      if (mobile) {
        await p.evaluate(() =>
          localStorage.setItem("xch:desktop:v1", '{"booted":true}'),
        );
        await p.reload();
      } else {
        await p.locator(".ghostbox").waitFor();
        await shot("ghost");
        await p.locator(".postbox").waitFor({ timeout: 8000 });
        await p.keyboard.press("Delete");
        await p.locator(".setupbox").waitFor();
        await p.keyboard.press("F10");
        await button("1. Hard Disk — Windows 7").click();
        await button("跳过 ›").click();
      }
      await p.locator(".desktop").waitFor();
      await shot(mobile ? "phone" : "desktop");
      if (mobile) {
        await shortcut("我的照片");
        await entry("已发");
        await entry("湖西路");
        await close();
        await close();
      }
      await shortcut("长春都市传说");
      await shot("explorer");
      await entry("选题表");
      assert.match(await p.locator("textarea").inputValue(), /缺原帖附件/);
      await close();
      await entry("第四期");
      await entry("走访");
      await close();
      await close();
      await shortcut("Internet Explorer");
      const portal = p.locator(".hao");
      const portalSearch = portal.getByRole("textbox", { name: "百度搜索" });
      const externalRequests = [];
      p.on("request", (r) => {
        if (/^https?:/.test(r.url())) externalRequests.push(r.url());
      });
      await portal.waitFor();
      assert.equal(await portal.locator(".famous button").count(), 42);
      assert.equal(
        await portal
          .locator(".famous")
          .evaluate(
            (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
          ),
        mobile ? 3 : 6,
      );
      assert.ok(
        await p
          .locator(".paper")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
      assert.ok(
        await portal
          .locator(".baidu img")
          .evaluate((el) => el.naturalWidth > 0),
      );
      await portal
        .locator(".famous")
        .getByText("新浪", { exact: true })
        .click();
      await p.locator(".offline").waitFor();
      await button("返回上一页").click();
      await portal.getByRole("button", { name: "社区更多" }).click();
      await portal.locator(".extra").getByText("个人博客").click();
      await p
        .getByText("北风的日志 · 放学别回头", { exact: true })
        .last()
        .waitFor();
      await p.getByTitle("后退", { exact: true }).click();
      await portal.locator(".extra").getByText("个人博客").waitFor();
      await portal
        .locator(".switches")
        .getByText("图片", { exact: true })
        .click();
      await portalSearch.fill("电车");
      await button("百度一下").click();
      assert.equal(await p.locator(".paper article").count(), 1);
      await button("搜索全部网页").click();
      assert.equal(await p.locator(".paper article").count(), 2);
      await p.getByTitle("主页", { exact: true }).click();
      await portal
        .locator(".switches")
        .getByText("网页", { exact: true })
        .click();
      assert.equal(await portalSearch.inputValue(), "电车");
      await p.getByTitle("新建选项卡").click();
      assert.equal(await portalSearch.inputValue(), "");
      assert.deepEqual(externalRequests, []);
      await p.getByTitle("工具", { exact: true }).click();
      await p.locator(".toolmenu").getByText("历史记录").click();
      await p.locator(".paper h3").filter({ hasText: "历史记录" }).waitFor();
      await p.getByTitle("关闭选项卡").last().click();
      await query("搜索模拟网页和旧页快照", "等我一下");
      await button("宽街社区 · 放学路上听来的事").click();
      await p.locator(".missing").waitFor();
      await button("访问当前页面").click();
      await p.locator(".thumb").waitFor();
      await shot("web");
      await close();
      await shortcut("计算机");
      await query("搜索计算机", "航拍 不是航拍");
      await entry("导出说明");
      await close();
      await query("搜索计算机", "湖西路");
      await entry("湖西路");
      await p.locator(".viewer").waitFor();
      await close();
      await query("搜索计算机", "DSC_0716");
      await entry("DSC_0716");
      await button("并排对照").click();
      assert.equal(await p.locator(".viewer figure").count(), 2);
      await button("放大 ＋").click();
      await p.locator(".viewer .strip").evaluate((el) => {
        if (el.style.width !== "125%") throw new Error("zoom");
      });
      await button("125% · 适应窗口").click();
      await shot(mobile ? "compare-phone" : "compare");
      await button("文件属性").click();
      await p.getByText(/拍摄时间：2013-07-16/).waitFor();
      await button("确定").click();
      await close();
      await close();
      await button("测试工具 · 模拟站外搜索").click();
      await p.getByPlaceholder("输入摄影署名").fill("候车室·样例07");
      await button("搜索账号").click();
      await button("候车室·样例07").click();
      await p.getByText(/难道真的和你有关/).waitFor();
      await button("返回桌面").click();
      await shortcut("计算机");
      await query("搜索计算机", "黄票");
      await entry("周末");
      assert.match(await p.locator("textarea").inputValue(), /拍歪了/);
      await p.reload();
      await p.locator(".welcome").waitFor();
      await p.locator(".desktop").waitFor();
      assert.equal(await p.locator(".window").count(), 0);
      console.log(mobile ? "mobile reverse OK" : "desktop boot and route OK");
    } catch (e) {
      console.log((await p.locator("body").innerText()).slice(-550));
      await shot("fail");
      throw e;
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
