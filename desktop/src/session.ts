import { ref, reactive, computed, watch } from "vue";
import { key, type Entry } from "./core";
import { indexTree } from "./catalog/tree";
import { materialize } from "./catalog/load";
import {
  pack,
  shell,
  legacy,
  actions,
  endpoints,
  story,
  contentVersion,
} from "./catalog/profile";
import { downloadEntry, saveDownload, execute } from "./catalog/actions";
import { readDesktop, persist } from "./catalog/storage";
import { snapshot, identity, device, volatile, observe } from "./story/runtime";
export { volatile };
const saveKey = computed(() => (legacy ? key : identity.value));
let writable = true;
function read() {
  writable = true;
  try {
    return readDesktop(
      saveKey.value ? localStorage.getItem(saveKey.value) : null,
      pack,
    );
  } catch {
    volatile.value = true;
    writable = false;
    return readDesktop(null, pack);
  }
}
export const state = reactive(read());
watch(
  state,
  () => {
    if (!saveKey.value || !writable) return;
    try {
      persist(localStorage, saveKey.value, state, legacy);
    } catch {
      volatile.value = true;
    }
  },
  { deep: true },
);
export function resetLocal() {
  Object.assign(state, readDesktop(null, pack));
  try {
    localStorage.removeItem(saveKey.value);
    writable = true;
  } catch {
    volatile.value = true;
  }
}
const files = computed(() =>
  materialize(pack, snapshot.value?.displayName || ""),
);
export const entries = computed(() => {
  const all = [
    ...files.value.map((e) =>
      pack.bin.includes(e.id) && !state.restored.includes(e.id)
        ? { ...e, trash: true }
        : e,
    ),
    ...state.files,
    ...state.downloads.map(downloadEntry),
    ...device.value,
  ];
  if (all.some((e) => e.parent === "recovered"))
    all.push({
      id: "recovered",
      kind: "folder",
      name: "找回的文件",
      date: "",
      body: "",
      parent: "docs",
    });
  return all;
});
export const tree = computed(() => indexTree(entries.value));
export const get = (id: string) => tree.value.byId.get(id);
export function visible(id: string) {
  return tree.value.visible(get(id), state.hidden);
}
export const visibleEntries = computed(() =>
  entries.value.filter((e) => visible(e.id)),
);
export const desktopIds = computed(() =>
  [
    ...new Set([
      ...shell.desktop,
      ...(tree.value.childrenByParent.get("desk") || []).map((e) => e.id),
    ]),
  ].filter(visible),
);
export function path(e: Entry) {
  return tree.value
    .chain(e)
    .map((x) => x.name)
    .join(" › ");
}
export function act(id: string, source: string, go: (route: string) => void) {
  const a = actions.get(id);
  if (!a) return show("操作不可用。");
  execute(a, endpoints, {
    go,
    open: (id) => (visible(id) ? open(id) : show("文件不可用。")),
    save: (action, body) => {
      if (!visible(action.targetFolder)) return show("下载位置不可用。");
      const file = saveDownload(
        state.downloads,
        entries.value,
        contentVersion,
        source,
        action,
        body,
      );
      open(file);
    },
  });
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
    navigation?: number;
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
export function open(id: string, param = "", record = true) {
  const e = get(id);
  if (!e || !visible(id)) return show("文件不可用。");

  if (e.kind === "exe" || e.kind === "file")
    return show("Windows 无法访问指定的设备、路径或文件。", e.name);
  if (e.kind === "blocked")
    return show("任务管理器已被系统管理员停用。", "任务管理器");
  if (e.kind === "broken" || e.kind === "locked")
    return show(
      e.kind === "locked"
        ? e.device
          ? "此回忆录已锁定，需要音乐工程编号。"
          : "您当前无权访问该文件夹。"
        : "Windows 无法打开此文件。文件损坏或关联的程序已丢失。",
      e.name,
    );
  if (!e.user) void observe(id);
  if (record)
    state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 15);
  if (record && !state.seen.includes(id)) state.seen.push(id);
  const old = windows.value.find((w) => w.id === id);
  if (old) {
    focusWin(old);
    if (param) {
      old.param = param;
      old.navigation = (old.navigation || 0) + 1;
    }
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
  if (get(parent)?.device) return show("该设备为只读。");
  if (parent === "bin" || !visible(parent)) return;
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
  let n = Date.now();
  while (get("usr-" + n)) n++;
  const id = "usr-" + n;
  state.files.push({
    id,
    parent,
    name,
    body,
    user: true,
    kind: folder ? "folder" : "text",
    date: story?.date || new Date().toLocaleDateString(),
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
  const items: [string, () => void][] = [
    ["打开", () => (e.trash ? restore(e) : open(e.id))],
  ];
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

watch(
  identity,
  () => {
    windows.value = [];
    message.value = undefined;
    menu.value = null;
    external.value = false;
    Object.assign(state, read());
  },
  { flush: "sync" },
);
watch(
  device,
  (now, old) => {
    if (old.length) {
      windows.value = windows.value.filter((w) => !w.id.startsWith("usb.xu"));
      message.value = undefined;
      menu.value = null;
    }
    if (now.length && !state.notified) {
      state.notified = true;
      show("可移动磁盘 (G:) 已连接。", "自动播放", true);
    }
  },
  { flush: "sync" },
);
watch(
  () => state.hidden,
  () => {
    windows.value = windows.value.filter((w) => visible(w.id));
  },
);
