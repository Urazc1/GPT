<script setup lang="ts">
import { computed, ref, onMounted, nextTick, watch } from "vue";
import {
  state,
  get,
  show,
  open,
  create,
  propsOf,
  active,
  focusWin,
  close,
  drag,
  fit,
  sizeSkin,
  external,
  popup,
  message,
  menu,
  type Win,
} from "./session";
import { openSurface, taskbarMotion, settle } from "./aero";
import Mission from "./Mission.vue";
import { network } from "./story/runtime";
import { story } from "./catalog/profile";
import Icon from "./Icon.vue";
import Explorer from "./Explorer.vue";
import Web from "./Web.vue";
import Viewer from "./Viewer.vue";
import Archive from "./Archive.vue";
import QQ from "./QQ.vue";
import QQLogin from "./QQLogin.vue";
import TTPlayer from "./TTPlayer.vue";
const emit = defineEmits(["replay"]);
const { w } = defineProps<{ w: Win }>();
const item = computed(() => get(w.id)!),
  root = ref<HTMLElement>(),
  app = ref<any>(),
  edit = ref(w.id === "notepad" ? state.unsavedNote : item.value.body);
const pinned = ref(false);
const style = computed(() => ({
  zIndex: pinned.value ? 50000 : w.z,
  "--glass-x": w.x + "px",
  "--glass-y": w.y + "px",
  top: w.y + "px",
  left: w.x + "px",
  width: w.w * (w.scale ?? 1) + "px",
  height: w.h * (w.scale ?? 1) + "px",
}));
function offline() {
  w.scale = undefined;
  [w.x, w.y, w.w, w.h] = state.boxes.qq ?? [w.x - 107, w.y - 106, 590, 505];
  fit(w);
}
function start(e: PointerEvent, resize = false) {
  if (
    w.max ||
    (!w.scale && innerWidth <= 640) ||
    (e.target as Element).closest("button, input, label")
  )
    return;
  settle(root.value!);
  const { x, y, w: a, h: b } = w;
  drag(
    e,
    (dx, dy) => {
      if (resize) {
        w.w = Math.max(330, Math.min(innerWidth - x, a + dx));
        w.h = Math.max(235, Math.min(innerHeight - 40 - y, b + dy));
      } else {
        w.x = x + dx;
        w.y = y + dy;
        fit(w);
      }
    },
    () => {
      if (!w.scale) state.boxes[w.id] = [w.x, w.y, w.w, w.h];
    },
  );
}
function save() {
  if (item.value.user) {
    item.value.body = edit.value;
    show("文件已保存。", "记事本", true);
  } else create("docs", false, "", edit.value);
}
function keys(e: KeyboardEvent) {
  if (e.isComposing) return;
  if (e.key === "Enter" && e.target === root.value) app.value?.submit?.();
  if (e.key === "Escape" && !external.value && !message.value && !menu.value) {
    close(w);
    return;
  }
  if (e.ctrlKey && ["s", "f", "n", "w"].includes(e.key.toLowerCase())) {
    e.preventDefault();
    if (e.key === "s" && item.value.kind === "text") save();
    if (e.key === "f") app.value?.focus?.();
    if (e.key === "n") open("notepad");
    if (e.key === "w") close(w);
  }
  if (e.key === "F5") {
    e.preventDefault();
    if (item.value.kind === "web") app.value?.reload();
  }
}
function webmenu(e: MouseEvent) {
  if (item.value.kind === "web" && !(e.target instanceof HTMLInputElement))
    popup(e, [
      ["主页", () => app.value.go("home")],
      ["历史记录", () => app.value.go("history")],
      ["收藏夹", () => app.value.go("star")],
    ]);
}
onMounted(() => {
  openSurface(root.value!);
  nextTick(() => root.value?.focus());
});
watch(
  () => w.min,
  (min) => {
    const el = root.value!;
    taskbarMotion(el, min);
    if (!min) el.focus({ preventScroll: true });
  },
  { flush: "post" },
);
</script>
<template>
  <section
    ref="root"
    :inert="w.min"
    :data-window="w.id"
    tabindex="-1"
    class="window"
    :style="style"
    :class="{
      max: w.max,
      minimized: w.min,
      front: active === w,
      skinned: !!w.scale,
      ie: w.id === 'web',
      inactive: !!message,
    }"
    @pointerdown="focusWin(w)"
    @keydown="keys"
    @contextmenu="webmenu"
  >
    <div
      v-if="w.scale"
      class="skin-body"
      :style="{ transform: 'scale(' + w.scale + ')', width: w.w + 'px' }"
    >
      <QQLogin
        v-if="w.id === 'qq'"
        ref="app"
        @move="start"
        @offline="offline"
        @minimize="w.min = true"
        @close="close(w)"
      />
      <TTPlayer
        v-else
        @pin="pinned = $event"
        @move="start"
        @size="(a, b) => sizeSkin(w, a, b)"
        @minimize="w.min = true"
        @close="close(w)"
      />
    </div>
    <template v-else>
      <header @pointerdown="start($event)" @dblclick.self="w.max = !w.max">
        <Icon :e="item" /><span
          >{{ item.name
          }}{{ item.kind === "text" && w.id !== "notepad" ? " - 记事本" : ""
          }}{{ item.kind === "photo" ? " - Windows 照片查看器" : "" }}</span
        >
        <div class="controls" @dblclick.stop>
          <button title="最小化" @click="w.min = true" aria-label="最小化">
            <i></i></button
          ><button
            title="最大化或还原"
            @click="w.max = !w.max"
            aria-label="最大化或还原"
            :class="{ restore: w.max }"
          >
            <i></i></button
          ><button title="关闭" @click="close(w)" aria-label="关闭">
            <i></i>
          </button>
        </div>
      </header>
      <div class="inside">
        <Explorer
          v-if="['folder', 'drive', 'pc', 'bin'].includes(item.kind)"
          :win="w"
          ref="app"
        />
        <Web
          v-else-if="w.id === 'web'"
          ref="app"
          :history="state.history"
          :initial="w.param || 'home'"
          :navigation="w.navigation"
          @open="open"
          @external="external = true"
        />
        <Mission v-else-if="item.kind === 'mission'" @close="close(w)" /><QQ
          ref="app"
          v-else-if="w.id === 'qq'"
        />
        <div v-else-if="item.kind === 'text'" class="edit">
          <div class="toolbar">
            <button @click="open('notepad')">新建</button
            ><button v-if="item.user || w.id === 'notepad'" @click="save">
              保存</button
            ><button @click="propsOf(item)">属性</button>　{{
              item.user ? "自动保存" : w.id === "notepad" ? "未命名" : "只读"
            }}
          </div>
          <textarea
            v-model="edit"
            @input="
              item.user
                ? (item.body = ($event.target as HTMLTextAreaElement).value)
                : w.id === 'notepad' &&
                  story &&
                  (state.unsavedNote = (
                    $event.target as HTMLTextAreaElement
                  ).value)
            "
            :readonly="!item.user && w.id !== 'notepad'"
            aria-label="记事本正文"
          ></textarea>
        </div>
        <Viewer
          v-else-if="item.kind === 'photo'"
          :id="w.id"
          :visible="!w.min"
        />
        <Archive v-else-if="item.kind === 'zip'" />
        <div v-else-if="item.kind === 'music'" class="musicbox">
          <b>{{ item.name }}</b>
          <div class="lcd">00:00　　▥▥▥▥　　STEREO</div>
          <button
            v-for="s in ['⏮', '▶', 'Ⅱ', '■', '⏭']"
            class="std"
            @click="show('找不到原音频文件。')"
          >
            {{ s }}
          </button>
          <p>播放列表　|　本地音乐</p>
          <p>01　未命名录音.wav　[文件丢失]</p>
          <p>歌词秀　　暂无歌词</p>
        </div>
        <div v-else class="settings">
          <template v-if="w.id === 'prefs'"
            ><h3>查看　·　高级设置</h3>
            <label
              ><input type="checkbox" v-model="state.hidden" />
              显示隐藏的文件、文件夹和驱动器</label
            ><label
              ><input type="checkbox" v-model="state.extensions" />
              显示已知文件类型的扩展名</label
            ></template
          >
          <template v-if="w.id === 'theme'"
            ><h3>更改计算机上的视觉效果</h3>
            <label
              ><input type="radio" v-model="state.basic" :value="false" />
              Windows 7 Aero</label
            ><label
              ><input type="radio" v-model="state.basic" :value="true" />
              Windows 7 基本</label
            ><label v-for="k in ['clock', 'note', 'weather'] as const"
              ><input type="checkbox" v-model="state[k]" />{{
                { clock: "时钟", note: "便笺", weather: "天气" }[k]
              }}</label
            ></template
          >
          <template v-if="w.id === 'sound'"
            ><h3>扬声器</h3>
            <label><input type="checkbox" v-model="state.mute" />静音</label
            ><label
              ><input
                type="checkbox"
                v-model="state.ambient"
              />机箱环境声</label
            >
            <p>此测试版未装入声音素材。</p></template
          >
          <template v-if="w.id === 'time'"
            ><h2>
              {{
                story
                  ? story.date + " " + new Date().toLocaleTimeString()
                  : new Date().toLocaleString()
              }}
            </h2>
            当前本地时间</template
          >
          <template v-if="w.id === 'about'"
            ><h3>《下次吧》　封闭试玩</h3>
            <p>
              这是虚构的长春音乐
              ARG。所有文件、账号及搜索均在网页内模拟，不会读取真实硬盘。请勿在真实平台检索测试署名或联系陌生人。
            </p>
            <p>
              双击打开，触屏单击，Esc 关闭窗口。关闭网页即可退出。{{
                network
                  ? "调查进度由副本服务同步，笔记仅保存在此浏览器。"
                  : "进度保存在此浏览器。"
              }}
            </p>
            <button class="std" @click="emit('replay')">
              重播 Ghost 和开机过程（保留存档）
            </button></template
          >
          <template v-if="w.id === 'system'"
            ><h3>Windows 7 旗舰版　Service Pack 1</h3>
            处理器　Intel Core i5 760　2.80 GHz
            <p>安装内存　8.00 GB　　64 位操作系统</p>
            计算机名　{{ story ? "DESKTOP-PC" : "XU-PC" }}</template
          >
          <p><button class="std" @click="close(w)">确定</button></p>
        </div>
      </div>
      <i class="corner" @pointerdown="start($event, true)"></i>
    </template>
  </section>
</template>
<style scoped>
.desktop .window.skinned {
  padding: 0;
  border: 0;
  background: none;
  box-shadow: none;
  backdrop-filter: none;
  filter: drop-shadow(0 3px 8px #00122866);
  user-select: none;
}
.window.skinned::before,
.window.skinned::after {
  display: none;
}
.skin-body {
  transform-origin: top left;
  flex: none;
}
</style>
