import { chromium } from "playwright";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
const browser = await chromium.launch({ executablePath: chrome });
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
const url = pathToFileURL("dist-b2/试玩版.html").href;
const errors = [];
const html = readFileSync("dist-b2/试玩版.html", "utf8");
assert.equal(
  html.match(
    /航拍不是航拍|候车室·样例07|许航|20130716|放学别回头|阿航的候车室/,
  )?.[0],
  undefined,
);
assert.equal(
  readFileSync("dist/试玩版.html", "utf8").match(
    /bbs\.example\.invalid|不要进入音乐教室/,
  )?.[0],
  undefined,
);
const target = JSON.parse(readFileSync("content/manifest.json", "utf8"))
  .endpoints["bbs.room"];
try {
  for (const fromFile of [false, true]) {
    const p = await browser.newPage({
      viewport: fromFile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
    });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).last();
    const close = () => p.locator('.front [title="关闭"]').click();
    const shortcut = (name) =>
      p.locator(".shortcut").filter({ hasText: name }).first().dblclick();
    const bar = p.getByLabel("模拟地址栏");
    try {
      if (fromFile)
        await p.addInitScript(() => {
          localStorage.setItem(
            "xch:story:demo",
            JSON.stringify({ id: "qa", name: "测试用户", seen: [] }),
          );
          if (!localStorage.getItem("xch:desktop:v2:next-time:demo:qa"))
            localStorage.setItem(
              "xch:desktop:v2:next-time:demo:qa",
              '{"booted":true}',
            );
        });
      await p.goto(url);
      if (!fromFile) {
        await p.evaluate(() =>
          localStorage.setItem(
            "xch:desktop:v1",
            '{"booted":true,"recent":["walk"]}',
          ),
        );
        await p.locator(".ghostbox").waitFor();
        await p.locator(".postbox").waitFor({ timeout: 18000 });
        await button("跳过 ›").click();
        assert.equal(await p.locator(".enrol header").innerText(), "设置用户名");
        await p.getByLabel("输入这台电脑的用户名").fill("测试用户");
        await button("进入桌面").click();
      }
      await p.locator(".mission").waitFor();
      assert.equal(await p.title(), "下次吧 · 调查清单");
      assert.equal(
        await p
          .locator('[data-window="mission"] > header > span:not(.ico)')
          .innerText(),
        "调查清单",
      );
      assert.equal(
        await p.locator(".mission .banner strong").innerText(),
        "调查清单",
      );
      assert.equal(
        await p.locator('[data-task="mission"]').getAttribute("title"),
        "调查清单",
      );
      assert.ok(await button("暂未开放提交").isDisabled());
      assert.equal(
        await p.locator(".shortcut").filter({ hasText: "测试用户" }).count(),
        1,
      );
      if (process.env.SHOTS)
        await p.screenshot({ path: "node_modules/b2-" + fromFile + ".png" });
      if (fromFile) {
        await p
          .locator(".mission section")
          .first()
          .locator("button")
          .first()
          .click();
        await p.locator(".viewer svg").waitFor();
        await close();
        await p
          .locator(".mission section")
          .last()
          .getByText("相关网页")
          .click();
        await button("下载相关讨论附件").click();
        assert.ok(
          (await p.getByLabel("记事本正文").inputValue()).includes(target),
        );
        await close();
        await button("下载相关讨论附件").click();
        await close();
        await button("查看下载").click();
        assert.equal(await p.locator(".paper p button").count(), 1);
        await button("打开下载文件夹").click();
        await p.locator(".front .entry").filter({ hasText: ".htm" }).dblclick();
        assert.ok(
          (await p.getByLabel("记事本正文").inputValue()).includes(target),
        );
      } else {
        await close();
        await shortcut("Internet Explorer");
        await button("历史记录").click();
        await p.getByText("暂无记录。").waitFor();
        await bar.fill("音乐教室");
        await bar.press("Enter");
        await button("校园旧闻摘录 · 音乐教室").click();
        await button("宽街社区 · 查看原帖").click();
        assert.equal(await bar.inputValue(), target);
        await p.getByTitle("后退", { exact: true }).click();
        await p.getByTitle("前进", { exact: true }).click();
        assert.equal(await bar.inputValue(), target);
        await bar.click();
        await bar.press("Control+a");
        assert.equal(
          await bar.evaluate((x) => x.selectionEnd - x.selectionStart),
          target.length,
        );
        const unknown = "https://example.invalid/topic?x=7#t/u";
        await bar.fill(unknown);
        await bar.press("Enter");
        assert.equal(await bar.inputValue(), unknown);
        await close();
        await shortcut("调查清单");
        for (const i of [3, 1, 2]) {
          await p
            .locator(".mission section")
            .nth(i)
            .locator("button")
            .first()
            .click();
          await close();
        }
        await button("填写调查报告").click();
        await button("提交报告").click();
        await p.getByText(/请填写完整/).waitFor();
        for (const field of await p.locator(".mission textarea").all())
          await field.fill("测试作答");
        await button("提交报告").click();
        await p.getByText("NE", { exact: true }).waitFor();
        assert.equal(await p.locator(".ending tt").innerText(), "返回信号异常");
        await button("返回桌面").click();
        assert.equal(
          await p.evaluate(() => localStorage.getItem("xch:desktop:v1")),
          '{"booted":true,"recent":["walk"]}',
        );
      }
      await p.reload();
      await p.locator(".desktop").waitFor();
      await shortcut(fromFile ? "Internet Explorer" : "调查清单");
      if (fromFile) {
        await button("查看下载").click();
        await p.locator(".paper p button").click();
        assert.ok(
          (await p.getByLabel("记事本正文").inputValue()).includes(target),
        );
      } else {
        await button("填写调查报告").click();
        assert.equal(
          await p.locator(".mission textarea").last().inputValue(),
          "测试作答",
        );
      }
      console.log(
        fromFile ? "mobile attachment OK" : "snapshot, task & drafts OK",
      );
    } catch (e) {
      console.log((await p.locator("body").innerText()).slice(-550));
      await p.screenshot({ path: "node_modules/b2-error.png" });
      throw e;
    } finally {
      await p.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
