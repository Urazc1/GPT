<script setup lang="ts">
import { ref, onMounted, onUnmounted, toRef } from "vue";
import { show, state } from "./session";

const emit = defineEmits<{
  move: [e: PointerEvent];
  close: [];
  minimize: [];
  offline: [];
}>();
const phase = ref<"ready" | "connecting" | "failed">("ready");
const menu = ref<"status" | "settings" | "account" | null>(null);
const states = ["我在线上", "Q我吧", "离开", "忙碌", "请勿打扰", "隐身"];
const status = ref(0);
const remember = toRef(state, "qqRemember");
const auto = toRef(state, "qqAuto");
const dusk = toRef(state, "qqDusk");
let timer = 0;
function submit() {
  menu.value = null;
  if (phase.value === "failed") return emit("offline");
  if (phase.value === "connecting") {
    clearTimeout(timer);
    phase.value = "ready";
    return;
  }
  phase.value = "connecting";
  timer = window.setTimeout(() => (phase.value = "failed"), 950);
}
function unavailable() {
  menu.value = null;
  show("网络连接失败，请检查网络设置后重试。", "腾讯 QQ");
}
onMounted(() => {
  if (auto.value && remember.value) submit();
});
onUnmounted(() => clearTimeout(timer));
defineExpose({ submit });
</script>
<template>
  <div
    class="qq-login"
    aria-label="腾讯 QQ 2013"
    :class="{ dusk }"
    @pointerdown="menu = null"
    @keydown.esc.stop="menu ? (menu = null) : emit('close')"
  >
    <div class="sky" @pointerdown="emit('move', $event)">
      <div class="cloud"></div>
      <div class="tools" @pointerdown.stop>
        <button
          aria-label="设置"
          title="设置"
          @click="menu = menu === 'settings' ? null : 'settings'"
        ></button>
        <button
          aria-label="最小化"
          title="最小化"
          @click="emit('minimize')"
        ></button>
        <button aria-label="关闭" title="关闭" @click="emit('close')"></button>
      </div>
    </div>
    <div class="horizon"></div>
    <template v-if="phase === 'ready'">
      <div class="portrait-box">
        <button
          class="status"
          :class="'s' + status"
          :title="states[status]"
          aria-label="登录状态"
          @pointerdown.stop
          @click="menu = menu === 'status' ? null : 'status'"
        ></button>
      </div>
      <div class="credentials">
        <button
          class="account"
          aria-label="已保存帐号 10007"
          @pointerdown.stop
          @click="menu = menu === 'account' ? null : 'account'"
        >
          10007
        </button>
        <div class="password" aria-label="已保存密码">
          ●●●●●●●●<button
            title="软键盘"
            aria-label="软键盘"
            @click="show('只能使用本机已保存的帐号登录。', '腾讯 QQ')"
          ></button>
        </div>
        <div class="checks">
          <label
            ><input
              type="checkbox"
              v-model="remember"
              @change="if (!remember) auto = false;"
            />记住密码</label
          >
          <label
            ><input
              type="checkbox"
              v-model="auto"
              @change="if (auto) remember = true;"
            />自动登录</label
          >
        </div>
      </div>
      <div class="links">
        <button @click="unavailable">注册帐号</button
        ><button @click="unavailable">找回密码</button>
      </div>
    </template>
    <div class="connection" v-else aria-live="polite">
      <img src="./assets/qq2013/avatar.jpg" alt="" />
      <div>
        <b>阿航 (10007)</b>
        <template v-if="phase === 'connecting'"
          ><p>正在登录…</p>
          <div class="progress"></div
        ></template>
        <template v-else
          ><p>网络连接失败，无法连接到服务器。</p>
          <button @click="phase = 'ready'">返回登录</button></template
        >
      </div>
    </div>
    <div class="bottom" @pointerdown="emit('move', $event)">
      <button
        class="sign"
        :class="{ ready: phase === 'ready' }"
        @click="submit"
      >
        {{
          phase === "ready"
            ? "登 录"
            : phase === "connecting"
              ? "取 消"
              : "进入离线模式"
        }}
      </button>
    </div>
    <div v-if="menu" class="q-pop" :class="'pop-' + menu" @pointerdown.stop>
      <template v-if="menu === 'settings'">
        <button
          @click="
            dusk = !dusk;
            menu = null;
          "
        >
          {{ dusk ? "切换到蓝天背景" : "切换到山景背景" }}
        </button>
        <button @click="unavailable">检查网络连接</button>
      </template>
      <button v-else-if="menu === 'account'" @click="menu = null">
        <img src="./assets/qq2013/avatar.jpg" width="24" height="24" alt="" />
        阿航 (10007)
      </button>
      <template v-else
        ><button
          v-for="(s, i) in states"
          @click="
            status = i;
            menu = null;
          "
        >
          <i class="status" :class="'s' + i"></i>{{ s }}
        </button></template
      >
    </div>
  </div>
</template>
<style scoped>
.qq-login {
  --day: url("./assets/qq2013/day.jpg");
  width: 376px;
  height: 292px;
  position: relative;
  overflow: hidden;
  border-radius: 5px;
  background: linear-gradient(
    #0b3986,
    #2460a7 48%,
    #72a9dd 66%,
    #abcfee 77%,
    #fff
  );
  font:
    12px SimSun,
    "Microsoft YaHei",
    sans-serif;
  color: #081b28;
}
.qq-login::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  box-shadow:
    inset 0 0 0 1px #ffffff59,
    inset -1px -1px #213a55ad;
}
button {
  padding: 0;
}
.sky,
.bottom {
  touch-action: none;
}
.sky {
  position: absolute;
  inset: 0 0 auto;
  height: 143px;
  background: var(--day) no-repeat;
  overflow: hidden;
  mask-image: linear-gradient(black 86%, transparent);
}
.cloud {
  position: absolute;
  left: 0;
  top: 0;
  width: 184px;
  height: 142px;
  background: var(--day) no-repeat;
  mask-image: linear-gradient(90deg, #000 74%, transparent);
  pointer-events: none;
}
@media (prefers-reduced-motion: no-preference) {
  .cloud {
    animation: breeze 22s ease-in-out infinite alternate;
  }
}
@keyframes breeze {
  to {
    transform: scale(1.09) translateX(5px);
  }
}
.tools {
  position: absolute;
  right: 0;
  top: 0;
  display: flex;
}
.tools button {
  width: 27px;
  height: 19px;
  border-radius: 0 0 3px 3px;
}
.tools button:last-child {
  width: 37px;
}
.tools button:hover {
  background: #74cbff66;
  box-shadow:
    inset 0 0 0 1px #fff9,
    0 1px 6px #a7e7ff;
}
.tools button:last-child:hover {
  background: linear-gradient(#ff9479, #db462e 47%, #bb2415 53%, #f05f39);
  box-shadow: 0 0 8px #ff9b71;
  color: white;
}
.tools button:last-child:hover:after {
  content: "×";
  font: 18px/16px Arial;
}
.tools button:active {
  filter: brightness(0.75);
}
.horizon {
  position: absolute;
  inset: 225px 0 0;
  background: var(--day) 0 -225px no-repeat;
}
.dusk {
  background: linear-gradient(#fecc84 30%, #f4ebda 50%, #c4d1de 81%, white);
}
.dusk .sky {
  background: url("./assets/qq2013/dusk.jpg") center/100% 100%;
}
.dusk .cloud {
  display: none;
}
.dusk .tools {
  background: var(--day) right top;
  mix-blend-mode: luminosity;
  border-radius: 0 4px 0 5px;
}
.dusk .horizon {
  background: linear-gradient(#c4d1de, #dbe6ef 28%, #f7f9fb 30%, #fff);
}
.portrait-box,
.connection img {
  position: absolute;
  top: 143px;
  left: 17px;
  width: 82px;
  height: 82px;
  border: 1px solid #fff;
  border-radius: 4px;
  background: white url("./assets/qq2013/avatar.jpg") center/cover;
  box-shadow:
    0 0 0 1px #0f487c4d,
    0 0 6px #fff8;
}
.status {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  display: inline-block;
  background: linear-gradient(#cbfb45, #6bb310 60%, #57991b);
  border: 1px solid #4c8712;
  box-shadow:
    inset 0 1px #fffb,
    0 1px 1px #0004;
}
.status:before {
  content: "";
  display: block;
  width: 6px;
  height: 3px;
  transform: rotate(-45deg);
  border: solid #fff;
  border-width: 0 0 2px 2px;
  margin: 1px auto 3px;
}
.status.s1 {
  filter: hue-rotate(105deg);
}
.status.s2 {
  filter: hue-rotate(-42deg);
}
.status.s3,
.status.s4 {
  filter: hue-rotate(-86deg);
}
.status.s5 {
  filter: grayscale(1);
}
.portrait-box .status {
  position: absolute;
  bottom: 2px;
  right: 2px;
}
.credentials {
  position: absolute;
  top: 144px;
  left: 109px;
  width: 188px;
}
.account,
.password {
  width: 100%;
  height: 26px;
  text-align: left;
  display: flex;
  align-items: center;
  background: white;
  border-radius: 2px;
  border: 1px solid #6593b7;
  box-shadow:
    0 1px 2px #33546c33,
    inset 0 1px 2px #0001;
  padding-left: 5px;
  font: 13px Arial;
  color: black;
}
.account:after {
  content: "";
  margin-left: auto;
  width: 22px;
  height: 24px;
  background: var(--day) -274px -145px;
}
.account:hover:after {
  filter: brightness(0.94);
}
.password {
  margin-top: 8px;
  border-color: #1e92e5;
  box-shadow: 0 0 5px #0095ffe0;
  font: 11px Arial;
  letter-spacing: 1px;
}
.password button {
  margin-left: auto;
  width: 22px;
  height: 22px;
  background: var(--day) -273px -180px;
}
.checks {
  display: flex;
  gap: 14px;
  margin-top: 6px;
}
label,
.checks input {
  padding: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
}
.checks input {
  appearance: none;
  width: 13px;
  height: 13px;
  outline: none;
  box-shadow: inset 0 0 0 1px white;
  background: linear-gradient(#c5d8eb, #fff);
  border: 1px solid #517493;
}
.checks input:checked {
  border: 0;
  box-shadow: none;
  background: var(--day) -108px -211px;
}
.checks input:focus-visible {
  outline: 1px dotted;
}
.links {
  position: absolute;
  top: 145px;
  right: 17px;
  display: grid;
  gap: 9px;
}
.links button,
.connection button {
  color: #0677c6;
  text-shadow:
    0 1px 1px white,
    0 -1px white,
    1px 0 white,
    -1px 0 white,
    0 0 4px white;
  height: 24px;
}
.links button:hover,
.connection button:hover {
  text-decoration: underline;
}
.bottom {
  position: absolute;
  inset: auto 0 0;
  height: 49px;
  display: grid;
  place-items: center;
  background: linear-gradient(#dce3e9, #fafcfd);
  border-top: 1px solid #fff;
  box-shadow: 0 -1px #6387a764;
}
.sign {
  width: 178px;
  height: 32px;
  border: 1px solid #297fbe;
  border-radius: 6px;
  box-shadow:
    inset 0 0 0 1px white,
    0 0 3px 1px #9cdeff,
    0 2px 10px #0003;
  background: linear-gradient(#f1f5f7, #d9e2e9 49%, #c2d0dc 52%, #dae3e9);
  text-shadow: 0 1px #fff;
  color: #000;
}
.sign.ready {
  word-spacing: 32px;
}
.sign:hover {
  background: linear-gradient(#fff, #e3f6ff 48%, #b1e2ff 52%, #d8f4ff);
}
.sign:active {
  box-shadow: inset 0 2px 4px #005a93a3;
}
.q-pop {
  position: absolute;
  display: grid;
  padding: 3px;
  background: #f7fcff;
  border: 1px solid #81a3c3;
  box-shadow: 0 3px 8px #0528464a;
  border-radius: 3px;
}
.pop-settings {
  right: 6px;
  top: 20px;
}
.pop-account {
  left: 109px;
  top: 170px;
  width: 188px;
  height: auto;
}
.pop-status {
  left: 94px;
  top: 99px;
  width: auto;
  height: auto;
}
.q-pop button {
  padding: 5px 10px;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 6px;
}
.q-pop button:hover {
  background: #cdebff;
}
.connection {
  position: absolute;
  inset: 143px 0 auto 17px;
  display: flex;
  align-items: center;
  gap: 17px;
  color: #042f58;
}
.connection img {
  position: static;
}
.connection p {
  margin: 7px 0 0;
}
.progress {
  height: 6px;
  width: 185px;
  border-radius: 4px;
  margin-top: 9px;
  background: linear-gradient(90deg, #047bd6, #defaff, #047bd6) 0/50% 100%;
}
@media (prefers-reduced-motion: no-preference) {
  .progress {
    animation: progress 1s linear infinite;
  }
}
@keyframes progress {
  to {
    background-position: 185px;
  }
}
</style>
