import { load, type Entry } from "../core.ts";
import { readDownloads, type Download } from "./actions.ts";
import type { Pack } from "./load.ts";
export function readDesktop(raw: string | null, pack: Pack) {
  const data = load(raw),
    legacy = pack.manifest.profile === "legacy";
  const saved = legacy ? {} : JSON.parse(raw || "{}");
  const extra = {
    downloads: [] as Download[],
    drafts: ["", "", "", ""],
    favorites: [] as string[],
    notified: false,
    started: false,
    unsavedNote: "",
    unsaved: "",
    submission: "",
    version: pack.manifest.contentVersion,
  };
  if (!legacy) {
    if (!saved || Array.isArray(saved) || typeof saved !== "object")
      throw Error("存档不可读");
    if (!Array.isArray(saved.pinned))
      data.pinned = ["web", "pc", "mission", "notepad"];
    extra.downloads = readDownloads(saved.downloads, pack.actions);
    if (
      Array.isArray(saved.drafts) &&
      saved.drafts.length === 4 &&
      saved.drafts.every((s: unknown) => typeof s === "string")
    )
      extra.drafts = saved.drafts;
    for (const k of [
      "notified",
      "started",
      "unsavedNote",
      "unsaved",
      "submission",
    ] as const)
      if (typeof saved[k] === typeof extra[k])
        Object.assign(extra, { [k]: saved[k] });
    if (Array.isArray(saved.favorites))
      extra.favorites = saved.favorites.filter(
        (x: unknown) => typeof x === "string",
      );
    const unique = new Map<string, Entry>();
    for (const f of data.files)
      unique.set(f.id, {
        id: f.id,
        parent: f.parent,
        kind: f.kind,
        name: f.name,
        date: f.date,
        body: f.body,
        user: true,
        trash: f.trash === true,
      });
    data.files = [...unique.values()];
    const parents = new Set(
      [...pack.entries, ...data.files]
        .filter((e) => ["drive", "folder"].includes(e.kind))
        .map((e) => e.id),
    );
    parents.add("recovered");
    for (const item of [...data.files, ...extra.downloads]) {
      const key = "target" in item ? "target" : "parent";
      const parent = "target" in item ? item.target : item.parent;
      const seen = new Set([item.id]);
      let id = parent;
      while (unique.has(id) && !seen.has(id)) {
        seen.add(id);
        id = unique.get(id)!.parent;
      }
      if (!parents.has(parent) || seen.has(id))
        Object.assign(item, { [key]: "recovered" });
    }
  }
  data.pinned = data.pinned.filter((id) =>
    pack.entries.some((e) => e.id === id && !e.parent),
  );
  return { ...data, ...extra };
}
export function persist(
  storage: Storage,
  key: string,
  data: ReturnType<typeof readDesktop>,
  legacy: boolean,
) {
  if (legacy) {
    const {
      downloads,
      drafts,
      favorites,
      notified,
      started,
      unsavedNote,
      unsaved,
      submission,
      version,
      ...v1
    } = data;
    storage.setItem(key, JSON.stringify(v1));
    return;
  }
  const raw = JSON.stringify(data);
  if (!JSON.parse(raw).version) throw Error("存档版本无效");
  // A single setItem is atomic even when quota is exhausted.
  storage.setItem(key, raw);
}
