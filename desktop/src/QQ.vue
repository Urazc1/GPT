<script setup lang="ts">
import { computed, ref } from "vue";
import { logs } from "./messages";
import { match } from "./core";
import { open, show, get } from "./session";
const group = ref(0),
  who = ref(""),
  q = ref(""),
  filter = ref(""),
  tab = ref(0);
const groups = [
  "最近联系人",
  "我的好友",
  "家人",
  "小学",
  "初中",
  "高中",
  "摄影",
  "游戏",
  "宽街",
  "网友",
  "陌生人",
  "黑名单",
  "QQ群",
];
const names = [
  "未完待续",
  "小卷",
  "海风",
  "单行线",
  "K.",
  "白杨",
  "小满月",
  "半夏",
  "路人甲",
  "橘子汽水",
  "蓝色雨",
  "夏天的风",
  "星晴",
  "独行",
  "回声",
  "北极星",
  "夜未央",
  "晨曦",
  "大树",
  "水滴",
];
const rooms = [
  "初三二班",
  "高二物理小组",
  "长春摄影交流",
  "周末开黑",
  "宽街茶馆",
  "春城街坊",
  "同学会",
  "站台随拍",
];
const contacts = names.flatMap((n, i) =>
  Array.from({ length: 9 }, (_, j) => ({
    name:
      j === 0
        ? n
        : ["", "小城", "沿途", "北方", "夏日", "午後", "晴天", "彼岸", "旧时"][
            j
          ] +
          ["", "°", "丶", "の", "~"][(i + j) % 5] +
          [
            "树",
            "风",
            "明信片",
            "半朵云",
            "阿杰",
            "剪影",
            "叶子",
            "骑手",
            "小鱼",
            "阿亮",
            "小七",
            "月光",
            "孤岛",
            "三月",
            "飞鸟",
            "泡泡",
            "豆子",
            "青石",
            "木头",
            "无名",
          ][i],
    g: !j && i === 1 ? 4 : 1 + ((i + j) % 10),
  })),
);
const list = computed(() =>
  q.value
    ? contacts
        .map((x) => x.name)
        .concat(rooms)
        .filter((x) => match(q.value, x))
    : group.value === 12
      ? rooms
      : group.value
        ? contacts.filter((x) => x.g === group.value).map((x) => x.name)
        : ["海风", "K.", "小卷", "路人甲"],
);
const date = ref(""),
  all = ref(false),
  field = ref<HTMLInputElement>();
const archive = computed(() =>
  logs.filter((l) => all.value || l.who === who.value),
);
const dates = computed(() => [...new Set(archive.value.map((l) => l.date))]);
const results = computed(() =>
  archive.value.filter(
    (l) =>
      (!date.value || l.date === date.value) &&
      match(
        filter.value,
        l.body.replaceAll("黄票", "黄票 黄色车票"),
        l.who,
        l.date,
        l.attachment ? get(l.attachment)?.name || "" : "",
      ),
  ),
);
function choose(n: string) {
  who.value = n;
  all.value = !n;
  date.value = "";
  filter.value = "";
  tab.value = 0;
}
function locate(n: string, d: string) {
  choose(n);
  date.value = d;
}
defineExpose({ focus: () => field.value?.focus() });
</script>
<template>
  <div class="qq">
    <aside>
      <b>阿航　[离线]</b>
      <p>下一站，湖西路。</p>
      <button class="std" @click="choose('')">消息管理器</button>
      <input placeholder="查找联系人" v-model="q" />
      <div v-for="(g, i) in groups">
        <button
          @click="
            group = i;
            q = '';
          "
        >
          {{ group === i ? "▾" : "▸" }} {{ g }}</button
        ><template v-if="group === i"
          ><button
            v-for="n in list"
            class="person"
            :class="{ chosen: n === who }"
            @click="choose(n)"
          >
            ◉　{{ n }}
          </button></template
        >
      </div>
    </aside>
    <section v-if="who || all">
      <b>{{ who || "消息管理器 · 全部联系人" }}</b>
      <p>
        <button
          v-for="(n, i) in all ? ['消息记录'] : ['消息记录', '资料', '文件']"
          class="std"
          @click="tab = i"
        >
          {{ n }}
        </button>
      </p>
      <template v-if="tab === 0"
        ><div class="query">
          <input ref="field" placeholder="查找本地消息" v-model="filter" />
          <select v-model="date" aria-label="消息日期">
            <option value="">全部日期</option>
            <option v-for="d in dates">{{ d }}</option>
          </select>
        </div>
        <p v-if="!results.length">本机没有匹配的消息。</p>
        <article v-for="r in results" :key="r.who + r.date">
          <header>
            <button v-if="all" class="link" @click="locate(r.who, r.date)">
              {{ r.who }}</button
            >　{{ r.date }}
          </header>
          <pre>{{ r.body }}</pre>
          <button class="link" v-if="r.attachment" @click="open(r.attachment)">
            ▧ {{ get(r.attachment)?.name }}
          </button>
        </article>
        <button
          v-if="!all"
          class="std"
          @click="show('当前处于离线状态，无法发送消息。')"
        >
          发送
        </button></template
      >
      <template v-else-if="tab === 1"
        ><p>
          {{
            rooms.includes(who)
              ? "群公告：周末见。　群成员：阿航、海风、北极星…"
              : "吉林 长春　·　离线"
          }}
        </p>
        <button class="link" @click="open('web', 'space')">
          阿航的空间缓存
        </button></template
      >
      <button
        v-else-if="who === '小卷' || who === '长春摄影交流'"
        class="link"
        @click="open('print')"
      >
        湖西路.jpg
      </button>
      <p v-else>未保留附件</p>
    </section>
    <section v-else>消息管理器<br />请选择联系人或群聊。</section>
  </div>
</template>
<style scoped>
.qq {
  display: flex;
  height: 100%;
  background: linear-gradient(#59c3f8, #e6f7ff 36%);
  color: #154466;
}
.qq aside {
  width: 34%;
  padding: 10px;
  overflow: auto;
}
.qq aside button {
  display: block;
  padding: 5px;
  text-align: left;
  width: 100%;
}
.qq input {
  max-width: 100%;
}
.qq aside button:hover {
  background: #fff8;
}
.qq .person {
  padding-left: 16px;
  background: #effaff;
}
.qq section {
  flex: 1;
  overflow: auto;
  padding: 15px;
  background: #ffffffbd;
}
pre {
  line-height: 2;
}

.qq .person.chosen {
  background: #c3e8ff;
}
.query {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.query input {
  min-width: 80px;
  flex: 1;
}
.query select {
  font: inherit;
  border: 1px solid #98b4cc;
}
article {
  padding: 12px 0;
  border-bottom: 1px dotted #a6c8df;
}
.qq article header {
  height: auto;
  font-size: 12px;
  color: #557c9c;
}
article pre {
  margin: 5px 0;
  color: #172a39;
}
@media (max-width: 640px) {
  .qq section {
    padding: 7px;
  }
  .qq aside {
    padding: 5px;
  }
  .qq .std {
    min-height: 32px;
    padding: 4px 6px;
  }
}
</style>
