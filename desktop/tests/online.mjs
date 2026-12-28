import { chromium } from "playwright";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
const browser = await chromium.launch({ executablePath: chrome });
import { preview } from "vite";
import { readFileSync } from "node:fs";
const version = JSON.parse(
  readFileSync("content/manifest.json", "utf8"),
).contentVersion;
const server = await preview({
  mode: "online",
  preview: { host: "127.0.0.1", port: 0 },
});
const p = await browser.newPage();
p.setDefaultTimeout(18000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e);
});
let state = {
  instanceId: "demo",
  worldId: "one",
  playerId: "a",
  displayName: "用户甲",
  contentVersion: version,
  revision: 1,
  devices: [],
  theme: "normal",
  canSubmit: true,
};
let release, received;
const pending = new Promise((resolve) => {
  release = resolve;
});
const requested = new Promise((resolve) => {
  received = resolve;
});
const ids = [];
const switchTo = async (changes) => {
  state = { ...state, ...changes };
  await p.evaluate(() => window.dispatchEvent(new Event("online")));
};
const shortcut = (name) =>
  p.locator(".shortcut").filter({ hasText: name }).first();
try {
  await p.addInitScript(() => {
    for (const id of ["one:a", "one:b", "two:a"]) {
      const k = "xch:desktop:v2:demo:" + id;
      if (!localStorage.getItem(k))
        localStorage.setItem(
          k,
          JSON.stringify({ booted: true, started: true }),
        );
    }
  });
  await p.route("**/api/story/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.split("/").pop();
    if (path === "state" || path === "observations")
      return route.fulfill({ json: state });
    if (path === "submissions") {
      const data = route.request().postDataJSON();
      ids.push(data.submissionId);
      assert.deepEqual(Object.keys(data).sort(), [
        "answers",
        "contentVersion",
        "submissionId",
      ]);
      if (ids.length === 1) return route.abort();
      return route.fulfill({ json: { result: "BE" } });
    }
    if (path === "usb.xu") {
      const json = {
        ...state,
        entries: ["室友私信", "调查笔记", "校方资料", "音乐工程"].map(
          (name, i) => ({
            id: "usb.xu.f" + i,
            parent: "usb.xu",
            name,
            kind: "folder",
          }),
        ),
      };
      json.entries.push({
        id: "usb.xu.doc",
        parent: "usb.xu.f1",
        name: "报告.txt",
        body: "设备测试正文",
        kind: "text",
      });
      if (state.revision === 2) {
        received();
        await pending;
      }
      return route.fulfill({ json });
    }
    return route.abort();
  });
  await p.goto(server.resolvedUrls.local[0]);
  await shortcut("用户甲").waitFor();
  await switchTo({ revision: 2, devices: ["usb.xu"] });
  await Promise.race([
    requested,
    new Promise((_, reject) =>
      setTimeout(() => reject(Error("设备请求超时")), 12000),
    ),
  ]);
  await switchTo({
    playerId: "b",
    displayName: "用户乙",
    devices: [],
    revision: 1,
  });
  await shortcut("用户乙").waitFor();
  release();
  await shortcut("计算机").dblclick();
  await p.locator(".front .entry").first().waitFor();
  assert.equal(
    await p.locator(".entry").filter({ hasText: "可移动磁盘" }).count(),
    0,
  );
  await switchTo({
    playerId: "a",
    displayName: "用户甲",
    revision: 3,
    devices: ["usb.xu"],
  });
  await shortcut("用户甲").waitFor();
  await p.getByText(/已连接/).waitFor();
  await p.getByRole("button", { name: "确定", exact: true }).last().click();
  await p.reload();
  await shortcut("计算机").dblclick();
  const drive = p.locator(".entry").filter({ hasText: "可移动磁盘" });
  await drive.dblclick();
  assert.equal(await p.locator(".front .entry").count(), 4);
  await p.locator(".entry").filter({ hasText: "调查笔记" }).dblclick();
  await p.locator(".entry").filter({ hasText: "报告" }).dblclick();
  assert.equal(await p.getByLabel("记事本正文").inputValue(), "设备测试正文");
  assert.ok(
    !(await p.evaluate(() => JSON.stringify(localStorage))).includes(
      "设备测试正文",
    ),
  );
  await switchTo({ devices: [], revision: 4 });
  await p.getByLabel("记事本正文").waitFor({ state: "detached" });
  assert.equal(await p.getByText("调查笔记").count(), 0);
  await p.locator('.front [title="关闭"]').click();
  await shortcut("调查清单").dblclick();
  await p.getByText("填写调查报告").click();
  for (const field of await p.locator(".mission textarea").all())
    await field.fill("草稿");
  await p.getByText("提交报告", { exact: true }).click();
  await p.getByText(/连接中断/).waitFor();
  await p.getByText("提交报告", { exact: true }).click();
  await p.getByText("BE", { exact: true }).waitFor();
  assert.equal(ids[0], ids[1]);
  await switchTo({ worldId: "two", revision: 1, theme: "red" });
  await p.locator(".desktop.scarlet").waitFor();
  await shortcut("调查清单").dblclick();
  await p.getByText("填写调查报告").click();
  assert.equal(await p.locator(".mission textarea").first().inputValue(), "");
  assert.deepEqual(errors, []);
  console.log(
    "Mock service: stale grants, reconnect, revocation, retry, world switch OK",
  );
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-500));
  throw e;
} finally {
  release();
  await browser.close();
  server.httpServer.close();
}
