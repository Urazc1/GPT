<script setup lang="ts">
import { ref } from "vue";
import Photo from "./Photo.vue";
import { external, open } from "./session";
import { match } from "./core";
const sent = ref(""),
  profile = ref(""),
  outside = ref("");
</script>
<template>
  <div class="testing">
    <button @click="open('about')">关于与退出</button>　<button
      @click="external = true"
    >
      测试工具 · 模拟站外搜索
    </button>
  </div>
  <div v-if="external" class="shade outside">
    <div class="dialog">
      <button class="std" style="float: right" @click="external = false">
        返回桌面
      </button>
      <h3>测试工具 · 模拟站外搜索</h3>
      <p>仅检索本地样例账号，请勿到真实平台查找。</p>
      <form
        @submit.prevent="
          sent = outside.trim();
          profile = '';
        "
      >
        <input
          v-model="outside"
          placeholder="输入摄影署名"
          aria-label="输入摄影署名"
        /><button class="std">搜索账号</button>
      </form>
      <template v-if="sent"
        ><template v-if="match(sent, '候车室·样例07')"
          ><p>
            <button class="link" @click="profile = 'near'">候车室·样例70</button
            >　　
            <button class="link" @click="profile = 'profile'">
              候车室·样例07
            </button>
          </p>
          <article v-if="profile">
            <Photo :variant="profile" />
            <h3>
              {{ profile === "near" ? "候车室·样例70" : "候车室·样例07" }}
            </h3>
            <template v-if="profile === 'profile'"
              ><p>今天　难道真的和你有关？</p>
              <p>
                上周　翻到 2013 年的老照片，夹着黄票那张。弯月划痕还挺清楚。
              </p>
              <p>上月　春城日落，等到了最后一班车。</p></template
            >
            <p v-else>旧车新漆，车窗换得很干净。</p>
          </article></template
        >
        <p v-else>没有匹配的样例账号。</p></template
      >
    </div>
  </div>
</template>
