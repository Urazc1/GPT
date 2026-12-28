<script setup lang="ts">
import { legacy, shell } from "./catalog/profile";
import { computed, ref, nextTick } from "vue";
import {
  sidebar,
  famous,
  recommendations,
  directory,
  routes,
  channels,
  moreChannels,
} from "./hao123";
const emit = defineEmits<{
  go: [id: string];
  search: [query: string, channel: string];
}>();
const query = defineModel<string>("query", { required: true });
const channel = defineModel<string>("channel", { required: true });
const search = ref<HTMLInputElement>();
const mail = ref("");
const more = ref(false);
const expanded = defineModel<string>("expanded", { required: true });
const list = ref<HTMLElement>();
const moreLabel = computed(() =>
  moreChannels.includes(channel.value) ? channel.value : "更多",
);
const groups: Record<string, string> = {
  论坛: "社区",
  博客: "社区",
  社交: "社区",
  摄影: "图片",
  吉林: "地方",
  长春: "地方",
  城市: "地方",
  交通: "地方",
  查询: "生活",
  电视剧: "视频",
  团购: "购物",
  数码: "软件",
};
function focus() {
  search.value?.focus();
}
function choose(name: string) {
  channel.value = name;
  more.value = false;
  focus();
}
function submit() {
  if (!query.value.trim()) return focus();
  emit("search", query.value.trim(), channel.value);
}
function open(name: string) {
  if (name === "百度") return choose("网页");
  if (routes[name]) return emit("go", routes[name]);
  const title = groups[name] || name;
  if (directory.some((row) => row.title === title)) {
    expanded.value = title;
    nextTick(() =>
      list.value
        ?.querySelector(".expanded")
        ?.scrollIntoView({ block: "nearest" }),
    );
    return;
  }
  emit("go", "offline:" + name);
}
defineExpose({ focus });
</script>
<template>
  <div class="hao">
    <div class="mast">
      <button
        class="brand crop"
        aria-label="网址之家 www.hao123.com"
        @click="choose('网页')"
      ></button>
      <div class="mail" title="邮箱登录仅供展示">
        <span>帐号</span><i></i> <span>邮箱</span
        ><select aria-label="邮箱服务商" v-model="mail">
          <option value="">—请选择邮箱—</option>
          <option
            v-for="provider in [
              '163邮箱',
              '126邮箱',
              'QQ邮箱',
              '新浪邮箱',
              '搜狐邮箱',
            ]"
            :key="provider"
          >
            {{ provider }}
          </option>
        </select>
        <span>密码</span>
        <div><i></i><button @click="open(mail || '邮箱')">登录</button></div>
      </div>
      <button
        class="banner crop"
        aria-label="凡客诚品"
        @click="open('凡客诚品')"
      ></button>
      <button
        class="badge crop"
        aria-label="百度浏览器专区"
        @click="open('百度浏览器专区')"
      ></button>
    </div>
    <div
      class="finder"
      @focusout="
        !($event.currentTarget as HTMLElement).contains(
          $event.relatedTarget as Node,
        ) && (more = false)
      "
    >
      <div class="switches">
        <button
          v-for="name in channels"
          :key="name"
          :aria-pressed="channel === name"
          @click="choose(name)"
        >
          {{ name }}
        </button>
        <div class="dropdown" @keydown.esc.stop="more = false">
          <button
            :aria-pressed="moreLabel !== '更多'"
            :aria-expanded="more"
            @click="more = !more"
          >
            {{ moreLabel }} <small>▼</small>
          </button>
          <div v-if="more">
            <button
              v-for="name in moreChannels"
              :key="name"
              @click="choose(name)"
            >
              {{ name }}
            </button>
          </div>
        </div>
        <p>
          hao123陪您上网！　8月23日 星期五　<button @click="open('今日天气')">
            长春 晴 22～28℃
          </button>
        </p>
      </div>
      <form @submit.prevent="submit">
        <button type="button" class="baidu" @click="choose('网页')">
          <img src="./assets/baidu.gif" alt="百度" />
        </button>
        <input
          ref="search"
          v-model="query"
          aria-label="百度搜索"
          placeholder="搜索模拟网页和旧页快照"
          autocomplete="off"
          spellcheck="false"
        />
        <button type="submit" class="send">百度一下</button>
        <div class="hot">
          <button
            type="button"
            v-for="name in ['流行小说', '个性网址', '永不磨灭的番号']"
            :key="name"
            @click="
              name === '个性网址' ? open(name) : emit('search', name, '网页')
            "
          >
            {{ name }}
          </button>
        </div>
      </form>
    </div>
    <div class="columns">
      <aside>
        <section v-for="group in sidebar" :key="group.title">
          <h3>{{ group.title }}</h3>
          <div>
            <button v-for="name in group.links" :key="name" @click="open(name)">
              {{ name }}
            </button>
          </div>
        </section>
      </aside>
      <div class="main">
        <div class="famous">
          <button
            v-for="(name, n) in famous"
            :key="name"
            :class="{
              wide: name.length === 2,
              medium: name.length === 3,
              red: n >= 36,
              green: n === 38 || n === 39,
            }"
            @click="open(name)"
          >
            {{ name }}
          </button>
        </div>
        <div class="quick">
          <button
            v-for="name in recommendations"
            :key="name"
            @click="open(name)"
          >
            {{ name }}
          </button>
        </div>
        <div ref="list" class="list">
          <section
            v-for="row in directory"
            :key="row.title"
            :class="{ expanded: expanded === row.title }"
          >
            <div class="row">
              <button
                class="category"
                @click="expanded = expanded === row.title ? '' : row.title"
              >
                {{ row.title }}
              </button>
              <div class="items">
                <button
                  v-for="name in row.links"
                  :key="name"
                  :class="{ green: name === '7k7k游戏' }"
                  @click="open(name)"
                >
                  {{ name }}
                </button>
              </div>
              <button
                class="expand"
                :aria-label="row.title + '更多'"
                :aria-expanded="expanded === row.title"
                @click="expanded = expanded === row.title ? '' : row.title"
              >
                {{ expanded === row.title ? "收起 «" : "更多 »" }}
              </button>
            </div>
            <div v-if="expanded === row.title" class="extra">
              <button v-for="name in row.extra" :key="name" @click="open(name)">
                {{ name }}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
    <nav>
      <button
        v-for="name in [
          ...(legacy
            ? ['宽街社区', '星笺空间']
            : Object.keys(shell.navigation || {})),
          '今日天气',
          '公交查询',
          '游戏下载',
          '收藏夹',
        ]"
        :key="name"
        @click="open(name)"
      >
        {{ name }}
      </button>
    </nav>
    <footer>
      网址之家　www.hao123.com　© 2013　<button
        @click="
          search?.scrollIntoView({ block: 'center' });
          focus();
        "
      >
        返回顶部
      </button>
    </footer>
  </div>
</template>
<style scoped>
.hao {
  max-width: 1280px;
  margin: 0 auto;
  container-type: inline-size;
  color: #141414;
  background: white;
  font-family: Arial, SimSun, "宋体", "Microsoft YaHei", sans-serif;
  line-height: 1.25;
  overflow-wrap: normal;
}
.hao button {
  padding: 0;
  white-space: nowrap;
}
.hao button:not(.send, .crop):hover {
  color: red;
  text-decoration: underline;
}
.mast,
.finder,
.columns,
nav {
  margin: 0 0.55cqw;
}
.mast {
  display: grid;
  grid-template-columns: 24% 22% 44% 10%;
  height: 7.65cqw;
  align-items: center;
  border-bottom: max(2px, 0.3cqw) solid #89b343;
}
.crop {
  background-image: url("./assets/hao123-reference.jpg");
  background-size: 100cqw auto;
  background-repeat: no-repeat;
  height: 7cqw;
}
.brand {
  width: 19.6cqw;
  background-position: -0.55cqw -0.15cqw;
}
.banner {
  width: 41.5cqw;
  background-position: -46cqw -0.2cqw;
}
.badge {
  width: 10cqw;
  background-position: -89.65cqw -0.2cqw;
}
.mail {
  display: grid;
  grid-template-columns: 16% 1fr;
  grid-auto-rows: 2cqw;
  align-items: center;
  font-size: clamp(10px, 1.18cqw, 15px);
  gap: 0.08cqw;
  width: 20.5cqw;
}
.mail div {
  display: flex;
  height: 100%;
}
.mail i,
.mail select,
.mail button {
  height: 100%;
  border: 1px solid #afb7a4;
  box-shadow: inset 1px 1px 2px #0002;
  min-width: 0;
  background: white;
}
.mail i {
  flex: 1;
}
.mail select {
  padding: 0;
  font: inherit;
}
.mail button {
  width: 4.2cqw;
  background: linear-gradient(white, #e5eae3);
  border-color: #939c8d;
}
.finder {
  font-size: clamp(12px, 1.35cqw, 17px);
}
.switches {
  height: 2.95cqw;
  display: flex;
  align-items: end;
  padding-left: 8.7cqw;
  gap: 0.4cqw;
}
.switches > button,
.dropdown > button {
  background: linear-gradient(#fdfdfd, #e9ede8);
  border: 1px solid #eff1eb;
  border-radius: 0.42cqw 0.42cqw 0 0;
  width: 5.35cqw;
  height: 2.3cqw;
  letter-spacing: 0.22em;
  text-indent: 0.22em;
}
.switches > button[aria-pressed="true"],
.dropdown > button[aria-pressed="true"] {
  color: white;
  background: linear-gradient(#a7cc54, #73ac25);
  font-weight: bold;
}
.dropdown {
  position: relative;
}
.dropdown > button {
  width: 6.2cqw;
  letter-spacing: 0;
  text-indent: 0;
  background: white;
  border-color: transparent;
}
.dropdown small {
  font-size: 0.55em;
  color: #505845;
}
.dropdown > div {
  position: absolute;
  z-index: 2;
  background: #fff;
  border: 1px solid #a0bc70;
  top: 100%;
  left: 0;
  width: 100%;
}
.dropdown > div button {
  display: block;
  width: 100%;
  line-height: 1.7;
}
.switches p {
  font-size: 0.84em;
  margin: 0 0 0.48cqw auto;
  color: #71786a;
  white-space: nowrap;
}
form {
  display: flex;
  align-items: center;
  height: 4.55cqw;
  border: 1px solid #d5ddbc;
  background: linear-gradient(#fff, #f6fbea);
  padding-right: 1.3cqw;
}
.baidu {
  width: 14.5cqw;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 1.2cqw !important;
}
.baidu img {
  width: 8.1cqw;
}
form input {
  width: 36.2cqw;
  padding: 0 0.4em;
  height: 3.02cqw;
  font:
    1.07em Arial,
    "Microsoft YaHei",
    sans-serif;
  border: 1px solid #bcbfb8;
  border-top-color: #858982;
  box-shadow: inset 1px 1px 2px #0003;
  min-width: 0;
}
form input::placeholder {
  color: transparent;
}
form input:focus {
  outline: 1px solid #92aace;
  outline-offset: -1px;
}
.send {
  height: 3.02cqw;
  width: 9.15cqw;
  border: 1px solid #687f9e;
  box-shadow:
    inset 0 0 0 2px #c8d8ea,
    0 1px 2px #0002;
  border-radius: 3px;
  background: linear-gradient(#fff, #f8f9fa 45%, #e5eaf1 54%, #f2f5fa);
  margin-left: 1.3cqw;
  letter-spacing: 0.12em;
}
.send:hover {
  border-color: #375481;
  box-shadow: inset 0 0 0 2px #abcdf7;
}
.send:active {
  background: #d9e1ef;
}
.hot {
  display: flex;
  gap: 1.2cqw;
  font-size: 0.89em;
  margin-left: auto;
}
.columns {
  margin-top: 0.35cqw;
  display: grid;
  grid-template-columns: 22.1cqw minmax(0, 1fr);
  gap: 0.5cqw;
  font-size: clamp(12px, 1.36cqw, 17.5px);
}
aside,
.list,
.famous {
  border: 1px solid #91af5b;
}
aside {
  background: #f8fdf1;
  padding: 0.95cqw 0 0.8cqw 1.34cqw;
}
aside section + section {
  margin-top: 1.65cqw;
}
h3 {
  font-size: 1em;
  color: #568a23;
  margin: 0;
  font-weight: bold;
  line-height: 2.55cqw;
}
aside section > div {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
}
aside button {
  height: 3.02cqw;
  text-align: left;
}
.famous {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-auto-rows: 3.01cqw;
  align-items: stretch;
  background: #fffffa;
  padding: 0.15cqw 0 0.15cqw 0.95cqw;
  border-color: #829c51;
  font-size: 1.015em;
}
.wide {
  letter-spacing: 1em;
  text-indent: 1em;
}
.medium {
  letter-spacing: 0.4em;
  text-indent: 0.4em;
}
.red {
  color: #ba5960;
}
.green {
  color: #309036;
}
.quick {
  display: flex;
  height: 1.95cqw;
  justify-content: space-evenly;
  color: #495785;
  font-size: 0.85em;
}
.list {
  font-size: 0.96em;
}
.row,
.extra,
.items,
nav {
  display: flex;
  align-items: center;
}
.row {
  min-height: 2.35cqw;
}
.list section:nth-child(even) {
  background: #f6fbed;
}
.category {
  color: #8b641b;
  letter-spacing: 0.35em;
  text-indent: 0.35em;
  width: 6.3cqw;
}
.expand {
  width: 6.3cqw;
  margin-left: auto;
}
.items {
  flex: 1;
  justify-content: center;
  gap: 2.25cqw;
}
.row button {
  min-height: 2.35cqw;
}
.extra {
  justify-content: space-evenly;
  flex-wrap: wrap;
  line-height: 2;
  border-top: 1px dotted #b8cf8f;
  color: #385c96;
}
.list .expanded {
  background: #f2fadf;
  box-shadow: inset 0 0 0 1px #acc477;
}
nav {
  justify-content: center;
  gap: 3cqw;
  border-block: 1px solid #bece9f;
  background: #f8fbef;
  margin-top: 0.6cqw;
  font-size: clamp(12px, 1.2cqw, 16px);
  line-height: 2.1;
}
footer {
  text-align: center;
  font-size: 12px;
  color: #666;
  padding: 1em 0;
}
@container (max-width:900px) {
  .switches p {
    font-size: 10px;
  }
  .columns {
    font-size: 12px;
  }
  .row button,
  .row {
    min-height: 21px;
  }
  .items {
    gap: 1.5cqw;
  }
  .list {
    font-size: 12px;
  }
  aside button {
    height: max(3cqw, 22px);
  }
  .quick {
    height: 18px;
    font-size: 11px;
  }
  .hot {
    font-size: 11px;
    gap: 1cqw;
  }
  .send,
  form input {
    height: max(23px, 3.02cqw);
  }
  .switches > button,
  .dropdown > button {
    height: max(18px, 2.3cqw);
  }
  .mail {
    grid-template-columns: 20% 1fr;
  }
}
@container (max-width:730px) {
  .switches p,
  .hot {
    display: none;
  }
  .switches {
    height: 25px;
    gap: 3px;
  }
  .switches > button,
  .dropdown > button {
    width: 8.5cqw;
    height: 22px;
  }
  form {
    height: 37px;
  }
  form input {
    flex: 1;
    height: 26px;
  }
  .send {
    width: 15cqw;
    height: 26px;
  }
  .items {
    gap: 1cqw;
    flex-wrap: wrap;
    justify-content: space-around;
  }
  .category,
  .expand {
    width: 8cqw;
  }
  .quick {
    overflow: hidden;
    justify-content: space-around;
  }
  .quick button:nth-child(even) {
    display: none;
  }
  .famous {
    grid-auto-rows: 24px;
  }
  .mail {
    font-size: 9px;
  }
  .mail button {
    width: 5cqw;
  }
  .columns {
    grid-template-columns: 23cqw 1fr;
  }
  h3 {
    line-height: 24px;
  }
  .row button {
    min-height: 23px;
  }
}
@container (max-width:580px) {
  .mast {
    height: 15cqw;
    display: flex;
    justify-content: space-between;
  }
  .mail,
  .badge {
    display: none;
  }
  .crop {
    background-size: 155cqw auto;
    height: 10.8cqw;
  }
  .brand {
    width: 30.5cqw;
    background-position: -0.8cqw -0.3cqw;
  }
  .banner {
    width: 65cqw;
    background-position: -71.3cqw -0.3cqw;
  }
  .switches {
    padding: 0;
    gap: 0;
    justify-content: space-between;
    height: 31px;
  }
  .switches > button,
  .dropdown > button {
    width: 10.1cqw;
    letter-spacing: 0;
    text-indent: 0;
    height: 26px;
  }
  .dropdown > button {
    width: 14cqw;
  }
  .finder {
    font-size: 12px;
  }
  .baidu {
    width: 19cqw;
  }
  .baidu img {
    width: 16cqw;
  }
  form input {
    font-size: 16px;
    height: 30px;
  }
  form {
    height: 42px;
  }
  .send {
    width: 20cqw;
    height: 30px;
    letter-spacing: 0;
  }
  .columns {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 13px;
  }
  aside {
    order: 2;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px;
    padding: 6px;
  }
  aside section + section {
    margin-top: 0;
  }
  aside button {
    height: 28px;
    font-size: 12px;
  }
  .famous {
    grid-template-columns: repeat(3, 1fr);
    grid-auto-rows: 28px;
  }
  .quick {
    height: 25px;
  }
  .row {
    padding: 3px 0;
  }
  .items {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(64px, 1fr));
  }
  .category,
  .expand {
    width: 13cqw;
    letter-spacing: 0;
    text-indent: 0;
  }
  .extra {
    gap: 6px;
  }
  nav {
    gap: 0;
    flex-wrap: wrap;
  }
  nav button {
    width: 31%;
  }
}
</style>
