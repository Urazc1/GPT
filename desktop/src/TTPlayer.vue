<script setup lang="ts">
import { ref, watchEffect, computed } from "vue";
import { open, show, popup } from "./session";
import Key from "./TTButton.vue";

const emit = defineEmits<{
  move: [event: PointerEvent];
  size: [width: number, height: number];
  minimize: [];
  pin: [value: boolean];
  close: [];
}>();
const eq = ref(true),
  playlist = ref(true),
  lyrics = ref(true),
  mini = ref(false),
  browser = ref(false);
const downloads = ref(false);
const enabled = ref(false),
  mute = ref(false),
  volume = ref(72),
  pin = ref(false);
const listed = ref(true),
  selected = ref(false),
  search = ref(false),
  query = ref("");
const title = "未命名录音.wav";
const match = computed(
  () =>
    listed.value &&
    (!search.value ||
      title.toLowerCase().includes(query.value.trim().toLowerCase())),
);
const bands = [
  "60",
  "170",
  "310",
  "600",
  "1K",
  "3K",
  "6K",
  "12K",
  "14K",
  "16K",
];
const values = ref(Array<number>(11).fill(0)),
  balance = ref(0),
  surround = ref(0);
const tools = ["添加", "删除", "列表", "排序", "查找", "编辑", "模式"];
const modes = ["顺序播放", "随机播放", "单曲循环", "列表循环"];
const mode = ref(modes[0]);
const height = computed(
  () =>
    141 +
    (eq.value ? 99 : 0) +
    (playlist.value ? 124 : 0) +
    (lyrics.value ? 122 : 0),
);
watchEffect(() => emit("pin", pin.value && lyrics.value && !mini.value));
watchEffect(() => {
  if (mini.value) emit("size", 383, 25);
  else
    emit("size", browser.value ? 807 : 327, browser.value ? 486 : height.value);
});
function browse() {
  open("songs");
}
function missing() {
  if (!listed.value) return browse();
  selected.value = true;
  show(
    "找不到文件“未命名录音.wav”。请检查文件是否被移动、重命名或删除。",
    "千千静听",
  );
}
function menu(e: MouseEvent) {
  popup(e, [
    ["打开文件…", browse],
    ["播放列表", () => (playlist.value = !playlist.value)],
    ["均衡器", () => (eq.value = !eq.value)],
    ["歌词秀", () => (lyrics.value = !lyrics.value)],
    ["音乐窗", () => (browser.value = !browser.value)],
    ["迷你模式", () => (mini.value = !mini.value)],
    ["退出", () => emit("close")],
  ]);
}
function reset() {
  values.value.fill(0);
  balance.value = surround.value = 0;
}
function profiles(e: MouseEvent) {
  popup(e, [
    ["默认", reset],
    [
      "流行",
      () => {
        enabled.value = true;
        values.value = [0, -1, 2, 4, 4, 2, 0, -1, -1, -1, -1];
      },
    ],
    [
      "摇滚",
      () => {
        enabled.value = true;
        values.value = [0, 5, 3, -3, -5, -2, 2, 5, 6, 6, 6];
      },
    ],
    [
      "古典",
      () => {
        enabled.value = true;
        values.value = [0, 0, 0, 0, 0, 0, 0, -3, -3, -3, -4];
      },
    ],
  ]);
}
function tool(e: MouseEvent, i: number) {
  if (i === 0)
    popup(e, [
      ["添加文件…", browse],
      ["添加文件夹…", browse],
    ]);
  if (i === 1)
    popup(e, [
      [
        "删除所选",
        () => {
          if (selected.value) listed.value = selected.value = false;
        },
      ],
      ["清空列表", () => (listed.value = selected.value = false)],
    ]);
  if (i === 2)
    popup(e, [
      [
        "默认列表",
        () => {
          listed.value = true;
          query.value = "";
          search.value = false;
        },
      ],
      ["我的音乐", browse],
    ]);
  if (i === 3)
    popup(
      e,
      ["按标题排序", "按文件名排序", "按时长排序"].map((n) => [
        n,
        () => (selected.value = false),
      ]),
    );
  if (i === 4) search.value = !search.value;
  if (i === 5)
    popup(e, [
      ["全选", () => (selected.value = listed.value)],
      ["取消选择", () => (selected.value = false)],
      [
        "文件属性",
        () =>
          show(
            "文件位置　我的音乐\\未命名录音.wav\n状态　文件丢失",
            "文件属性",
          ),
      ],
    ]);
  if (i === 6)
    popup(
      e,
      modes.map((n) => [
        (n === mode.value ? "●　" : "　　") + n,
        () => (mode.value = n),
      ]),
    );
}
function offline() {
  show("网络连接失败，无法访问千千音乐在线。", "千千静听");
}
</script>
<template>
  <div class="tt" aria-label="千千静听" @contextmenu="menu">
    <div
      v-if="mini"
      class="panel mini"
      @pointerdown="emit('move', $event)"
      @dblclick.self="mini = false"
    >
      <span>{{ listed ? title : "千千静听" }}</span>
      <i class="seek"></i>
      <Key
        sprite="prev_mini"
        label="上一首"
        :rect="[236, 5, 21, 16]"
        @click="missing"
      />
      <Key
        sprite="play_mini"
        label="播放"
        :rect="[261, 5, 21, 16]"
        @click="missing"
      />
      <Key
        sprite="next_mini"
        label="下一首"
        :rect="[286, 5, 21, 16]"
        @click="missing"
      />
      <Key
        sprite="minimize_mini"
        label="最小化"
        :rect="[316, 5, 17, 16]"
        @click="emit('minimize')"
      />
      <Key
        sprite="minimode_mini"
        label="标准模式"
        :rect="[336, 5, 17, 16]"
        @click="mini = false"
      />
      <Key
        sprite="close_mini"
        label="关闭"
        :rect="[356, 5, 17, 16]"
        @click="emit('close')"
      />
      <Key
        sprite="lyric_mini"
        label="显示歌词秀"
        :rect="[376, 1, 6, 23]"
        @click="
          mini = false;
          lyrics = true;
        "
      />
    </div>
    <template v-else>
      <div
        class="panel main"
        @pointerdown="emit('move', $event)"
        @dblclick.self="mini = true"
      >
        <button
          class="logo"
          aria-label="千千菜单"
          title="千千菜单"
          @click="menu"
        >
          <img src="./assets/tt.ico" width="16" height="16" alt="" />
        </button>
        <Key
          sprite="open"
          label="打开文件"
          :rect="[199, 3, 27, 20]"
          @click="browse"
        />
        <Key
          sprite="minimize"
          label="最小化"
          :rect="[230, 3, 27, 20]"
          @click="emit('minimize')"
        />
        <Key
          sprite="minimode"
          label="迷你模式"
          :rect="[257, 3, 31, 20]"
          @click="mini = true"
        />
        <Key
          sprite="close"
          label="关闭"
          :rect="[288, 3, 28, 20]"
          @click="emit('close')"
        />
        <span class="info">{{ listed ? title : "千千静听" }}</span>
        <span class="stereo">Stereo</span><span class="stopped">停止</span>
        <div class="visual"></div>
        <div class="digits" aria-label="00:00">
          <i
            v-for="n in [0, 0, 10, 0, 0]"
            :style="{ backgroundPositionX: -5 * n + 'px' }"
          ></i>
        </div>
        <i class="seek"></i>
        <div class="volume" :title="'音量 ' + volume + '%'">
          <div :style="{ height: (mute ? 0 : volume) + '%' }"></div>
          <input
            aria-label="音量"
            type="range"
            v-model.number="volume"
            @input="mute = false"
          />
        </div>
        <Key
          sprite="mute"
          label="静音"
          :on="mute"
          :rect="[294, 76, 12, 11]"
          @click="mute = !mute"
        />
        <Key
          sprite="playlist"
          label="播放列表"
          :on="playlist"
          :rect="[216, 91, 31, 17]"
          @click="playlist = !playlist"
        />
        <Key
          sprite="equalizer"
          label="均衡器"
          :on="eq"
          :rect="[248, 91, 37, 17]"
          @click="eq = !eq"
        />
        <Key
          sprite="lyric"
          label="歌词秀"
          :on="lyrics"
          :rect="[286, 91, 30, 17]"
          @click="lyrics = !lyrics"
        />
        <Key
          sprite="stop"
          label="停止"
          :rect="[9, 113, 56, 21]"
          @click="selected = false"
        />
        <Key
          sprite="prev"
          label="上一首"
          :rect="[66, 113, 60, 21]"
          @click="missing"
        />
        <Key
          sprite="play"
          label="播放"
          :rect="[127, 113, 70, 21]"
          @click="missing"
        />
        <Key
          sprite="next"
          label="下一首"
          :rect="[198, 113, 59, 21]"
          @click="missing"
        />
        <Key
          sprite="browser"
          label="音乐窗"
          :on="browser"
          :rect="[258, 113, 60, 21]"
          @click="browser = !browser"
        />
      </div>
      <div
        v-if="eq"
        class="panel equalizer"
        @pointerdown="emit('move', $event)"
      >
        <Key
          sprite="eq_enabled"
          label="启用均衡器"
          :on="enabled"
          :rect="[199, 3, 27, 20]"
          @click="enabled = !enabled"
        />
        <Key
          sprite="reset"
          label="重置均衡器"
          :rect="[226, 3, 31, 20]"
          @click="reset"
        />
        <Key
          sprite="eq_profile"
          label="预设"
          :rect="[257, 3, 28, 20]"
          @click="profiles"
        />
        <Key
          sprite="close2"
          label="关闭均衡器"
          :rect="[289, 3, 27, 20]"
          @click="eq = false"
        />
        <input
          class="horizontal"
          type="range"
          min="-50"
          max="50"
          aria-label="平衡"
          v-model.number="balance"
          @dblclick="balance = 0"
        />
        <input
          class="horizontal surround"
          type="range"
          aria-label="环绕"
          v-model.number="surround"
          @dblclick="surround = 0"
        />
        <div
          v-for="(_, i) in values"
          class="band"
          :style="{ left: (i === 0 ? 92 : 131 + (i - 1) * 18) + 'px' }"
        >
          <div
            class="fill"
            :style="{ height: ((values[i] + 12) * 100) / 24 + '%' }"
          ></div>
          <input
            type="range"
            min="-12"
            max="12"
            v-model.number="values[i]"
            :aria-label="i ? bands[i - 1] + ' Hz' : '前置放大'"
            :title="
              (i ? bands[i - 1] + ' Hz' : '前置放大') + '  ' + values[i] + ' dB'
            "
            @dblclick="values[i] = 0"
            @input="enabled = true"
          />
        </div>
      </div>
      <div
        v-if="playlist"
        class="panel list"
        @pointerdown="emit('move', $event)"
      >
        <Key
          sprite="close2"
          label="关闭播放列表"
          :rect="[289, 3, 27, 20]"
          @click="playlist = false"
        />
        <div class="list-tools">
          <button
            v-for="(t, i) in tools"
            :aria-label="t"
            :title="i === 6 ? mode : t"
            :style="{ backgroundPositionX: -40 * i + 'px' }"
            @click="tool($event, i)"
          ></button>
        </div>
        <div class="songs">
          <input
            v-if="search"
            v-model="query"
            placeholder="查找歌曲"
            @keydown.esc.stop="search = false"
          />
          <button
            v-if="match"
            :class="{ selected }"
            @click="selected = true"
            @dblclick="missing"
            @keydown.enter="missing"
            title="未命名录音.wav　文件丢失"
          >
            <span>1.</span> {{ title }} <span>--:--</span>
          </button>
          <div v-else>{{ listed ? "没有匹配的歌曲" : "播放列表为空" }}</div>
        </div>
      </div>
      <div
        v-if="lyrics"
        class="panel lyrics"
        @pointerdown="emit('move', $event)"
      >
        <Key
          sprite="desklrc"
          label="桌面歌词"
          :rect="[230, 3, 27, 20]"
          @click="show('当前歌曲没有可用的歌词。', '歌词秀')"
        />
        <Key
          sprite="ontop"
          label="歌词置顶"
          :on="pin"
          :rect="[257, 3, 31, 20]"
          @click="pin = !pin"
        />
        <Key
          sprite="close3"
          label="关闭歌词秀"
          :rect="[288, 3, 28, 20]"
          @click="lyrics = false"
        />
        <p>暂无歌词</p>
      </div>
      <div
        class="panel browser"
        v-if="browser"
        @pointerdown="emit('move', $event)"
      >
        <Key
          sprite="browser_backward"
          label="后退"
          :rect="[13, 3, 27, 20]"
          disabled
        />
        <Key
          sprite="browser_forward"
          label="前进"
          :rect="[40, 3, 31, 20]"
          disabled
        />
        <Key
          sprite="browser_refresh"
          label="刷新"
          :rect="[71, 3, 28, 20]"
          @click="offline"
        />
        <Key
          sprite="browser_mini"
          label="千千音乐窗"
          :rect="[109, 4, 56, 19]"
          @click="downloads = false"
        />
        <Key
          sprite="browser_download"
          label="下载管理"
          :rect="[173, 4, 56, 19]"
          @click="downloads = true"
        />
        <Key
          sprite="close2"
          label="关闭音乐窗"
          :rect="[443, 3, 27, 20]"
          @click="browser = false"
        />
        <div>{{ downloads ? "当前没有下载任务" : "无法显示该网页" }}</div>
      </div>
    </template>
  </div>
</template>
<style scoped>
.tt {
  position: relative;
  width: 327px;
  color: #8bbac6;
  font:
    12px Tahoma,
    SimSun,
    sans-serif;
}
.tt button {
  padding: 0;
}
.panel {
  position: relative;
  touch-action: none;
  border-radius: 7px;
  overflow: hidden;
}
.main {
  height: 141px;
  background: url("./assets/tt/player_skin.png");
}
.logo,
.main span,
.main .digits,
.seek,
.mini span,
.band,
.volume,
.list-tools,
.songs,
.horizontal,
.visual {
  position: absolute;
}
.logo {
  top: 5px;
  left: 7px;
  width: 16px;
  height: 16px;
}
.logo img {
  pointer-events: none;
}
.info,
.mini span {
  color: white;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.info {
  left: 17px;
  top: 34px;
  font-size: 13px;
  width: 175px;
}
.stereo,
.stopped {
  right: 50px;
  top: 40px;
  font-size: 13px;
}
.stopped {
  top: 63px;
}
.visual {
  top: 85px;
  left: 17px;
  width: 150px;
  height: 2px;
  background: repeating-linear-gradient(
    90deg,
    #27435f 0 3px,
    transparent 3px 4px
  );
}
.digits {
  top: 95px;
  right: 119px;
  display: flex;
}
.digits i {
  width: 5px;
  height: 9px;
  background: url("./assets/tt/number.png");
}
.seek {
  left: 16px;
  top: 94px;
  width: 11px;
  height: 11px;
  background: url("./assets/tt/progress_thumb.png");
}
.volume,
.band {
  top: 32px;
  left: 295px;
  width: 12px;
  height: 38px;
}
.volume div,
.fill {
  position: absolute;
  bottom: 0;
  width: 100%;
  background: url("./assets/tt/progress2.png") bottom;
}
.tt input[type="range"] {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  cursor: pointer;
  background: none;
}
.volume input,
.band input {
  position: absolute;
  inset: 0;
  writing-mode: vertical-lr;
  direction: rtl;
  width: 100%;
  height: 100%;
}
.volume input {
  opacity: 0;
}
.band {
  width: 13px;
  height: 52px;
}
.fill {
  left: 4px;
  width: 5px;
  background: url("./assets/tt/eqfactor_full.png") bottom;
  border-radius: 6px;
}
.band input::-webkit-slider-thumb,
.horizontal::-webkit-slider-thumb {
  appearance: none;
  background: url("./assets/tt/eqfactor_thumb.png");
  width: 13px;
  height: 11px;
}
.band input:hover::-webkit-slider-thumb {
  background-position: -13px 0;
}
.band input:active::-webkit-slider-thumb {
  background-position: -26px 0;
}
.horizontal {
  left: 19px;
  top: 36px;
  width: 52px;
  height: 13px;
}
.horizontal::-webkit-slider-thumb {
  width: 11px;
  height: 13px;
  background-image: url("./assets/tt/eqfactor_thumb2.png");
}
.surround {
  top: 60px;
}
.equalizer {
  height: 99px;
  background: url("./assets/tt/eq_skin.png");
}
.list {
  height: 124px;
  background: url("./assets/tt/playlist_skin.png");
}
.list-tools {
  left: 23px;
  top: 26px;
  display: flex;
}
.list-tools button {
  width: 40px;
  height: 21px;
  background-image: url("./assets/tt/playlist_toolbar.png");
}
.list-tools button:hover {
  background-image: url("./assets/tt/playlist_toolbar_hot.png");
}
.songs {
  inset: 48px 11px 12px;
  overflow: auto;
  line-height: 20px;
}
.songs input {
  width: 100%;
  height: 20px;
  background: #31475b;
  color: white;
}
.songs input::placeholder {
  color: #c8e1ff;
}
.songs button {
  display: flex;
  width: 100%;
  gap: 6px;
  align-items: center;
  padding: 0 5px;
  line-height: 20px;
  color: white;
}
.songs span {
  color: #b2d3e2;
}
.songs span:last-child {
  margin-left: auto;
}
.songs button:hover {
  background: #587693;
}
.songs button.selected {
  background: #88aacb;
  color: #132d46;
}
.lyrics {
  height: 122px;
  background: url("./assets/tt/lyric_skin.png");
}
.lyrics p {
  margin: 0;
  position: absolute;
  inset: 32px 15px 16px;
  display: grid;
  place-items: center;
  font-size: 14px;
}
.mini {
  width: 383px;
  height: 25px;
  background: url("./assets/tt/mini-player.png");
}
.mini span {
  width: 107px;
  top: 5px;
  left: 13px;
  pointer-events: none;
}
.mini .seek {
  left: 129px;
  top: 8px;
  width: 10px;
  height: 10px;
  background-image: url("./assets/tt/progress_thumb2.png");
}
.browser {
  position: absolute;
  left: 327px;
  top: 0;
  width: 480px;
  height: 486px;
  background: url("./assets/tt/browser_skin.png");
  display: grid;
  place-items: center;
  color: #5c7c9c;
}
</style>
