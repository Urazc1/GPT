<script setup lang="ts">
import { computed, ref, onBeforeUnmount, nextTick, watch } from "vue";
import { get, state, entries, drag, propsOf } from "./session";
import Illustration from "./Illustration.vue";
import { visible as available } from "./session";
import { observe } from "./story/runtime";
import Photo from "./Photo.vue";
const props = defineProps<{ id: string; visible: boolean }>();
const index = ref(props.id);
const img = computed(() => get(index.value) || get(props.id)!);
const comparison = ref("");
const pictures = computed(() =>
  entries.value.filter(
    (e) =>
      e.kind === "photo" &&
      available(e.id) &&
      (e.parent === get(props.id)?.parent || state.seen.includes(e.id)),
  ),
);
const zoom = ref(1),
  angle = ref(0),
  playing = ref(false);
const area = ref<HTMLElement>();
let timer: number | undefined;
function stop() {
  window.clearInterval(timer);
  playing.value = false;
}
function reset() {
  zoom.value = 1;
  angle.value = 0;
  area.value?.scrollTo(0, 0);
}
function set(id: string) {
  if (comparison.value === id) comparison.value = index.value;
  index.value = id;
  void observe(id);
  if (!state.seen.includes(id)) state.seen.push(id);
  reset();
}
function step(d: number) {
  const a = pictures.value;
  set(
    a[(a.findIndex((e) => e.id === index.value) + d + a.length) % a.length].id,
  );
}
function slide() {
  if (playing.value) {
    stop();
    return;
  }
  comparison.value = "";
  playing.value = true;
  timer = window.setInterval(() => step(1), 3200);
}
watch(
  () => props.visible,
  (v) => {
    if (!v) stop();
  },
);
onBeforeUnmount(stop);
function scale(factor: number, ev?: WheelEvent) {
  stop();
  const el = area.value;
  if (!el) return;
  const x = ev
    ? ev.clientX - el.getBoundingClientRect().left
    : el.clientWidth / 2;
  const y = ev
    ? ev.clientY - el.getBoundingClientRect().top
    : el.clientHeight / 2;
  const u = (el.scrollLeft + x) / el.scrollWidth,
    v = (el.scrollTop + y) / el.scrollHeight;
  zoom.value = Math.min(5, Math.max(0.5, zoom.value * factor));
  nextTick(() => el.scrollTo(u * el.scrollWidth - x, v * el.scrollHeight - y));
}
function pan(e: PointerEvent) {
  const el = area.value;
  if (!el || e.pointerType !== "mouse") return;
  const x = el.scrollLeft,
    y = el.scrollTop;
  drag(e, (a, b) => el.scrollTo(x - a, y - b));
}
function compare() {
  stop();
  reset();
  comparison.value = comparison.value
    ? ""
    : pictures.value.find((p) => p.id !== index.value)?.id || "";
}
function keys(e: KeyboardEvent) {
  if (e.target instanceof HTMLSelectElement) return;
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "+" || e.key === "=") scale(1.25);
  if (e.key === "-") scale(0.8);
}
</script>
<template>
  <div class="viewer" @keydown="keys" tabindex="0">
    <div class="toolbar">
      <button @click="propsOf(img)">文件属性</button>
      <button @click="scale(1.25)">放大 ＋</button
      ><button @click="scale(0.8)">缩小 −</button>
      <button @click="reset">{{ Math.round(zoom * 100) }}% · 适应窗口</button>
      <button @click="angle = (angle + 90) % 360">旋转</button>
      <button v-if="pictures.length > 1" @click="compare">
        {{ comparison ? "退出对照" : "并排对照" }}
      </button>
      <select v-if="comparison" v-model="comparison" aria-label="对照照片">
        <option
          v-for="p in pictures.filter((e) => e.id !== index)"
          :value="p.id"
        >
          {{ p.name }}
        </option>
      </select>
    </div>
    <div
      class="stage"
      ref="area"
      @pointerdown="pan"
      @wheel.prevent="scale($event.deltaY < 0 ? 1.15 : 1 / 1.15, $event)"
    >
      <div
        class="strip"
        :style="{ width: 100 * zoom + '%', height: 100 * zoom + '%' }"
      >
        <figure v-for="id in [index, comparison].filter(available)" :key="id">
          <component
            :is="get(id)?.art ? Illustration : Photo"
            :art="get(id)?.art || ''"
            :caption="get(id)?.body || ''"
            :variant="id"
            :style="{
              transform:
                'rotate(' +
                angle +
                'deg) scale(' +
                (angle % 180 ? 0.72 : 1) +
                ')',
            }"
          />
          <figcaption>{{ get(id)?.name }}</figcaption>
        </figure>
      </div>
    </div>
    <nav v-if="pictures.length > 1">
      <button @click="step(-1)" title="上一张">◀</button>
      <button @click="slide">{{ playing ? "暂停" : "幻灯片" }}</button>
      <button @click="step(1)" title="下一张">▶</button>
    </nav>
    <footer>{{ img.name }}　{{ img.body }}</footer>
  </div>
</template>
<style scoped>
.viewer {
  background: #edf3fb;
  outline: none;
  min-height: 230px;
}
.stage {
  flex: 1;
  overflow: auto;
  min-height: 0;
  cursor: grab;
  user-select: none;
  background: linear-gradient(#e3edf9, #fafcff);
}
.stage:active {
  cursor: grabbing;
}
.strip {
  margin: auto;
  display: flex;
  min-height: 1px;
  gap: 5px;
}
figure {
  display: flex;
  align-items: center;
  position: relative;
  flex: 1;
  margin: 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
figure svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(1px 3px 4px #1b365844);
}
figcaption {
  position: absolute;
  left: 8px;
  top: 6px;
  color: white;
  background: #142439ad;
  padding: 2px 6px;
}
nav {
  text-align: center;
  padding: 6px;
  background: linear-gradient(#f8fbff, #c0d8ef);
}
nav button {
  padding: 5px 14px;
  background: linear-gradient(white, #dcecff 48%, #afcce8 50%, #dcecff);
  border: 1px solid #86a5c9;
  color: #164683;
  border-radius: 16px;
}
nav button:hover {
  box-shadow: 0 0 6px #338eee;
}
@media (max-width: 640px) {
  .strip {
    flex-direction: column;
  }
}
</style>
