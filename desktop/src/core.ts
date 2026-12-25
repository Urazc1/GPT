export const key = "xch:desktop:v1";
export const normalize = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s，。！？：、·“”‘’,.!?:;"'_-]/gu, "");
export function match(q: string, ...parts: string[]) {
  const hay = normalize(parts.join(" "));
  return q
    .trim()
    .split(/\s+/)
    .every((x) => hay.includes(normalize(x)));
}
export interface Entry {
  id: string;
  name: string;
  parent: string;
  kind: string;
  body: string;
  date: string;
  alias?: string;
  hidden?: boolean;
  user?: boolean;
  trash?: boolean;
}
export function findFiles(files: Entry[], q: string, visible: boolean) {
  const names = new Map(files.map((e) => [e.id, e]));
  function parentNames(entry: Entry) {
    const parts: string[] = [];
    const seen = new Set<string>();
    let next = names.get(entry.parent);
    while (next && !seen.has(next.id)) {
      parts.push(next.name);
      seen.add(next.id);
      next = names.get(next.parent);
    }
    return parts.reverse().join("/");
  }
  const score = (e: Entry) =>
    normalize(e.name) === normalize(q)
      ? 3
      : match(q, e.name, e.alias || "")
        ? 2
        : 1;
  return files
    .filter(
      (e) =>
        !e.trash &&
        (visible || !e.hidden) &&
        match(q, e.name, e.body, e.alias || "", parentNames(e)),
    )
    .sort((a, b) => score(b) - score(a));
}
export function fresh() {
  return {
    booted: false,
    qqAuto: false,
    qqRemember: true,
    qqDusk: false,
    basic: false,
    hidden: false,
    extensions: false,
    note: true,
    clock: true,
    weather: true,
    showDesktop: true,
    recent: [] as string[],
    history: [] as string[],
    pinned: ["web", "pc", "qq", "music"],
    seen: [] as string[],
    positions: {} as Record<string, number[]>,
    boxes: {} as Record<string, number[]>,
    files: [] as Entry[],
    restored: [] as string[],
    bios: [0, 0, 0, 0, 0, 0],
    mute: false,
    ambient: true,
  };
}
export function load(raw: string | null) {
  const data = fresh();
  try {
    const obj = JSON.parse(raw || "null");
    if (!obj || typeof obj !== "object") return data;
    for (const [k, val] of Object.entries(data)) {
      const v = obj[k];
      if (typeof val === "boolean" && typeof v === "boolean")
        Object.assign(data, { [k]: v });
      if (Array.isArray(val) && Array.isArray(v)) {
        if (k === "files")
          data.files = v.filter(
            (x) =>
              x?.user === true &&
              ["text", "folder"].includes(x.kind) &&
              ["id", "parent", "name", "body", "date"].every(
                (a) => typeof x[a] === "string",
              ) &&
              /^usr-\d+$/.test(x.id) &&
              (x.alias === undefined || typeof x.alias === "string"),
          );
        else if (k === "bios") {
          if (v.length === 6 && v.every((x) => x === 0 || x === 1))
            data.bios = v;
        } else
          Object.assign(data, {
            [k]: [...new Set(v.filter((x) => typeof x === "string"))],
          });
      }
      if ((k === "positions" || k === "boxes") && v && typeof v === "object")
        data[k] = Object.fromEntries(
          Object.entries(v).filter(
            ([, a]) =>
              Array.isArray(a) &&
              a.length === (k === "boxes" ? 4 : 2) &&
              a.every(Number.isFinite) &&
              (k !== "boxes" || (a[2] >= 250 && a[3] >= 160)),
          ),
        ) as Record<string, number[]>;
    }
  } catch {}
  return data;
}
