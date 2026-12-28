import type { Action } from "./load.ts";
import type { Entry } from "../core.ts";
export interface Download {
  id: string;
  version: string;
  source: string;
  actionId: string;
  received: string;
  name: string;
  body: string;
  target: string;
}
export function execute(
  action: Action,
  endpoints: Record<string, string>,
  handlers: {
    go: (route: string) => void;
    open: (id: string) => void;
    save: (a: Extract<Action, { type: "saveText" }>, body: string) => void;
  },
) {
  switch (action.type) {
    case "openPage":
      return handlers.go(action.pageId);
    case "openFile":
      return handlers.open(action.fileId);
    case "offlineLink":
      return handlers.go("offline:" + endpoints[action.endpoint]);
    case "saveText":
      return handlers.save(
        action,
        action.body.replace(
          /\{\{endpoint:([A-Za-z][\w.-]*)\}\}/g,
          (_, id) => endpoints[id],
        ),
      );
  }
}
export function saveDownload(
  list: Download[],
  entries: Entry[],
  version: string,
  source: string,
  action: Extract<Action, { type: "saveText" }>,
  body: string,
) {
  const id = "saved." + action.fileKey + ":" + version;
  if (list.some((x) => x.id === id)) return id;
  let name = action.name,
    n = 1;
  while (
    entries.some(
      (e) =>
        e.parent === action.targetFolder &&
        e.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    name = action.name.replace(/(\.[^.]+)?$/, " (" + n++ + ")$1");
  }
  list.unshift({
    id,
    version,
    source,
    actionId: action.id,
    received: new Date().toISOString(),
    name,
    body,
    target: action.targetFolder,
  });
  return id;
}
export function downloadEntry(d: Download): Entry {
  return {
    id: d.id,
    kind: "text",
    date: d.received.slice(0, 10),
    parent: d.target,
    name: d.name,
    body: d.body,
  };
}
export function readDownloads(data: unknown, actions: Action[]) {
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  return data.filter((d): d is Download => {
    if (
      !d ||
      ![
        "id",
        "version",
        "source",
        "actionId",
        "received",
        "target",
        "name",
        "body",
      ].every((k) => typeof d[k] === "string") ||
      !Number.isFinite(Date.parse(d.received)) ||
      seen.has(d.id)
    )
      return false;
    const action = actions.find((a) => a.id === d.actionId);
    if (
      action?.type !== "saveText" ||
      d.id !== "saved." + action.fileKey + ":" + d.version
    )
      return false;
    seen.add(d.id);
    return true;
  });
}
