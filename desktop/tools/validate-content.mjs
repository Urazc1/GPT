import { readFileSync, realpathSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";

export function loadPack(root = "content", watch = () => {}) {
  root = realpathSync(root);
  function read(file) {
    try {
      const path = realpathSync(resolve(root, file)),
        rel = relative(root, path);
      if (rel.startsWith("..") || isAbsolute(rel)) throw Error("路径越界");
      watch(path);
      return JSON.parse(readFileSync(path, "utf8"));
    } catch (e) {
      throw Error(file + " " + e.message);
    }
  }
  const schema = read("schema.json");
  const ajv = new Ajv({ allErrors: true, verbose: true });
  formats(ajv);
  ajv.addSchema(schema, "desktop");
  function checked(file, kind) {
    const data = read(file);
    if (!ajv.validate("desktop#/$defs/" + kind, data)) {
      const errors = ajv.errors
        .filter((e) => e.keyword !== "oneOf")
        .map((e) => {
          const [_, list, i] = e.instancePath.split("/");
          return (
            (data[list]?.[i]?.id || data.id || "") +
            " " +
            e.instancePath +
            " " +
            e.message +
            " " +
            JSON.stringify(e.params) +
            " " +
            JSON.stringify(e.data).slice(0, 90)
          );
        });
      throw Error(file + "\n" + errors.join("\n"));
    }
    return data;
  }
  const manifest = checked("manifest.json", "manifest");
  const { sources, shell, story, endpoints } = manifest;
  const ids = new Set([
    "recent",
    "home",
    "star",
    "downloads",
    "history",
    "recovered",
    "constructor",
    "prototype",
    "toString",
  ]);
  const origins = new Set(),
    urls = new Set(),
    names = new Set(),
    location = new Map();
  const fail = (owner, field, value) => {
    throw Error(
      (location.get(owner) || "manifest.json") +
        " [" +
        owner +
        "] " +
        field +
        " 无效或重复 " +
        JSON.stringify(value),
    );
  };
  function register(file, id) {
    if (ids.has(id) || /^(?:usr-|usb\.|saved\.)/.test(id))
      throw Error(file + " id 重复或保留 " + id);
    ids.add(id);
    location.set(id, file);
  }
  function collect(group, kind, list) {
    return sources[group].flatMap((file) => {
      const doc = checked(file, kind);
      register(file, doc.id);
      if (kind === "site") {
        const origin = new URL(doc.origin).origin;
        if (origins.has(origin)) fail(doc.id, "origin", origin);
        origins.add(origin);
      }
      return doc[list].map((x) => {
        register(file, x.id);
        if (kind !== "site") return x;
        const url = new URL(x.path, doc.origin);
        if (
          url.origin !== new URL(doc.origin).origin ||
          urls.has(url.href) ||
          url.origin === "http://local.test" ||
          Object.values(endpoints).some((v) => new URL(v).href === url.href)
        )
          fail(x.id, "path", x.path);
        urls.add(url.href);
        return { ...x, url: url.href };
      });
    });
  }
  const entries = collect("trees", "tree", "entries"),
    pages = collect("sites", "site", "pages"),
    actions = collect("actions", "actions", "items");
  const files = new Map(entries.map((x) => [x.id, x])),
    web = new Map(pages.map((x) => [x.id, x])),
    buttons = new Map(actions.map((x) => [x.id, x]));
  const folder = (id) =>
    ["pc", "drive", "folder"].includes(files.get(id)?.kind);
  for (const e of entries) {
    if (e.parent && !folder(e.parent)) fail(e.id, "parent", e.parent);
    const seen = new Set([e.id]);
    for (let p = e.parent; p; p = files.get(p)?.parent) {
      if (seen.has(p)) fail(e.id, "parent 循环", p);
      seen.add(p);
    }
    const name = e.parent + "/" + e.name.normalize("NFKC").trim().toLowerCase();
    if (!e.name.trim() || names.has(name)) fail(e.id, "name", e.name);
    names.add(name);
    if (
      ([
        "web",
        "mission",
        "pc",
        "music",
        "bin",
        "theme",
        "sound",
        "time",
        "system",
        "prefs",
        "about",
      ].includes(e.kind) &&
        e.id !== e.kind) ||
      ["qq"].includes(e.id)
    )
      fail(e.id, "kind", e.kind);
    if ((e.kind === "photo") !== !!e.art) fail(e.id, "art", e.art);
  }
  for (const [id, k] of Object.entries({
    pc: "pc",
    desk: "folder",
    user: "folder",
    docs: "folder",
    notepad: "text",
    mission: "mission",
    web: "web",
    bin: "bin",
    theme: "theme",
    prefs: "prefs",
    time: "time",
    about: "about",
    system: "system",
    sound: "sound",
    manager: "blocked",
  }))
    if (files.get(id)?.kind !== k) fail("shell", "缺少系统入口", id);
  if (
    !["b2-demo", "b2"].includes(manifest.profile) ||
    shell.favorites.length ||
    shell.recent.length
  )
    fail("shell", "profile / favorites / recent", manifest.profile);
  if (files.get(shell.downloads)?.kind !== "folder")
    fail("shell", "downloads", shell.downloads);
  for (const id of shell.desktop)
    if (!files.has(id)) fail("shell", "desktop", id);
  for (const id of Object.values(shell.navigation || {}))
    if (!web.has(id)) fail("shell", "navigation", id);
  for (const issue of story.issues) {
    if (!files.has(issue.fileId)) fail(issue.title, "fileId", issue.fileId);
    if (!web.has(issue.pageId)) fail(issue.title, "pageId", issue.pageId);
  }
  const used = new Set();
  for (const page of pages)
    for (const b of page.blocks)
      if (b.kind === "action") {
        if (!buttons.has(b.actionId)) fail(page.id, "actionId", b.actionId);
        used.add(b.actionId);
      }
  const endpoint = (a, id) => {
    if (!Object.hasOwn(endpoints, id)) fail(a.id, "endpoint", id);
  };
  for (const a of actions) {
    if (a.type === "offlineLink") endpoint(a, a.endpoint);
    if (a.type === "openFile" && !files.has(a.fileId))
      fail(a.id, "fileId", a.fileId);
    if (a.type === "openPage" && !web.has(a.pageId))
      fail(a.id, "pageId", a.pageId);
    if (a.type === "saveText") {
      register(location.get(a.id), a.fileKey);
      if (files.get(a.targetFolder)?.kind !== "folder")
        fail(a.id, "targetFolder", a.targetFolder);
      const rest = a.body.replace(
        /\{\{endpoint:([A-Za-z][\w.-]*)\}\}/g,
        (_, id) => {
          endpoint(a, id);
          return "";
        },
      );
      if (/\{\{|\}\}/.test(rest)) fail(a.id, "body", rest);
    }
  }
  const visit = buttons.get("room.visit"),
    save = buttons.get("room.download");
  if (
    visit?.type !== "offlineLink" ||
    !used.has(visit.id) ||
    save?.type !== "saveText" ||
    !used.has(save.id) ||
    !save.body.includes("{{endpoint:" + visit.endpoint + "}}") ||
    !pages.some(
      (p) =>
        p.template === "snapshot" &&
        p.blocks.some((b) => b.actionId === visit.id),
    ) ||
    !pages.some(
      (p) =>
        p.template === "article" &&
        p.blocks.some((b) => b.actionId === save.id),
    )
  )
    fail("room.download", "两条独立入口", visit?.endpoint);
  return { manifest, entries, pages, actions, bin: [] };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const p = loadPack();
  console.log(
    p.manifest.contentVersion,
    p.entries.length,
    "个条目",
    p.pages.length,
    "页",
    p.actions.length,
    "个动作",
  );
}
