<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { closeSurface } from "./aero";
import Modal from "./Modal.vue";
import Boot from "./Boot.vue";
import Window from "./Window.vue";
import Icon from "./Icon.vue";
import LegacyOutside from "./LegacyOutside.vue";
import { findFiles } from "./core";
import { shell, story, legacy } from "./catalog/profile";
import { snapshot, syncError, refresh } from "./story/runtime";
import { visible, tree, desktopIds as icons, resetLocal } from "./session";
import {
  state,
  volatile,
  entries,
  get,
  open,
  label,
  windows,
  focusWin,
  active,
  fit,
  drag,
  show,
  message,
  external,
  popup,
  menu,
  create,
  fileMenu,
} from "./session";
const props = defineProps<{ skip: boolean }>();
const boot = ref(props.skip ? "" : state.booted ? "welcome" : "ghost"),
  leaving = ref(false),
  fromLogin = ref(false),
  now = ref(new Date()),
  start = ref(false),
  power = ref(false),
  trayMore = ref(false),
  all = ref(false),
  q = ref(""),
  jump = ref(""),
  width = ref(innerWidth),
  height = ref(innerHeight),
  input = ref<HTMLInputElement>();
const selected = ref(""),
  moved = ref(false);
const recent = computed(() =>
  Array.from(new Set([...state.recent, ...shell.recent]))
    .filter(visible)
    .slice(0, 7),
);
const found = computed(() =>
  findFiles(entries.value, q.value, state.hidden, tree.value).slice(0, 20),
);
const clock = computed(() =>
  now.value.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }),
);
const apps = [
  "mission",
  "web",
  "qq",
  "music",
  "notepad",
  "photos",
  "player",
  "ps",
  "game",
  "prefs",
  "theme",
  "system",
  "sound",
  "manager",
  "about",
].filter(visible);
function hide() {
  menu.value = null;
  power.value = false;
  trayMore.value = false;
  start.value = false;
  all.value = false;
  jump.value = "";
  q.value = "";
}
function launch(id: string) {
  hide();
  open(id);
}
function toggleTray() {
  const next = !trayMore.value;
  hide();
  trayMore.value = next;
}
function toggleStart() {
  const v = !start.value;
  hide();
  start.value = v;
  if (v) setTimeout(() => input.value?.focus(), 50);
}
function firstRun() {
  if (story && !state.started) {
    state.started = true;
    open("mission", "", false);
  }
}
function finishBoot(welcome: boolean) {
  state.booted = true;
  leaving.value = fromLogin.value = welcome;
  boot.value = "";
  firstRun();
}
function powerAction(s: string) {
  if (!["sleep", "locked"].includes(s)) windows.value = [];
  hide();
  boot.value = s === "logout" ? "locked" : s;
}
function reset() {
  windows.value = [];
  resetLocal();
  selected.value = "";
}
function pos(id: string, i: number) {
  const n = Math.max(1, Math.floor((height.value - 52) / 92));
  const x =
    i < 0
      ? width.value - (id === "note" ? 228 : 172)
      : 9 + Math.floor(i / n) * 92;
  const y =
    i < 0
      ? ({ note: 284, clock: 22, weather: 185 } as Record<string, number>)[id]
      : 8 + (i % n) * 92;
  const [a, b] = state.positions[id] || [x, y];
  return [
    Math.max(0, Math.min(a, width.value - (i < 0 ? 155 : 86))),
    Math.max(0, Math.min(b, height.value - (i < 0 ? 195 : 122))),
  ];
}
function place(id: string, i = -1) {
  const [x, y] = pos(id, i);
  return { left: x + "px", top: y + "px" };
}
let touchShortcut = false;
function move(e: PointerEvent, id: string, i = -1) {
  // Open on click so the synthetic click following a tap can't hit the new window.
  if (i >= 0) touchShortcut = e.pointerType === "touch";
  if ((e.target as HTMLElement).closest(".del")) return;
  const [a, b] = pos(id, i);
  moved.value = false;
  drag(e, (x, y) => {
    if (Math.abs(x) + Math.abs(y) > 5) {
      moved.value = true;
      state.positions[id] = [a + x, b + y];
    }
  });
}
function deskMenu(ev: MouseEvent) {
  hide();
  popup(ev, [
    ["刷新", () => (selected.value = "")],
    ["按名称排列", () => (state.positions = {})],
    ["新建文件夹", () => create("desk", true)],
    ["新建文本文档", () => create("desk")],
    ["文件夹选项", () => launch("prefs")],
    ["个性化", () => launch("theme")],
    ["关于与退出", () => launch("about")],
  ]);
}
function trayMenu(e: MouseEvent) {
  popup(e, [
    ["显示桌面", () => windows.value.forEach((w) => (w.min = true))],
    ["启动任务管理器", () => launch("manager")],
  ]);
}
function pin(e: MouseEvent, id: string) {
  popup(e, [
    [
      state.pinned.includes(id) ? "取消固定" : "附到开始菜单",
      () =>
        (state.pinned = state.pinned.includes(id)
          ? state.pinned.filter((x) => x !== id)
          : [id, ...state.pinned]),
    ],
  ]);
}
function search() {
  const s = q.value.trim();
  if (!s) return;
  if (found.value.length === 1) launch(found.value[0].id);
  else {
    hide();
    open("pc", s);
  }
}
const jumpList = computed(() =>
  entries.value
    .filter(
      (x) =>
        visible(x.id) &&
        (legacy || state.recent.includes(x.id)) &&
        (jump.value === "notepad"
          ? x.kind === "text"
          : jump.value === "photos"
            ? x.kind === "photo"
            : false),
    )
    .slice(0, 6),
);
function keydown(e: KeyboardEvent) {
  if (boot.value || leaving.value) return;
  if (e.key === "Escape") {
    if (external.value) external.value = false;
    else hide();
  }
  if (e.key === "F5" && !active.value) e.preventDefault();
}
onMounted(() => {
  if (props.skip) {
    state.booted = true;
    firstRun();
  }
  timer = window.setInterval(tick, 1000);
  window.addEventListener("focus", tick);
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", keydown);
});
let timer = 0;
function tick() {
  now.value = new Date();
}
function resize() {
  width.value = innerWidth;
  height.value = innerHeight;
  windows.value.forEach(fit);
}
onUnmounted(() => {
  clearInterval(timer);
  window.removeEventListener("focus", tick);
  window.removeEventListener("resize", resize);
  window.removeEventListener("keydown", keydown);
});
</script>
<template>
  <Transition name="login" type="transition" @after-leave="leaving = false">
    <Boot
      v-if="boot"
      :initial="boot"
      :state="state"
      @done="finishBoot"
      @reset="reset"
    />
  </Transition>
  <div
    v-show="!boot && !leaving"
    class="desktop"
    :class="{
      basic: state.basic && snapshot?.theme !== 'red',
      scarlet: snapshot?.theme === 'red',
      'from-login': fromLogin,
    }"
    @pointerdown="hide"
    @contextmenu.prevent
  >
    <div class="wall" @contextmenu="deskMenu" @click="selected = ''"></div>
    <button
      v-for="(id, i) in icons"
      class="shortcut"
      :class="{ selected: selected === id }"
      :style="place(id, i)"
      :key="id"
      @pointerdown="move($event, id, i)"
      @contextmenu="fileMenu($event, get(id)!)"
      @click="
        selected = id;
        if ($event.detail === 0 || (touchShortcut && !moved)) launch(id);
      "
      @dblclick="launch(id)"
    >
      <Icon :e="get(id)!" :size="48" />{{ label(get(id)!) }}
    </button>
    <div
      v-if="state.clock"
      class="gadget clock"
      :style="place('clock')"
      @pointerdown="move($event, 'clock')"
    >
      <button class="del" @click="state.clock = false">×</button
      ><i
        v-for="i in 12"
        :style="{ transform: 'rotate(' + 30 * i + 'deg)' }"
      ></i
      ><b
        v-for="(a, n) in [
          now.getHours() * 30 + now.getMinutes() / 2,
          now.getMinutes() * 6,
          now.getSeconds() * 6,
        ]"
        :style="{
          transform: 'rotate(' + a + 'deg)',
          height: [30, 45, 49][n] + 'px',
        }"
      ></b>
    </div>
    <div
      v-if="state.weather"
      class="gadget weather"
      :style="place('weather')"
      @pointerdown="move($event, 'weather')"
    >
      <button class="del" @click="state.weather = false">×</button
      ><span>☁</span>长春<br />无法连接到服务
    </div>
    <div
      v-if="state.note"
      class="gadget note"
      :style="place('note')"
      @pointerdown="move($event, 'note')"
    >
      <button class="del" @click="state.note = false">×</button
      ><span style="white-space: pre-line">{{
        story?.task || shell.note
      }}</span>
    </div>
    <button v-if="syncError" class="testing std" @click="refresh">
      {{ syncError }}</button
    ><TransitionGroup :css="false" @leave="closeSurface">
      <Window
        v-for="w in windows"
        :key="w.id"
        :w="w"
        @replay="boot = 'ghost'"
      />
    </TransitionGroup>
    <div v-if="start" class="start" @pointerdown.stop>
      <div class="programs">
        <div class="programList">
          <template v-if="q"
            ><button v-for="e in found" @click="launch(e.id)">
              <Icon :e="e" :size="24" />{{ e.name }}
            </button>
            <p v-if="!found.length">没有匹配项</p></template
          >
          <template v-else
            ><button
              v-for="id in all ? apps : state.pinned.filter(visible)"
              @mouseenter="jump = id"
              @contextmenu="pin($event, id)"
              @click="launch(id)"
            >
              <Icon :e="get(id)!" :size="24" />{{ get(id)?.name }}
              <span v-if="['notepad', 'photos'].includes(id)">▸</span>
            </button>
            <template v-if="!all"
              ><hr />
              <small>最近使用的项目</small
              ><button
                v-for="id in recent"
                @click="launch(id)"
                @mouseenter="jump = ''"
              >
                <Icon :e="get(id)!" :size="24" />{{ get(id)?.name }}
              </button></template
            ></template
          >
        </div>
        <button
          @click="
            all = !all;
            q = '';
            jump = '';
          "
        >
          {{ all ? "◀ 返回" : "▶ 所有程序" }}</button
        ><input
          ref="input"
          v-model="q"
          placeholder="搜索程序和文件"
          @keydown.enter="search"
        />
      </div>
      <div class="portrait"><Icon :e="get('user')!" /></div>
      <div class="places">
        <template v-if="jumpList.length"
          ><b>最近使用的项目</b
          ><button v-for="e in jumpList" @click="launch(e.id)">
            {{ e.name }}</button
          ><button @click="jump = ''">← 返回</button></template
        >
        <template v-else
          ><button
            v-for="id in [
              'user',
              'docs',
              'photos',
              'songs',
              'pc',
              'prefs',
              'about',
            ].filter(visible)"
            @click="launch(id)"
            @mouseenter="jump = ''"
          >
            {{ get(id)?.name }}
          </button></template
        >
        <div class="shut">
          <button @click="powerAction('off')">关机</button
          ><button @click="power = !power">▸</button>
        </div>
        <div v-if="power" class="pow">
          <button
            v-for="(s, i) in ['注销', '锁定', '重新启动', '睡眠']"
            @click="powerAction(['logout', 'locked', 'post', 'sleep'][i])"
          >
            {{ s }}
          </button>
        </div>
      </div>
    </div>
    <div class="task" @contextmenu="trayMenu">
      <button
        class="orb"
        :class="{ pressed: start }"
        aria-label="开始"
        @pointerdown.stop
        @click="toggleStart"
      ></button>
      <div class="tasks">
        <button
          v-for="id in [
            ...new Set(['pc', 'web', 'music', ...windows.map((w) => w.id)]),
          ].filter(visible)"
          :data-task="id"
          @pointermove="
            ($event.currentTarget as HTMLElement).style.setProperty(
              '--hotspot',
              $event.clientX -
                ($event.currentTarget as HTMLElement).getBoundingClientRect()
                  .left +
                'px',
            )
          "
          :title="get(id)?.name"
          :class="{
            running: windows.some((w) => w.id === id),
            current: active?.id === id,
          }"
          @click="active?.id === id ? (active.min = true) : launch(id)"
        >
          <Icon :e="get(id)!" task />
        </button>
      </div>
      <span v-if="volatile">仅本次会话</span>
      <button
        class="overflow-toggle"
        aria-label="显示隐藏的图标"
        title="显示隐藏的图标"
        :aria-expanded="trayMore"
        @pointerdown.stop
        @click="toggleTray"
      ></button>
      <div v-if="trayMore" class="tray-more" @pointerdown.stop>
        <button
          v-for="id in ['qq', 'music', 'sound'].filter(visible)"
          :key="id"
          :title="get(id)?.name"
          @click="launch(id)"
        >
          <Icon :e="get(id)!" />
        </button>
      </div>
      <span class="tray wide-tray" title="操作中心">
        <img src="./assets/aero/flag16.ico" alt="操作中心" />
      </span>
      <span class="tray wide-tray" title="网络">
        <img src="./assets/aero/network.ico" alt="网络" />
      </span>
      <button class="tray" @click="open('sound')" title="音量">
        <img v-if="state.mute" src="./assets/aero/mute.ico" alt="已静音" />
        <img v-else src="./assets/aero/volume.ico" alt="音量" />
      </button>
      <button class="clock-button" @click="open('time')" title="本地时间">
        {{ clock }}<br />{{
          story?.date.replaceAll("-", "/") || now.toLocaleDateString()
        }}</button
      ><button
        class="peek"
        title="显示桌面"
        @click="windows.forEach((w) => (w.min = true))"
      ></button>
    </div>
    <div
      v-if="menu"
      class="menu"
      :style="{ left: menu.x + 'px', top: menu.y + 'px' }"
      @pointerdown.stop
    >
      <button
        v-for="[name, fn] in menu.items"
        @click="
          hide();
          fn();
        "
      >
        {{ name }}
      </button>
    </div>
    <Transition :css="false" @leave="closeSurface"
      ><Modal v-if="message" :dialog="message" @close="message = undefined"
    /></Transition>
    <LegacyOutside v-if="legacy" />
  </div>
</template>
<style scoped>
.scarlet .wall {
  background-color: #720308;
  background-blend-mode: luminosity;
  filter: brightness(0.65);
}
.scarlet .task {
  background-color: #61030a;
}
</style>
