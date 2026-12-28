<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from "vue";
import { drag, path, get, type Dialog } from "./session";
import { openSurface, settle } from "./aero";
import Icon from "./Icon.vue";
const props = defineProps<{ dialog: Dialog }>();
const emit = defineEmits(["close"]);
const box = ref<HTMLDialogElement>(),
  input = ref<HTMLInputElement>(),
  value = ref(""),
  details = ref(false);
const file = computed(() =>
  props.dialog.kind === "properties" ? props.dialog.entry : undefined,
);
const type = computed(() => {
  const e = file.value;
  if (!e) return "";
  return (
    (
      {
        folder: "文件夹",
        exe: "应用程序 (.exe)",
        photo: "JPEG 图像 (.jpg)",
        text: "文本文档 (.txt)",
        drive: "本地磁盘",
        zip: "WinRAR 压缩文件",
      } as Record<string, string>
    )[e.kind] || (e.parent ? "文件" : "系统对象")
  );
});
function center() {
  const el = box.value!;
  el.classList.remove("moved");
  el.style.left = el.style.top = "";
}
function move(e: PointerEvent) {
  if ((e.target as HTMLElement).closest("button")) return;
  const el = box.value!;
  settle(el);
  const rect = el.getBoundingClientRect();
  drag(e, (dx, dy) => {
    el.classList.add("moved");
    el.style.left =
      Math.max(0, Math.min(innerWidth - rect.width, rect.left + dx)) + "px";
    el.style.top =
      Math.max(0, Math.min(innerHeight - rect.height, rect.top + dy)) + "px";
  });
}
function activate() {
  const d = props.dialog;
  center();
  if (d.kind === "name") {
    value.value = d.initial;
    nextTick(() => {
      input.value?.focus();
      input.value?.setSelectionRange(
        0,
        d.initial.replace(/\.txt$/i, "").length,
      );
    });
  } else box.value?.querySelector<HTMLButtonElement>("footer button")?.focus();
}
function accept() {
  const d = props.dialog;
  if (d.kind === "name" && !value.value.trim()) return;
  emit("close");
  if (d.kind === "name") d.accept(value.value.trim());
}
onMounted(() => {
  box.value!.showModal();
  openSurface(box.value!);
  activate();
  window.addEventListener("resize", center);
});
watch(() => props.dialog, activate, { flush: "post" });
onUnmounted(() => window.removeEventListener("resize", center));
</script>
<template>
  <dialog
    ref="box"
    class="glass-dialog"
    :class="{ property: !!file }"
    aria-labelledby="caption"
    @cancel.prevent="emit('close')"
    @keydown.stop
    @pointerdown.stop
  >
    <header @pointerdown="move">
      <Icon v-if="file" :e="file" /><span id="caption">{{ dialog.title }}</span>
      <div class="controls">
        <button title="关闭" aria-label="关闭" @click="emit('close')">
          <i></i>
        </button>
      </div>
    </header>
    <form @submit.prevent="accept">
      <div v-if="dialog.kind === 'notice'" class="prompt">
        <img v-if="dialog.success" src="./assets/ICON157_1.ico" alt="" />
        <img v-else src="./assets/ICON98_1.ico" alt="" />
        <span>{{ dialog.text }}</span>
      </div>
      <div v-else-if="dialog.kind === 'name'" class="name">
        <label for="new-name">名称</label>
        <input id="new-name" ref="input" v-model="value" autocomplete="off" />
      </div>
      <div v-else-if="file" class="sheet">
        <button
          type="button"
          :class="{ active: !details }"
          @click="details = false"
        >
          常规
        </button>
        <button
          type="button"
          :class="{ active: details }"
          @click="details = true"
        >
          详细信息
        </button>
        <article>
          <div class="filename">
            <Icon :e="file" :size="32" /><input
              :value="file.name"
              readonly
              aria-label="文件名"
            />
          </div>
          <hr />
          <template v-if="!details">
            <p>文件类型：{{ type }}</p>
            <p v-if="get(file.parent)">位置：{{ path(get(file.parent)!) }}</p>
            <hr />
            <p>修改时间：{{ file.date }}</p>
            <hr />
            属性：　<label
              ><input
                type="checkbox"
                disabled
                :checked="!file.user"
              />只读(R)</label
            >　<label
              ><input
                type="checkbox"
                disabled
                :checked="file.hidden"
              />隐藏(H)</label
            >
          </template>
          <template v-else>
            <p>名称：{{ file.name }}</p>
            <p>文件类型：{{ type }}</p>
            <p>路径：{{ path(file) }}</p>
            <p>修改日期：{{ file.date }}</p>
            <p v-if="file.kind === 'photo' && !file.art">
              相机型号：D3100　　曝光时间：1/250 秒
            </p>
          </template>
          <template v-if="file.kind === 'photo' && !file.art">
            <hr />
            <p>拍摄时间：2013-07-16 18:07</p>
            <p>相机：D3100　ISO 400　f/5.6　1/250 s</p>
            <p>作者：{{get("user")?.name}}</p>
          </template>
        </article>
      </div>
      <footer>
        <button
          class="std"
          type="submit"
          :disabled="dialog.kind === 'name' && !value.trim()"
        >
          确定
        </button>
        <button
          v-if="dialog.kind !== 'notice'"
          type="button"
          class="std"
          @click="emit('close')"
        >
          取消
        </button>
        <button v-if="file" type="button" class="std" disabled>应用(A)</button>
      </footer>
    </form>
  </dialog>
</template>
<style scoped>
.glass-dialog {
  --frame: 6px;
  position: fixed;
  inset: 50% auto auto 50%;
  margin: 0;
  translate: -50% -50%;
  width: fit-content;
  min-width: min(315px, 94vw);
  max-width: min(458px, 96vw);
  max-height: 95vh;
  padding: 0 var(--frame) var(--frame);
  border-radius: 7px;
  color: #000;
  font-size: 12px;
}
/* Keep the caption glow inside the dialog's scrollable area. */
.controls button i {
  right: calc(-1 * var(--frame));
  width: auto;
}
.glass-dialog.moved {
  translate: 0 0;
}
.glass-dialog::backdrop {
  background: transparent;
}
.glass-dialog.property {
  width: 375px;
}
form {
  background: #fff;
  border: 1px solid #677586;
  box-shadow: 0 0 0 1px #ffffff91;
  user-select: text;
}
.prompt {
  min-height: 80px;
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 19px 26px 19px 16px;
  line-height: 1.6;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.prompt img,
.filename .ico {
  width: 32px;
  height: 32px;
  flex: none;
}
.name {
  padding: 17px 19px;
  width: 335px;
  max-width: 88vw;
}
.name input {
  display: block;
  width: 100%;
  margin-top: 6px;
}
footer {
  padding: 10px 11px;
  display: flex;
  justify-content: flex-end;
  gap: 7px;
  background: #f0f0f0;
  border-top: 1px solid #dfdfdf;
  user-select: none;
}
footer button {
  min-width: 75px;
  padding: 2px 10px;
  min-height: 24px;
}
footer button:first-child {
  border-color: #3c7fb1;
  box-shadow:
    inset 0 0 0 1px #54c5f8,
    inset 0 0 0 2px #e9f4fb;
}
.sheet {
  padding: 11px 10px 0;
  background: #f0f0f0;
}
.sheet button {
  border: 1px solid #a9a9a9;
  background: linear-gradient(#f4f4f4, #d7d7d7);
  padding: 3px 10px;
  margin: 0 -1px -1px 0;
  border-radius: 2px 2px 0 0;
}
.sheet button.active {
  background: white;
  border-bottom-color: white;
  position: relative;
  padding-top: 5px;
}
.sheet article {
  background: white;
  border: 1px solid #aaa;
  padding: 14px 17px;
  min-height: 300px;
  overflow-wrap: anywhere;
}
.filename {
  display: flex;
  align-items: center;
  gap: 32px;
  margin: 3px 0 14px;
}
.filename input {
  min-width: 0;
  flex: 1;
}
.sheet hr {
  margin: 15px 0;
}
.property footer {
  border-top: none;
}
</style>
