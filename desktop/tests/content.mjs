import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  cpSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadPack } from "../tools/validate-content.mjs";
import { materialize } from "../src/catalog/load.ts";
import { indexTree } from "../src/catalog/tree.ts";
import { findFiles } from "../src/core.ts";
import { siteIndex } from "../src/catalog/sites.ts";
import {
  execute,
  saveDownload,
  downloadEntry,
} from "../src/catalog/actions.ts";
import { readDesktop, persist } from "../src/catalog/storage.ts";
import { demo, keyFor } from "../src/story/client.ts";
import { mountDevice } from "../src/story/device.ts";
const pack = loadPack(),
  base = materialize(pack, "测试"),
  version = pack.manifest.contentVersion;
function patch(file, fn) {
  const tmp = mkdtempSync(join(tmpdir(), "desktop-"));
  try {
    cpSync("content", tmp, { recursive: true });
    const path = join(tmp, file);
    const json = JSON.parse(readFileSync(path, "utf8"));
    fn(json);
    writeFileSync(path, JSON.stringify(json));
    return loadPack(tmp);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
test("schema, references and isolation", () => {
  assert.throws(
    () =>
      patch("trees/issue04.json", (t) => (t.entries[0].parent = "case.room")),
    /trees.*case.room.*循环/,
  );
  assert.throws(
    () => patch("actions/issue04.json", (a) => a.items.shift()),
    /archive.room.*room.visit/,
  );
  assert.throws(
    () =>
      patch("trees/issue04.json", (t) => (t.entries[1].date = "2022-02-29")),
    /case.room.note.*date/,
  );
  assert.throws(
    () =>
      patch(
        "actions/issue04.json",
        (a) => (a.items[1].body = "{{endpoint:bad}}"),
      ),
    /endpoint/,
  );
  assert.throws(
    () =>
      patch("sites/archive.json", (a) => (a.pages[1].path = a.pages[0].path)),
    /path/,
  );
  assert.throws(
    () => patch("manifest.json", (m) => m.sources.trees.push("../bad.json")),
    /sources/,
  );
  assert.throws(
    () => patch("trees/base.json", (t) => (t.entries[1].id = "usb.xu")),
    /usb.xu/,
  );
  assert.throws(
    () => patch("trees/base.json", (t) => (t.entries[1].id = "usr-1")),
    /usr-1/,
  );
});
test("move, rename, visibility through ancestors and deep paths", () => {
  const entries = materialize(
    patch("trees/issue04.json", (t) => {
      t.entries[0].parent = "desk";
      t.entries[1].name = "新名.txt";
      t.entries[1].body = "蓝鸟";
    }),
    "小林",
  );
  const tree = indexTree(entries);
  assert.equal(tree.byId.get("user").name, "小林");
  assert.equal(tree.byId.get("pc").date, "");
  assert.equal(tree.childrenByParent.get("desk")[0].id, "case.room");
  assert.equal(
    findFiles(entries, "桌面 新名 蓝鸟", false)[0].id,
    "case.room.note",
  );
  tree.byId.get("desk").hidden = true;
  assert.equal(findFiles(entries, "蓝鸟", false).length, 0);
  assert.equal(findFiles(entries, "蓝鸟", true).length, 1);
  tree.byId.get("desk").trash = true;
  assert.equal(findFiles(entries, "蓝鸟", true).length, 0);
  const deep = Array.from({ length: 100 }, (_, i) => ({
    id: String(i),
    parent: i ? String(i - 1) : "",
    name: "目录",
  }));
  assert.equal(indexTree(deep).chain(deep[99]).length, 100);
});
test("search, extra channel, simulated address resolution and unknown URLs", () => {
  const { pages } = patch("sites/campus.json", (s) =>
    s.pages.push({
      ...s.pages[0],
      id: "test.post",
      title: "音乐教室",
      path: "/new",
      keywords: ["新词"],
      channels: ["网页", "校报"],
    }),
  );
  const web = siteIndex(pages);
  assert.equal(web.search("音乐教室", "网页")[0].id, "test.post");
  assert.equal(web.search("新词", "校报").length, 1);
  for (const term of [
    "archive.room",
    "room.visit",
    "bbs.example.invalid",
    "以下回复未收入",
  ])
    assert.equal(web.search(term, "网页").length, 0);
  assert.equal(web.resolve("https://CAMPUS.test:443/new"), "test.post");
  assert.equal(web.resolve("scope:论坛:音乐教室"), "scope:论坛:音乐教室");
  for (const url of [
    "https://missing.test/x?k=1#t/room",
    "http://localhost:3100/#t/35",
    "unknown.test",
  ])
    assert.equal(web.address(web.resolve(url)), url);
});
test("independent exits, stable snapshots, duplicate names", () => {
  const target = "https://example.test/?src=a#t/123";
  const p = patch("manifest.json", (m) => (m.endpoints["bbs.room"] = target));
  const list = [],
    entries = [...base, { name: "旧讨论_附件.htm", parent: "dl" }];
  function click(id, ver) {
    let result;
    execute(
      p.actions.find((a) => a.id === id),
      p.manifest.endpoints,
      {
        go: (s) => (result = s),
        save: (a, b) =>
          (result = saveDownload(
            list,
            [...entries, ...list.map(downloadEntry)],
            ver,
            "campus.notice",
            a,
            b,
          )),
      },
    );
    return result;
  }
  const first = click("room.download", "v1");
  assert.equal(click("room.download", "v1"), first);
  assert.equal(list.length, 1);
  assert.notEqual(list[0].name, entries.at(-1).name);
  assert.equal(siteIndex(p.pages).address(click("room.visit")), target);
  assert.ok(list[0].body.includes(target));
  p.manifest.endpoints["bbs.room"] = "https://another.test/";
  click("room.download", "v2");
  assert.ok(list[1].body.includes(target));
  assert.ok(list[0].body.includes("another.test"));
  const r = readDesktop(
    JSON.stringify({
      downloads: list,
      files: [
        {
          user: true,
          id: "usr-1",
          parent: "gone",
          kind: "text",
          name: "a",
          body: "笔记",
          date: "",
        },
      ],
    }),
    pack,
  );
  assert.equal(r.downloads.length, 2);
  assert.equal(r.files[0].parent, "recovered");
  assert.throws(
    () =>
      persist(
        {
          setItem() {
            throw Error("quota");
          },
        },
        "x",
        r,
        false,
      ),
    /quota/,
  );
});
test("fixed results, alternative investigation orders, scoped device and session", async () => {
  const issues = pack.manifest.story.issues;
  for (const result of ["NE", "BE", "invalid", "pending"]) {
    let stored = null;
    const c = demo(
      version,
      issues,
      () => stored,
      (v) => (stored = v),
      result,
    );
    const s = await c.create("甲", "a");
    assert.equal(keyFor(s), keyFor(await c.create("甲", "b")));
    assert.equal((await c.submit([])).result, "closed");
    for (const n of result === "NE" ? [3, 0, 1] : [0, 1, 2])
      await c.observe(issues[n].fileId);
    assert.equal((await c.submit(["a", "b", "c", "d"])).result, result);
    assert.equal(
      (
        await demo(
          version,
          issues,
          () => stored,
          () => {},
        ).state()
      ).canSubmit,
      true,
    );
    const device = {
      ...s,
      entries: [
        {
          id: "usb.xu.memo",
          parent: "usb.xu",
          kind: "locked",
          name: "回忆录",
          body: "不可获取",
        },
      ],
    };
    assert.throws(() => mountDevice(s, device));
    const granted = { ...s, devices: ["usb.xu"] };
    assert.equal(mountDevice(granted, device)[1].body, "");
    for (const change of [
      { playerId: "b" },
      { worldId: "next" },
      { revision: 8 },
      { contentVersion: "stale" },
    ])
      assert.throws(() => mountDevice({ ...granted, ...change }, device));
  }
});
