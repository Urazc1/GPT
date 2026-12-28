<script setup lang="ts">
import { ref } from "vue";
import { legacy, story } from "./catalog/profile";
import {
  identity,
  syncError,
  refresh,
  ready,
  register,
  busy,
  volatile,
} from "./story/runtime";
import { state } from "./session";
import App from "./App.vue";
import Boot from "./Boot.vue";
const name = ref(""),
  booted = ref(false);
</script>
<template>
  <App v-if="legacy || identity" :key="identity" :skip="booted" />
  <Boot
    v-else-if="ready && !booted"
    initial="ghost"
    :state="state"
    @done="booted = true"
  />
  <main v-else class="enrol">
    <form v-if="ready" @submit.prevent="register(name.trim())">
      <header>设置用户名</header>
      <h2>{{ story?.opening }}</h2>
      <p>{{ story?.task }}</p>
      <label
        >输入这台电脑的用户名<input
          v-model="name"
          required
          autofocus
          maxlength="24"
          autocomplete="off"
          :disabled="busy"
      /></label>
      <small v-if="volatile">浏览器存储不可用，仅本次会话有效。</small>
      <p v-if="syncError" role="alert">{{ syncError }}</p>
      <footer>
        <button class="std" :disabled="busy || !name.trim()">
          {{ busy ? "正在创建…" : "进入桌面" }}
        </button>
      </footer>
    </form>
    <button v-else-if="syncError" class="std" @click="refresh">
      {{ syncError }}
    </button>
    <p v-else>正在读取副本…</p>
  </main>
</template>
<style scoped>
.enrol {
  height: 100%;
  display: grid;
  place-items: center;
  background: #064577 url("./assets/img0.jpg") center/cover;
  color: white;
}
form {
  width: min(438px, 93vw);
  padding: 26px 30px 20px;
  background: linear-gradient(#103f65ed, #042342f5);
  box-shadow:
    0 0 0 1px #11283d,
    0 7px 36px #0129,
    inset 0 0 0 1px #fff7;
  border-radius: 7px;
  line-height: 1.8;
}
header {
  font:
    24px "Microsoft YaHei",
    sans-serif;
  color: #c0eaff;
  border-bottom: 1px solid #ffffff40;
  padding-bottom: 12px;
}
h2 {
  font-size: 16px;
  font-weight: 400;
  margin: 19px 0 0;
}
p {
  font-size: 14px;
  margin: 4px 0 20px;
}
label {
  color: #c2eaff;
}
input {
  width: 100%;
  margin: 5px 0 18px;
  font-size: 15px;
  color: #112b3a;
  padding: 6px;
}
footer {
  text-align: right;
}
.std {
  color: #121921;
  min-width: 96px;
}
</style>
