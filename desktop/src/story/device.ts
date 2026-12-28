import { keyFor, type Snapshot, type Device } from "./client.ts";
import type { Entry } from "../core.ts";
import { indexTree } from "../catalog/tree.ts";
export function mountDevice(s: Snapshot, d: Device): Entry[] {
  if (
    !s.devices.includes("usb.xu") ||
    keyFor(s) !== keyFor({ ...s, ...d }) ||
    !d.instanceId ||
    !d.playerId ||
    !d.worldId ||
    s.revision !== d.revision ||
    s.contentVersion !== d.contentVersion
  )
    throw Error("设备状态过期");
  const root: Entry = {
    id: "usb.xu",
    kind: "drive",
    parent: "pc",
    name: "可移动磁盘 (G:)",
    date: "",
    body: "",
    device: true,
  };
  const entries: Entry[] = [root];
  for (const e of d.entries) {
    if (
      !/^usb\.xu\.[\w.-]+$/.test(e.id) ||
      typeof e.name !== "string" ||
      typeof e.parent !== "string" ||
      !["text", "folder", "locked"].includes(e.kind) ||
      (e.body !== undefined && typeof e.body !== "string")
    )
      throw Error("设备格式错误");
    entries.push({
      id: e.id,
      name: e.name,
      parent: e.parent,
      kind: e.kind,
      device: true,
      date: e.date || "",
      body: e.kind === "text" ? e.body || "" : "",
    });
  }
  const tree = indexTree([
    { id: "pc", kind: "pc", parent: "", name: "", body: "", date: "" },
    ...entries,
  ]);
  if (
    tree.byId.size !== entries.length + 1 ||
    entries
      .slice(1)
      .some(
        (e) =>
          !tree.visible(e, false) ||
          !["folder", "drive"].includes(tree.byId.get(e.parent)?.kind || ""),
      )
  )
    throw Error("设备目录无效");
  return entries;
}
