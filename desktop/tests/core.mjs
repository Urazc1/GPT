import test from "node:test";
import assert from "node:assert/strict";
import { match, findFiles, load, fresh } from "../src/core.ts";
import { files, pages } from "../src/content.ts";
import { directories, filenames, programIcons } from "../src/ra2.ts";
test("E drive has the complete Ra2 tree without file content", () => {
  assert.ok(!files.some((e) => e.id === "control" || e.name === "控制面板"));
  assert.equal(files.find((e) => e.id === "Ra2")?.parent, "E");
  assert.equal(directories.length, 9);
  assert.equal(filenames.length, 367);
  const children = files.filter((e) => e.id.startsWith("Ra2/"));
  assert.equal(children.length, 376);
  assert.ok(
    children.every((e) => e.body === "" && e.id === e.parent + "/" + e.name),
  );
  assert.equal(children.filter((e) => e.kind === "exe").length, 17);
  assert.equal(Object.keys(programIcons).length, 15);
  for (const name of [
    "Ra2.exe",
    "RA2MD.exe",
    "YURI.exe",
    "启动游戏.exe",
    "game.exe",
    "gamemd.exe",
  ]) {
    assert.ok(programIcons["Ra2/" + name]);
    assert.equal(findFiles(files, name, false)[0].name, name);
  }
});
test("entries and parents are unique and reachable", () => {
  const ids = new Set(files.map((e) => e.id));
  assert.equal(ids.size, files.length);
  files.forEach((e) => assert.ok(!e.parent || ids.has(e.parent)));
});
test("search ranges and synonyms", () => {
  for (const [q, id] of [
    ["放学别回头", "walk"],
    ["黄票", "friend"],
    ["航拍　不是航拍", "alias"],
    ["ＤＳＣ０７１６", "raw1"],
  ])
    assert.ok(findFiles(files, q, false).some((e) => e.id === id));
  assert.ok(pages.some((p) => p[0] === "cache" && match("等我一下", p[2])));
  assert.ok(!findFiles(files, "冲印清单", false).length);
  assert.ok(findFiles(files, "冲印清单", true).length);
  assert.ok(!findFiles(files, "林冬", true).length);
});
test("corrupt storage", () => {
  assert.deepEqual(load("bad"), fresh());
  assert.deepEqual(
    load('{"files":[null],"positions":{"x":null},"boxes":{"web":[]}}'),
    fresh(),
  );
  assert.deepEqual(load(JSON.stringify(fresh())), fresh());
});
test("file search uses visible Chinese paths without internal IDs", () => {
  assert.ok(
    findFiles(files, "长春都市传说 第四期 走访", false).some(
      (e) => e.id === "walk",
    ),
  );
  assert.ok(!findFiles(files, "issue3", true).length);
  assert.ok(!findFiles(files, "raw1", true).length);
});
