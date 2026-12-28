<script setup lang="ts">
import { computed } from "vue";
import { entries } from "./session";
import { programIcons } from "./ra2";
import type { Entry } from "./core";
const p = defineProps<{ e: Entry; task?: boolean; size?: 16 | 24 | 32 | 48 }>();
const resources = import.meta.glob<string>(
  [
    "./assets/*.ico",
    "!./assets/qq.ico",
    "!./assets/ICON27_1.ico",
    "./assets/{explorer,ps,archive,wmp,qq}.png",
  ],
  { eager: true, query: "?url", import: "default" },
);
const mapping: Record<string, number | string> = {
  pc: 109,
  mission: 78,
  user: 123,
  photos: 113,
  desk: 183,
  docs: 112,
  songs: 108,
  dl: 184,
  system: 109,
  qq: "qq.png",
  ps: "ps.png",
  music: "tt.ico",
  player: "wmp.png",
  game: 15,
  notepad: 102,
  exe: 15,
  file: 2,
  time: "SHELL21.ico",
  sound: 176,
  prefs: 114,
  theme: 71,
  about: 78,
  manager: 15,
  folder: 3,
  drive: 32,
  text: 102,
  photo: 132,
  broken: 2,
  zip: "archive.png",
  locked: 5,
  blocked: 105,
};
const file = computed(() => {
  const { e, task } = p;
  if (e.id === "web") return `ie${task ? 32 : (p.size ?? 16)}.ico`;
  if (e.kind === "exe" && programIcons[e.id])
    return programIcons[e.id][(p.size ?? 16) > 16 ? 1 : 0];
  if (e.kind === "file" && /\.txt$/i.test(e.name)) return 102;
  if (e.kind === "file" && /\.zip$/i.test(e.name)) return "archive.png";
  if (e.id === "bin") return entries.value.some((x) => x.trash) ? 54 : 55;
  if (task && ["folder", "pc", "drive"].includes(e.kind)) return "explorer.png";
  return mapping[e.id] ?? mapping[e.kind] ?? 2;
});
const src = computed(
  () =>
    resources[
      "./assets/" +
        (typeof file.value === "number"
          ? "ICON" + file.value + "_1.ico"
          : file.value)
    ],
);
</script>
<template>
  <span class="ico"
    ><img draggable="false" alt="" :src="src" /><img
      v-if="['web', 'music', 'game', 'ps', 'qq', 'notepad'].includes(e.id)"
      class="shortcut-arrow"
      src="./assets/ICON163_1.ico"
      alt=""
  /></span>
</template>
<style scoped>
.ico {
  display: inline-block;
  position: relative;
}
img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}
img.shortcut-arrow {
  display: none;
  width: 34%;
  height: 34%;
  position: absolute;
  bottom: 0;
  left: 0;
}
.shortcut .shortcut-arrow {
  display: block;
}
</style>
