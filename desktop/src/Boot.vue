<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, nextTick } from "vue";
import { get } from "./session";
import sprite from "./assets/boot.png";
import type { fresh } from "./core.ts";
const props = defineProps<{
  initial: string;
  state: ReturnType<typeof fresh>;
}>();
const emit = defineEmits(["done", "reset"]);
const mode = ref(""),
  t = ref(0),
  row = ref(0),
  section = ref(-1),
  settings = ref([...props.state.bios]);
const progress = computed(() =>
  Math.min(100, Math.floor(100 * Math.pow(t.value / 4930, 0.81))),
);
const restoredMB = computed(() => Math.round((9216 * progress.value) / 100));
function duration(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
const stats = computed(() => [
  progress.value,
  3144 + Math.floor(t.value / 300) * 7,
  restoredMB.value,
  9216 - restoredMB.value,
  duration(Math.floor(progress.value * 1.72)),
  duration(172 - Math.floor(progress.value * 1.72)),
]);
const restoreFiles = [
  "$MFT",
  "$LogFile",
  "bootmgr",
  "boot.sdi",
  "winload.exe",
  "ntoskrnl.exe",
  "explorer.exe",
  "shell32.dll",
  "imageres.dll",
  "msyh.ttf",
  "aero.msstyles",
  "win32k.sys",
  "mshtml.dll",
  "iexplore.exe",
  "NTUSER.DAT",
  "desktop.ini",
  "thumbcache_96.db",
  "UsrClass.dat",
];
const names = [
  "Standard CMOS Features",
  "Advanced BIOS Features",
  "Integrated Peripherals",
  "Power Management Setup",
  "PC Health Status",
  "Load Optimized Defaults",
  "Save & Exit Setup",
  "Exit Without Saving",
];
const values = [
  "Drive A",
  "Quick Power On Self Test",
  "Onboard Audio",
  "ACPI Suspend Type",
  "CPU Fan Warning",
  "First Boot Device",
];
let start = 0,
  timer = 0;
const canvas = ref<HTMLCanvasElement>();
const film = new Image();
film.src = sprite;
let request = 0;
async function startAnimation() {
  await nextTick();
  try {
    await film.decode();
  } catch {
    if (mode.value === "logo") go("prelogin");
    return;
  }
  const el = canvas.value;
  if (mode.value !== "logo") return;
  if (!el) return go("prelogin");
  const ctx = el.getContext("2d");
  if (!ctx) {
    go("prelogin");
    return;
  }
  let last = -1,
    elapsed = 0,
    previous = performance.now();
  function play(time: number) {
    if (mode.value !== "logo" || !ctx) return;
    elapsed += Math.min(100, Math.max(0, time - previous));
    previous = time;
    const frame = Math.min(last + 1, Math.floor((elapsed * 12) / 1000));
    if (frame >= 105) {
      go("prelogin");
      return;
    }
    if (frame !== last) {
      ctx.drawImage(
        film,
        (frame % 15) * 200,
        Math.floor(frame / 15) * 200,
        200,
        200,
        0,
        0,
        200,
        200,
      );
      el!.dataset.frame = String(frame);
      last = frame;
    }
    request = requestAnimationFrame(play);
  }
  play(previous);
}
function go(s: string) {
  cancelAnimationFrame(request);
  clearInterval(timer);
  if (s === "done") {
    emit("done", mode.value === "welcome");
    return;
  }
  mode.value = s;
  start = performance.now();
  row.value = 0;
  section.value = -1;
  t.value = 0;
  const next: Record<string, [number, string]> = {
    power: [500, props.state.booted ? "post" : "ghost"],
    ghost: [5000, "black"],
    black: [850, "post"],
    post: [
      props.state.bios[1] ? 2000 : 4400,
      props.state.bios[5] ? "choose" : "dos",
    ],
    dos: [1350, "logo"],
    prelogin: [1000, "welcome"],
    welcome: [1700, "done"],
    off: [1300, "cold"],
  };
  if (next[s] && !["ghost", "post", "power"].includes(s)) {
    const [delay, target] = next[s];
    timer = window.setTimeout(() => go(target), delay);
    return;
  }
  if (s === "logo") {
    void startAnimation();
    return;
  }
  if (!next[s] && s !== "setup") return;
  timer = window.setInterval(() => {
    t.value = performance.now() - start;
    const x = next[s];
    if (x && t.value >= x[0]) go(x[1]);
  }, 48);
}
function act(i: number) {
  if (i === 5) {
    settings.value = [0, 0, 0, 0, 0, 0];
    return;
  }
  if (i >= 6) {
    if (i === 6) props.state.bios = [...settings.value];
    else settings.value = [...props.state.bios];
    go("choose");
    return;
  }
  section.value = i;
}
function key(e: KeyboardEvent) {
  const k = e.key,
    m = mode.value;
  if (m === "sleep") {
    go("done");
    return;
  }
  if (m === "post" && ["Delete", "F12"].includes(k)) {
    e.preventDefault();
    go(k === "Delete" ? "setup" : "choose");
    return;
  }
  if (m !== "setup") return;
  e.preventDefault();
  const n = section.value;
  if (k === "F10") act(6);
  else if (k === "Escape") n < 0 ? act(7) : (section.value = -1);
  else if (n < 0) {
    if (k === "Enter") act(row.value);
    if (k.startsWith("Arrow"))
      row.value =
        (8 + row.value + (["ArrowDown", "ArrowRight"].includes(k) ? 1 : -1)) %
        8;
  } else if (
    ["Enter", "PageUp", "PageDown", "ArrowLeft", "ArrowRight"].includes(k)
  )
    toggle(n);
}
function toggle(i: number) {
  settings.value[i] = 1 - settings.value[i];
}
onMounted(() => {
  go(props.initial);
  window.addEventListener("keydown", key);
});
onUnmounted(() => {
  clearInterval(timer);
  cancelAnimationFrame(request);
  window.removeEventListener("keydown", key);
});
</script>
<template>
  <div class="boot" :class="mode" @contextmenu.prevent>
    <div v-if="['cold', 'power'].includes(mode)" class="fascia">
      <div class="vents top"></div>
      <div class="vents bottom"></div>
      <button
        class="switch"
        aria-label="启动计算机"
        @click="mode === 'cold' && go('power')"
      >
        <svg viewBox="0 0 100 100">
          <path d="M31 25A32 32 0 1 0 69 25M50 12V48" />
        </svg>
      </button>
    </div>
    <div v-if="mode === 'ghost'" class="ratio ghostbox">
      <div class="ghost-screen">
        <div
          class="meter"
          role="progressbar"
          aria-label="Ghost 分区还原"
          :aria-valuenow="progress"
        >
          <div :style="{ width: progress + '%' }"></div>
        </div>
        <div class="stats">
          <div v-for="(n, i) in stats" :key="i">{{ n }}</div>
        </div>
        <div class="partitions">
          Type:7 [NTFS], 102400 MB, 9216 MB used, WIN7<br />from Local file
          F:\BACKUP\WIN7.GHO, 338944 MB<br />Type:7 [NTFS], 102400 MB<br />from
          Local drive [1], 953869 MB
        </div>
        <div class="current-file">
          {{ Math.floor(t * 10.3) + 1 }}
          {{
            restoreFiles[Math.min(restoreFiles.length - 1, Math.floor(t / 280))]
          }}
        </div>
      </div>
    </div>
    <div v-if="mode === 'post'" class="ratio postbox">
      <img
        class="epa"
        alt="Energy Star – EPA Pollution Preventer"
        src="./assets/energy.png"
      />Award Modular BIOS v6.00PG<br />Copyright (C) 1984-2011, Award Software,
      Inc.<br /><br />
      P55 Series BIOS F11<br /><br />
      Main Processor : Intel(R) Core(TM) i5 CPU 760 @ 2.80GHz<br />
      Memory Testing : {{ Math.min(8388608, Math.floor(t / 15) * 131072) }}K
      OK<br /><br />
      <div v-if="t > 670">
        Detecting IDE Channel 0 Master ... WDC WD10EARS<br />Detecting IDE
        Channel 0 Slave .... None
      </div>
      <div v-if="t > 1150">
        Detecting IDE Channel 1 Master ... ATAPI DVD RW<br />Verifying DMI Pool
        Data ..........
      </div>
      <footer>
        <button @click="go('setup')">Press DEL to enter SETUP</button>,
        <button @click="go('choose')">F12 : Boot Menu</button
        ><br />06/18/2011-P55-6A79RG0AC-00
      </footer>
    </div>
    <div v-if="mode === 'setup'" class="ratio setupbox">
      CMOS Setup Utility - Award Software<br />
      <hr />
      <template v-if="section < 0"
        ><button
          v-for="(n, i) in names"
          :class="{ sel: i === row }"
          @click="act(i)"
        >
          ► {{ n }}
        </button></template
      >
      <template v-else
        ><h3>{{ names[section] }}</h3>
        <p v-if="section === 0">
          {{ new Date().toLocaleString() }}<br />IDE Channel 0 Master : WDC
          WD10EARS<br />Memory : 8192 MB
        </p>
        <p v-if="section === 4">
          CPU : {{ 38 + (Math.floor(t / 1300) % 3) }} °C · FAN :
          {{ 1100 + (Math.floor(t / 800) % 7) * 14 }} RPM · 1.18 V
        </p>
        <button class="sel" @click="toggle(section)">
          {{ values[section] }} [{{
            section === 3
              ? settings[3]
                ? "S1"
                : "S3"
              : settings[section]
                ? "Enabled"
                : "Disabled"
          }}]
        </button>
        <button v-if="section === 1" @click="toggle(5)">
          First Boot Device [{{ settings[5] ? "Boot Menu" : "Hard Disk" }}]
        </button>
        <button @click="section = -1">Esc : Back</button></template
      >
      <footer>↑ ↓ Select · Enter / PgUp Change · Esc Exit · F10 Save</footer>
    </div>
    <div v-if="mode === 'choose'" class="ratio setupbox">
      Boot Menu
      <hr />
      <button @click="go('dos')">1. Hard Disk — Windows 7</button
      ><button @click="go('confirm')">2. Ghost Recovery — 系统还原</button
      ><button @click="go('setup')">3. Enter Setup</button>
    </div>
    <div v-if="['confirm', 'erase'].includes(mode)" class="ratio setupbox">
      <p>
        {{
          mode === "confirm"
            ? "还原将删除本游戏内新建的文件、调查笔记和所有操作记录。"
            : "最后确认：本机游戏存档将被清除，无法撤销。"
        }}
      </p>
      <button @click="go('dos')">取消，启动系统</button
      ><button
        @click="mode === 'confirm' ? go('erase') : (emit('reset'), go('ghost'))"
      >
        {{ mode === "confirm" ? "继续还原" : "确认清除游戏存档" }}
      </button>
    </div>
    <div v-if="mode === 'dos'" class="ratio dosbox" aria-label="正在从硬盘启动">
      <i></i>
    </div>
    <div v-if="mode === 'logo'" class="ratio logo">
      <canvas
        ref="canvas"
        width="200"
        height="200"
        class="animation"
        aria-label="Windows 7 启动动画"
      ></canvas
      ><span>正在启动 Windows</span><small>© Microsoft Corporation</small>
    </div>
    <div v-if="mode === 'welcome' || mode === 'off'" class="greeting">
      <em></em>{{ mode === "off" ? "正在关机…" : "欢迎" }}
    </div>
    <div v-if="['welcome', 'locked', 'off'].includes(mode)" class="edition">
      <span></span>Windows <b>7</b> <sub>旗舰版</sub>
    </div>
    <button v-if="mode === 'locked'" class="greeting" @click="go('welcome')">
      {{ get("user")?.name }}　›　登录
    </button>
    <button
      v-if="mode === 'sleep'"
      aria-label="唤醒"
      style="width: 100%; height: 100%"
      @click="go('done')"
    ></button>
    <button
      v-if="['post', 'logo', 'welcome'].includes(mode)"
      class="skip"
      @click="go('done')"
    >
      跳过 ›
    </button>
  </div>
</template>
<style scoped>
.boot {
  position: fixed;
  inset: 0;
  background: #000;
  display: grid;
  place-items: center;
  z-index: 100000;
  color: white;
  font-family: "Microsoft YaHei", "微软雅黑", sans-serif;
}
.prelogin {
  cursor: none;
}
.fascia {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(
      ellipse at 50% 44%,
      transparent 4%,
      #0005 48%,
      #010203fa 95%
    ),
    repeating-linear-gradient(0deg, #ffffff04 0 1px, #0001 1px 3px),
    linear-gradient(110deg, #101317, #2d3034 40%, #1b1e22 70%, #131518);
}
.fascia:before {
  content: "";
  position: absolute;
  inset: 0;
  opacity: 0.2;
  background: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Cpath fill='%23fff' filter='url(%23n)' d='M0 0h180v180H0z'/%3E%3C/svg%3E")
    0 0/150px;
}
.vents {
  position: absolute;
  width: 100%;
  height: 16vh;
  box-shadow:
    inset 0 0 24px 10px #000,
    0 2px 0 #050608,
    0 3px 1px #ffffff1a,
    0 -3px 2px #000;
  background:
    radial-gradient(ellipse at center, #0000, #000b),
    radial-gradient(circle, #030405 39%, #292c30 46%, #121519 60%) 0 0/8px 8px;
}
.top {
  top: 0;
}
.bottom {
  bottom: 0;
  transform: rotate(180deg);
}
.switch {
  font-size: clamp(145px, 27vmin, 245px);
  width: 1em;
  height: 1em;
  border-radius: 50%;
  position: relative;
  background: conic-gradient(#303338, #14171a, #343638, #15181b, #323538);
  box-shadow:
    0 -0.009em 0.012em #08090a,
    0 0.007em 0.006em #fff5,
    0 0.055em 0.13em #000,
    0 0 0 0.056em #07090a,
    0 -0.018em 0.013em 0.07em #000,
    0 0.014em 0.007em 0.073em #ffffff35,
    inset 0 0.008em 0.01em #ffffff38,
    inset 0 -0.024em 0.02em #020305;
  transition: transform 0.16s;
  cursor: pointer;
}
.switch:before {
  content: "";
  position: absolute;
  inset: 5%;
  border-radius: 50%;
  background: linear-gradient(#30353a, #16191c);
  box-shadow:
    0 0 0.01em 0.003em #99efff,
    0 0 0.035em 0.008em #138bff,
    0 0 0.12em #005fff,
    inset 0 0.007em 0.008em #000,
    inset 0 0 0.05em #146bb688;
}
.switch svg {
  position: relative;
  display: block;
  width: 40%;
  margin: auto;
  fill: none;
  stroke: #8edaff;
  stroke-width: 7;
  stroke-linecap: round;
  filter: drop-shadow(0 0 4px #008cff);
}
.switch:hover,
.power .switch {
  filter: brightness(1.4);
}
.switch:active,
.power .switch {
  transform: scale(0.965);
}
.ratio {
  width: min(100vw, 133.33vh);
  aspect-ratio: 4/3;
  position: relative;
  font-size: min(2.25vw, 3vh);
  line-height: 1.26;
  padding: 2%;
}
@font-face {
  font-family: VGA;
  src: url("./assets/DOSVGA437.ttf") format("truetype");
}
.setupbox {
  background: #00009d;
  font-family: VGA, "Microsoft YaHei", monospace;
}
.ghostbox {
  padding: 0;
  container-type: size;
  overflow: hidden;
}
.ghost-screen {
  position: absolute;
  inset: 0;
  background: #0030a8 url("./assets/ghost.png") -1.25cqw -4.84375cqw/102.5cqw
    auto no-repeat;
  image-rendering: pixelated;
  font:
    1.8cqw/2.1875cqw VGA,
    monospace;
  color: #000;
}
.ghost-screen > div {
  position: absolute;
  white-space: nowrap;
}
.meter {
  top: 13.75cqw;
  left: 8.4375cqw;
  width: 80.78125cqw;
  height: 2.65625cqw;
  background: #999;
}
.meter div {
  height: 100%;
  background: repeating-conic-gradient(#335ac9 0 25%, #6388f5 0 50%) 0
    0/0.3125cqw 0.3125cqw;
}
.stats,
.partitions,
.current-file {
  left: 23.90625cqw;
}
.stats {
  top: 25cqw;
}
.stats div {
  width: 10cqw;
  height: 1.875cqw;
  line-height: 1.875cqw;
  background: #999;
  margin-bottom: 0.3125cqw;
}
.partitions,
.current-file {
  width: 64cqw;
  background: #808080;
  top: 44.84375cqw;
}
.partitions {
  color: white;
  text-shadow: 0.06cqw 0 #fff;
}
.current-file {
  top: 53.59375cqw;
}
.dosbox i {
  position: absolute;
  left: 1.25%;
  top: 3.55%;
  width: 1.25%;
  height: 0.55%;
  background: #bdbdbd;
  animation: cursor-blink 0.84s steps(1, end) infinite;
}
@keyframes cursor-blink {
  50% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dosbox i {
    animation: none;
  }
}
.postbox {
  font:
    min(2.5vw, 3.33vh)/1.21 VGA,
    monospace;
  color: #aaa;
  padding: 1% 0.6%;
  letter-spacing: 0;
}
.postbox .epa {
  position: absolute;
  top: 1%;
  right: 1%;
  width: 21.25%;
  image-rendering: pixelated;
}
.postbox button {
  padding: 0;
}
.postbox button:hover {
  color: white !important;
}
.ratio footer {
  position: absolute;
  bottom: 5%;
}
.boot button:not(.switch) {
  color: inherit;
  font-family: inherit;
}
.setupbox {
  padding: 5vmin;
  color: #fff;
}
.setupbox button {
  display: block;
  color: #ff0 !important;
  padding: 0.45em;
}
.setupbox button:hover,
.sel {
  background: #b00;
}
.logo,
.greeting {
  display: flex;
  align-items: center;
  justify-content: center;
  font:
    24px "Microsoft YaHei",
    sans-serif;
  text-shadow: 1px 2px 4px #024;
}
.logo {
  position: relative;
  color: #eee;
  text-shadow: none;
}
.logo span,
.logo small,
.animation {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
}
.logo span {
  top: 73%;
  font-size: min(3.1vh, 4vw);
}
.logo small {
  bottom: 3.6%;
  font:
    min(1.9vh, 2.5vw) "Segoe UI",
    sans-serif;
  color: #939393;
}
.animation {
  width: 19.53125%;
  aspect-ratio: 1;
  top: 36.9791667%;
  height: auto;
  image-rendering: auto;
}
.welcome,
.locked,
.off {
  background: #0876a4 url("./assets/login.jpg") center/cover no-repeat;
}
.edition {
  position: absolute;
  bottom: 5%;
  font:
    28px "Segoe UI",
    sans-serif;
  display: flex;
  align-items: center;
  gap: 6px;
  color: white;
  letter-spacing: -1px;
  text-shadow: 0 1px 2px #245676;
}
.edition b {
  font-weight: 300;
  font-size: 34px;
}
.edition sub {
  font:
    19px "Microsoft YaHei",
    "微软雅黑",
    sans-serif;
  padding-top: 6px;
}
.edition span {
  width: 45px;
  height: 40px;
  background: url("./assets/win-brand.svg") left center/auto 100% no-repeat;
}
em {
  width: 25px;
  height: 25px;
  margin-right: 12px;
  background: url("./assets/spinner.png") left center / auto 100% no-repeat;
  animation: spin 0.9s infinite steps(18);
}
@keyframes spin {
  to {
    background-position: -450px center;
  }
}
.skip {
  position: absolute;
  bottom: 12px;
  right: 14px;
  opacity: 0;
  transition: opacity 0.2s;
}
.boot:hover .skip,
.skip:focus-visible {
  opacity: 0.68;
}
@media (hover: none) {
  .skip {
    opacity: 0.68;
  }
}
</style>
