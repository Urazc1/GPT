<script setup lang="ts">
import { computed, ref, watch, nextTick } from "vue";
import { shell } from "./catalog/profile";
import { tree, visible, desktopIds, visibleEntries } from "./session";
import { findFiles, type Entry } from "./core";
import {
  state,
  entries,
  label,
  get,
  open,
  path,
  fileMenu,
  popup,
  create,
  restore,
  rename,
  remove,
  propsOf,
  type Win,
} from "./session";
import Icon from "./Icon.vue";
const { win } = defineProps<{ win: Win }>();
const trail = ref([{ id: win.id, q: win.param, y: 0 }]),
  index = ref(0),
  here = computed(() => trail.value[index.value]),
  dir = computed(() =>
    visible(here.value.id) ? get(here.value.id)! : get("pc")!,
  ),
  q = ref(win.param),
  date = ref(false),
  pick = ref(""),
  search = ref<HTMLInputElement>(),
  list = ref<HTMLElement>();
watch(
  () => win.param,
  (v) => {
    q.value = v;
    go("pc", v);
  },
);
const crumbs = computed(() => tree.value.chain(dir.value));
const isRecent = computed(() => here.value.id === "recent");
function searchAll() {
  const text = q.value.trim();
  go(text ? "pc" : "recent", text);
}
const descending = ref(false);
function sort(byDate: boolean) {
  descending.value = byDate === date.value ? !descending.value : byDate;
  date.value = byDate;
}
const selected = computed(() =>
  visible(pick.value) ? get(pick.value) : undefined,
);
const items = computed(() => {
  const a = entries.value;
  if (isRecent.value)
    return [...new Set([...state.recent, ...shell.recent])]
      .map(get)
      .filter((e): e is Entry => !!e && !!e.parent && visible(e.id));
  if (here.value.q)
    return findFiles(
      a.filter((e) => e.parent),
      here.value.q,
      state.hidden,
      tree.value,
    );
  if (dir.value.id === "bin") return a.filter((e) => e.trash);
  const children =
    dir.value.id === "desk"
      ? desktopIds.value.map((id) => get(id)!)
      : tree.value.childrenByParent.get(dir.value.id) || [];
  return children
    .filter((e) => visible(e.id))
    .sort((x, y) => {
      if (x.kind === "folder" && y.kind !== "folder") return -1;
      if (x.kind !== "folder" && y.kind === "folder") return 1;
      const n = date.value
        ? new Date(x.date).getTime() - new Date(y.date).getTime()
        : x.name.localeCompare(y.name, "zh");
      return descending.value ? -n : n;
    });
});
function save() {
  here.value.y = list.value?.scrollTop || 0;
}
function step(n: number) {
  save();
  index.value += n;
  q.value = here.value.q;
  pick.value = "";
  nextTick(() => {
    if (list.value) list.value.scrollTop = here.value.y;
  });
}
function go(id: string, s = "") {
  trail.value.splice(index.value + 1, Infinity, { id, q: s, y: 0 });
  step(1);
}
function enter(e: Entry) {
  if (e.trash) return restore(e);
  if (["folder", "drive", "pc", "bin"].includes(e.kind)) go(e.id);
  else open(e.id);
}
function ctx(ev: MouseEvent) {
  if (dir.value.id === "bin") {
    popup(ev, [["属性", () => propsOf(dir.value)]]);
    return;
  }
  popup(ev, [
    ["新建文件夹", () => create(dir.value.id, true)],
    ["新建文本文档", () => create(dir.value.id)],
    ["文件夹和搜索选项", () => open("prefs")],
    ["属性", () => propsOf(dir.value)],
  ]);
}
function key(e: KeyboardEvent) {
  if (e.target instanceof HTMLInputElement) return;
  const v = selected.value;
  if (["ArrowDown", "ArrowUp"].includes(e.key) && items.value.length) {
    e.preventDefault();
    const n = items.value.findIndex((t) => t.id === v?.id);
    const buttons = list.value!.querySelectorAll<HTMLButtonElement>(".entry");
    buttons[
      (n + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length
    ]?.focus();
  }
  if (v) {
    if (e.key === "F2") rename(v);
    if (e.key === "Delete") remove(v);
    if (e.altKey && e.key === "Enter") {
      e.preventDefault();
      propsOf(v);
    }
  }
  if (e.key === "Backspace" && dir.value.parent) go(dir.value.parent);
  if (e.altKey && e.key === "ArrowLeft" && index.value) step(-1);
  if (
    e.altKey &&
    e.key === "ArrowRight" &&
    index.value < trail.value.length - 1
  )
    step(1);
}
defineExpose({ focus: () => search.value?.focus() });
</script>
<template>
  <div class="explorer" @keydown="key" @contextmenu="ctx">
    <div class="address">
      <button :disabled="!index" @click="step(-1)">◀</button
      ><button :disabled="index === trail.length - 1" @click="step(1)">▶</button
      ><button :disabled="!dir.parent" @click="go(dir.parent)">↑</button
      ><span class="crumbs"
        ><template v-if="here.q || isRecent">{{
          here.q ? "搜索结果" : "最近访问"
        }}</template
        ><template v-else
          ><template v-for="(part, i) in crumbs"
            ><em v-if="i">›</em
            ><button @click="go(part.id)">{{ part.name }}</button></template
          ></template
        ></span
      ><input
        ref="search"
        placeholder="搜索计算机"
        aria-label="搜索计算机"
        v-model="q"
        @keydown.enter="searchAll"
      />
    </div>
    <div class="toolbar">
      <button @click="ctx">组织 ▾</button
      ><button @click="go('recent')">最近访问</button
      ><button @click="open('prefs')">文件夹选项</button
      ><template v-if="dir.id !== 'bin'"
        ><button @click="create(dir.id, true)">新建文件夹</button
        ><button @click="create(dir.id)">新建文本文档</button></template
      >
    </div>
    <div class="sides">
      <aside>
        <b>★ 收藏夹</b
        ><button
          v-for="s in [
            'desk',
            shell.downloads,
            'docs',
            'photos',
            'cases',
            'pc',
            ...visibleEntries
              .filter((e) => e.kind === 'drive')
              .map((e) => e.id),
            'bin',
          ].filter(visible)"
          @click="go(s)"
        >
          <Icon :e="get(s)!" />{{ get(s)?.name }}
        </button>
      </aside>
      <main ref="list" :class="{ disks: here.id === 'pc' && !here.q }">
        <div v-if="here.id === 'pc' && !here.q" class="group">
          ▾　{{ items.some((e) => e.device) ? "磁盘驱动器" : "硬盘驱动器" }} ({{
            items.length
          }})
        </div>
        <div v-else class="cols">
          <button @click="sort(false)">
            名称 {{ date ? "" : descending ? "▾" : "▴" }}</button
          ><button @click="sort(true)">
            修改日期 {{ !date ? "" : descending ? "▾" : "▴" }}
          </button>
        </div>
        <button
          v-for="e in items"
          :key="e.id"
          class="entry"
          :class="{ picked: pick === e.id, ghosted: e.hidden }"
          @focus="pick = e.id"
          @click="
            pick = e.id;
            if ($event.detail === 0) enter(e);
          "
          @pointerup="$event.pointerType === 'touch' && enter(e)"
          @dblclick="enter(e)"
          @contextmenu="fileMenu($event, e)"
        >
          <Icon :e="e" /><span
            >{{ label(e)
            }}<small v-if="e.device && e.kind === 'drive'"
              >可移动存储设备 · 只读</small
            ><small v-else-if="e.kind === 'drive'"
              ><progress
                :value="[68, 42, 54, 72]['CDEF'.indexOf(e.id)]"
                max="100"
              ></progress>
              {{
                Math.round(
                  Number(e.body) *
                    [0.32, 0.58, 0.46, 0.28]["CDEF".indexOf(e.id)],
                )
              }}
              GB 可用，共 {{ e.body }} GB</small
            ><small v-else-if="here.q || e.trash"
              >{{ path(e) }}　{{ e.body.slice(0, 58) }}</small
            ></span
          ><time>{{ e.kind === "drive" ? "" : e.date }}</time>
        </button>
        <p v-if="!items.length">
          {{
            here.q
              ? "没有匹配项。搜索范围为本机文件，可换词或到浏览器搜索网页。"
              : "此文件夹为空。"
          }}
        </p>
      </main>
    </div>
    <footer>
      {{ items.length }} 个项目　{{ selected ? path(selected) : "" }}
    </footer>
  </div>
</template>
<style scoped>
.address .crumbs {
  display: flex;
  align-items: center;
  overflow: auto;
  scrollbar-width: none;
  gap: 2px;
  padding: 1px 2px;
  flex-direction: row;
  min-width: 32px;
}
.address .crumbs button {
  background: none;
  border-radius: 1px;
  color: #1a3657;
  width: auto;
  padding: 2px 5px;
  white-space: nowrap;
  flex: none;
  height: 23px;
}
.address .crumbs button:hover {
  background: #cee8ff;
}
em {
  font-style: normal;
  font-weight: bold;
  color: #38688e;
}
.sides main.disks {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
  align-content: start;
  padding: 12px;
  gap: 6px;
}
.group {
  grid-column: 1/-1;
  color: #164b8b;
  display: flex;
  align-items: center;
  white-space: nowrap;
}
.group:after {
  content: "";
  height: 1px;
  background: #b6cde0;
  flex: 1;
  margin-left: 8px;
}
.disks .entry .ico {
  width: 48px;
  height: 48px;
}
.disks .entry time {
  display: none;
}
.disks .entry progress {
  display: block;
  width: 95%;
  height: 15px;
  margin: 2px 0;
}
.disks .entry small {
  font-size: 12px;
}
.disks .entry progress::-webkit-progress-bar {
  background: linear-gradient(#d5d5d5, #fefefe);
  border: 1px solid #b8b8b8;
}
.disks .entry progress::-webkit-progress-value {
  background: linear-gradient(#92d9fd, #43aeee 45%, #0781d4 52%, #32b2ed);
}
.disks .entry progress {
  appearance: none;
}
</style>
