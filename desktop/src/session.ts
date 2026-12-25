import { ref, reactive, computed, watch } from "vue";
import { key, load, fresh, type Entry } from "./core";
import { files, bin } from "./content";
export const state = reactive(read()),
  volatile = ref(false);
function read() {
  try {
    const data = load(localStorage.getItem(key));
    const ids = new Set([...files, ...data.files].map((e) => e.id));
    data.pinned = data.pinned.filter((id) =>
      files.some((f) => f.id === id && !f.parent),
    );
    data.recent = data.recent.filter((id) => ids.has(id));
    data.seen = data.seen.filter((id) => ids.has(id));
    return data;
  } catch {
    return fresh();
  }
}
watch(
  state,
  () => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      volatile.value = true;
    }
  },
  { deep: true },
);
export const entries = computed(() => [
  ...files.map((e) =>
    bin.includes(e.id) && !state.restored.includes(e.id)
      ? { ...e, trash: true }
      : e,
  ),
  ...state.files,
]);
const byId = computed(() => new Map(entries.value.map((e) => [e.id, e])));
export function get(id: string) {
  return byId.value.get(id);
}
export function path(e: Entry): string {
  let p = e,
    a = [p.name];
  for (let i = 0; i < 10; i++) {
    const n = get(p.parent);
    if (!n) break;
    a.unshift(n.name);
    p = n;
  }
  return a.join(" › ");
}
export function label(e: Entry) {
  return state.extensions || e.kind === "file"
    ? e.name
    : e.name.replace(/\.(txt|jpg|bmp|rar|dat|tmp)$/i, "");
}
export const icons: Record<string, string> = {
  pc: "pc",
  bin: "bin",
  user: "user",
  photos: "photos",
  web: "web",
  qq: "qq",
  music: "music",
  ps: "ps",
  notepad: "text",
  game: "game",
  system: "pc",
};
export const icon = (e: Entry) => icons[e.id] || e.kind;
export const windows = ref<
  {
    id: string;
    x: number;
    y: number;
    w: number;
    h: number;
    z: number;
    min: boolean;
    max: boolean;
    scale?: number;
    param: string;
  }[]
>([]);
let z = 5;
export type Win = (typeof windows.value)[number];
export function focusWin(w: Win) {
  w.min = false;
  w.z = ++z;
}
export const active = computed(
  () => windows.value.filter((w) => !w.min).sort((a, b) => b.z - a.z)[0],
);
export type Dialog =
  | { kind: "notice"; title: string; text: string; success: boolean }
  | {
      kind: "name";
      title: string;
      initial: string;
      accept: (value: string) => void;
    }
  | { kind: "properties"; title: string; entry: Entry };
export const message = ref<Dialog>(),
  external = ref(false);
export function show(text: string, title = "Windows", success = false) {
  message.value = { kind: "notice", title, text, success };
}
export function close(w: Win) {
  windows.value = windows.value.filter((x) => x.id !== w.id);
}
export function fit(w: Win) {
  if (w.scale !== undefined) {
    w.scale = Math.min(
      1,
      innerWidth / w.w,
      Math.max(1, innerHeight - 40) / w.h,
    );
  } else {
    w.w = Math.min(Math.max(325, w.w), innerWidth);
    w.h = Math.min(Math.max(220, w.h), innerHeight - 40);
  }
  w.x = Math.max(0, Math.min(w.x, innerWidth - w.w * (w.scale ?? 1)));
  w.y = Math.max(0, Math.min(w.y, innerHeight - 40 - w.h * (w.scale ?? 1)));
}
export function sizeSkin(w: Win, width: number, height: number) {
  w.w = width;
  w.h = height;
  fit(w);
}
export function open(id: string, param = "") {
  const e = get(id);
  if (!e) return;
  if (e.trash) return restore(e);
  if (e.kind === "exe" || e.kind === "file")
    return show("Windows 无法访问指定的设备、路径或文件。", e.name);
  if (e.kind === "blocked")
    return show("任务管理器已被系统管理员停用。", "任务管理器");
  if (e.kind === "broken" || e.kind === "locked")
    return show(
      e.kind === "locked"
        ? "您当前无权访问该文件夹。"
        : "Windows 无法打开此文件。文件损坏或关联的程序已丢失。",
      e.name,
    );
  state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 15);
  if (!state.seen.includes(id)) state.seen.push(id);
  const old = windows.value.find((w) => w.id === id);
  if (old) {
    focusWin(old);
    if (param) old.param = param;
    return;
  }
  const [a, b] = [
    "prefs",
    "theme",
    "about",
    "sound",
    "system",
    "time",
    "zip",
  ].includes(e.kind)
    ? [455, 345]
    : e.kind === "text"
      ? [560, 380]
      : e.kind === "qq"
        ? [590, 505]
        : [810, 553];
  const offset = (windows.value.length % 5) * 22;
  const [x, y, w, h] = state.boxes[id] || [
    Math.max(0, (innerWidth - a) * 0.43 - 40) + offset,
    Math.max(0, (innerHeight - b) * 0.32) + offset,
    a,
    b,
  ];
  const obj: Win = { id, x, y, w, h, z: ++z, min: false, max: false, param };
  if (id === "qq" || id === "music") {
    obj.scale = 1;
    if (id === "qq") sizeSkin(obj, 376, 292);
    else sizeSkin(obj, 327, 486);
    obj.x = Math.round((innerWidth - obj.w * obj.scale) / 2) + offset;
    obj.y = Math.round((innerHeight - 40 - obj.h * obj.scale) / 2) + offset;
  }
  fit(obj);
  windows.value.push(obj);
}
export function propsOf(entry: Entry) {
  message.value = { kind: "properties", title: entry.name + " 属性", entry };
}
export function create(parent: string, folder = false, name = "", body = "") {
  if (parent === "bin") return;
  if (parent === "pc") parent = "docs";
  if (!name) {
    message.value = {
      kind: "name",
      title: folder ? "新建文件夹" : body ? "另存为" : "新建文本文档",
      initial: folder ? "新建文件夹" : "新建文本文档.txt",
      accept: (value) => create(parent, folder, value, body),
    };
    return;
  }
  if (/[\\/:*?"<>|]/.test(name) || name.length > 90)
    return show("名称过长或包含无效字符。");
  if (!folder && !name.endsWith(".txt")) name += ".txt";
  if (
    entries.value.some(
      (x) => !x.trash && x.parent === parent && x.name === name,
    )
  )
    return show("此位置已有同名文件。");
  const id = "usr-" + Date.now();
  state.files.push({
    id,
    parent,
    name,
    body,
    user: true,
    kind: folder ? "folder" : "text",
    date: new Date().toLocaleDateString(),
  });
  if (!folder) open(id);
}
export function drag(
  e: PointerEvent,
  move: (x: number, y: number) => void,
  after = () => {},
) {
  if (e.button) return;
  const m = (a: PointerEvent) =>
    move(a.clientX - e.clientX, a.clientY - e.clientY);
  const end = () => {
    window.removeEventListener("pointermove", m);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    after();
  };
  window.addEventListener("pointermove", m);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}
export const menu = ref<{
  x: number;
  y: number;
  items: [string, () => void][];
} | null>(null);
export function popup(ev: MouseEvent, items: [string, () => void][]) {
  ev.preventDefault();
  ev.stopPropagation();
  menu.value = {
    x: Math.max(0, Math.min(ev.clientX, innerWidth - 207)),
    y: Math.max(0, Math.min(ev.clientY, innerHeight - items.length * 29 - 15)),
    items,
  };
}
export function restore(e: Entry) {
  if (e.user) {
    const f = state.files.find((x) => x.id === e.id);
    if (f) f.trash = false;
  } else if (!state.restored.includes(e.id)) state.restored.push(e.id);
  show("已还原到 " + path(e), "回收站", true);
}
export function rename(e: Entry) {
  if (!e.user) return show("访问被拒绝。原始资料受保护。");
  message.value = {
    kind: "name",
    title: "重命名",
    initial: e.name,
    accept: (n) => {
      if (n === e.name) return;
      if (/[\\/:*?"<>|]/.test(n) || n.length > 90)
        return show("名称过长或包含无效字符。", "重命名");
      if (
        entries.value.some(
          (f) => !f.trash && f.name === n && f.parent === e.parent,
        )
      )
        return show("此位置已有同名文件。", "重命名");
      e.name = n;
    },
  };
}
export function remove(e: Entry) {
  if (!e.user) return show("访问被拒绝。原始资料受保护。");
  if (entries.value.some((f) => f.parent === e.id))
    return show("请先移走文件夹内的文件。");
  windows.value = windows.value.filter((w) => w.id !== e.id);
  e.trash = true;
}
export function fileMenu(ev: MouseEvent, e: Entry) {
  const items: [string, () => void][] = [["打开", () => open(e.id)]];
  if (e.trash) items.push(["还原", () => restore(e)]);
  else if (e.id === "pc") items.push(["系统信息", () => open("system")]);
  else if (e.id !== "bin") {
    items.push(["重命名", () => rename(e)], ["删除", () => remove(e)]);
    if (e.user && e.kind === "text")
      items.push([
        "移动到" + (e.parent === "desk" ? "我的文档" : "桌面"),
        () => (e.parent = e.parent === "desk" ? "docs" : "desk"),
      ]);
  }
  items.push(["属性", () => propsOf(e)]);
  popup(ev, items);
}
