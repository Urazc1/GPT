<script setup lang="ts">
import { ref, computed, reactive, nextTick, watch } from "vue";
import { sites, shell, legacy } from "./catalog/profile";
import { parseSearch } from "./catalog/sites";
import { act, state, get, visible } from "./session";
import { observe } from "./story/runtime";
import LegacyWeb from "./LegacyWeb.vue";
import Hao123 from "./Hao123.vue";

const props = defineProps<{
  history: string[];
  initial?: string;
  navigation?: number;
}>();
const emit = defineEmits(["open", "external"]);
function tab(id = "home") {
  return {
    path: [id],
    pos: 0,
    scroll: [0],
    draft: "",
    channel: "网页",
    expanded: "",
  };
}
const tabs = reactive([tab(props.initial)]),
  i = ref(0),
  current = computed(() => tabs[i.value]),
  id = computed(() => current.value.path[current.value.pos]);
const q = ref(""),
  address = ref(""),
  paper = ref<HTMLElement>(),
  search = ref<HTMLInputElement>(),
  home = ref<InstanceType<typeof Hao123>>();
const titles: Record<string, string> = {
  home: "hao123网址之家 - 网址导航",

  history: "历史记录",
  downloads: "下载内容",
  star: "收藏夹",
};
const page = (s: string) => sites.pageById.get(s);
const article = computed(() => page(id.value));
const favorites = computed(() => [
  ...new Set([...shell.favorites, ...state.favorites]),
]);
const marks = computed(() =>
  legacy ? shell.favorites.slice(0, 1).concat("space") : favorites.value,
);
function favorite() {
  state.favorites = state.favorites.includes(id.value)
    ? state.favorites.filter((x) => x !== id.value)
    : [id.value, ...state.favorites];
}
const request = computed(() => parseSearch(id.value));
function runSearch(term: string, channel = "网页") {
  const value = term.trim();
  if (!value) return search.value?.focus();
  go(channel === "网页" ? "s:" + value : "scope:" + channel + ":" + value);
}
function name(s: string) {
  if (s.startsWith("offline:")) return s.slice(8) + " - 无法显示此页";
  if (legacy && s === "live") return "宽街社区 · 当前版";
  return (
    (Object.hasOwn(titles, s) && titles[s]) ||
    page(s)?.title ||
    (parseSearch(s) ? parseSearch(s)!.term + "_百度搜索" : "此页已不可访问")
  );
}
function sync() {
  q.value = request.value?.term || "";
  address.value = sites.address(id.value);
  nextTick(() => {
    if (paper.value)
      paper.value.scrollTop = current.value.scroll[current.value.pos] || 0;
  });
}
function save() {
  current.value.scroll[current.value.pos] = paper.value?.scrollTop || 0;
}
function go(s: string) {
  tools.value = false;
  save();
  const a = current.value;
  a.path.splice(++a.pos, Infinity, s);
  a.scroll.splice(a.pos, Infinity, 0);
  record(s);
  sync();
}
function record(s: string) {
  if (page(s)) void observe(s);
  if (
    page(s) ||
    (legacy && s === "live") ||
    s.startsWith("offline:") ||
    parseSearch(s)
  ) {
    props.history.unshift(s);
    props.history.splice(40);
  }
}
function back(n: number) {
  save();
  current.value.pos += n;
  sync();
}
function select(n: number) {
  save();
  i.value = n;
  sync();
}
function close(n: number) {
  save();
  if (n < i.value) i.value--;
  tabs.splice(n, 1);
  if (!tabs.length) tabs.push(tab());
  i.value = Math.min(i.value, tabs.length - 1);
  sync();
}
function submit(s: string) {
  go(sites.resolve(s));
}
const results = computed(() =>
  request.value ? sites.search(request.value.term, request.value.channel) : [],
);
record(id.value);
sync();
const bar = ref<HTMLInputElement>(),
  tools = ref(false);
function newTab() {
  tabs.push(tab());
  select(tabs.length - 1);
  nextTick(() => bar.value?.focus());
}
watch(
  () => props.navigation,
  () => {
    const s = props.initial;
    if (s && id.value !== s) {
      tabs.push(tab(s));
      record(s);
      select(tabs.length - 1);
    }
  },
);
defineExpose({
  go,
  reload: sync,
  focus: () => (home.value || search.value || bar.value)?.focus(),
});
</script>
<template>
  <div class="browser">
    <div class="bar">
      <button
        class="nav prev"
        title="后退"
        :disabled="!current.pos"
        @click="back(-1)"
      >
        <svg viewBox="0 0 20 20"><path d="M10 2 1 10 10 18V13H19V7H10Z" /></svg>
      </button>
      <button
        class="nav next"
        title="前进"
        :disabled="current.pos === current.path.length - 1"
        @click="back(1)"
      >
        <svg viewBox="0 0 20 20"><path d="M10 2 1 10 10 18V13H19V7H10Z" /></svg>
      </button>
      <div class="url">
        <img src="./assets/ie16.ico" alt="" width="16" />
        <input
          ref="bar"
          v-model="address"
          spellcheck="false"
          @contextmenu.stop
          aria-label="模拟地址栏"
          @focus="($event.target as HTMLInputElement).select()"
          @keydown.enter="submit(address)"
        />
        <button title="搜索" @click="submit(address)">
          <svg viewBox="0 0 16 16">
            <circle
              cx="9.5"
              cy="6"
              r="4"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            />
            <path d="M6 8 1 13 3 15 8 10Z" />
          </svg>
        </button>
        <button title="刷新 (F5)" @click="sync">
          <svg viewBox="0 0 16 16">
            <path d="M14 7V1L12 3a6 6 0 1 0 2 6h-2a4 4 0 1 1-1.4-4.6L8 7Z" />
          </svg>
        </button>
      </div>
      <div class="tabs">
        <div v-for="(a, n) in tabs" :class="{ chosen: n === i }">
          <button :title="name(a.path[a.pos])" @click="select(n)">
            {{ name(a.path[a.pos]) }}
          </button>
          <button title="关闭选项卡" @click="close(n)">×</button>
        </div>
        <button class="newtab" title="新建选项卡" @click="newTab"></button>
      </div>
      <div
        class="actions"
        @focusout="
          !($event.currentTarget as HTMLElement).contains(
            $event.relatedTarget as Node,
          ) && (tools = false)
        "
      >
        <button title="主页" @click="go('home')">
          <svg viewBox="0 0 20 20">
            <path d="M0 10 10 1 14 5V2H17V8L20 10H17V18H12V12H8V18H3V10Z" />
          </svg>
        </button>
        <button title="查看收藏夹" @click="go('star')">
          <svg viewBox="0 0 20 20">
            <path
              d="M10 0 13 7 20 7 14.5 12 16 19 10 15 4 19 5.5 12 0 7 7 7Z"
            />
          </svg>
        </button>
        <button title="工具" @click="tools = !tools">
          <svg viewBox="0 0 20 20">
            <circle
              cx="10"
              cy="10"
              r="5.8"
              fill="none"
              stroke="currentColor"
              stroke-width="4"
            />
            <circle
              cx="10"
              cy="10"
              r="8"
              fill="none"
              stroke="currentColor"
              stroke-width="3.7"
              stroke-dasharray="3 3.283"
            />
          </svg>
        </button>
        <div v-if="tools" class="toolmenu" @keydown.esc.stop="tools = false">
          <button @click="go('downloads')">查看下载</button
          ><button @click="go('history')">历史记录</button
          ><button
            @click="
              newTab();
              tools = false;
            "
          >
            新建选项卡
          </button>
        </div>
      </div>
    </div>
    <div class="marks">
      <button title="收藏夹" @click="go('star')"><span>★</span> 收藏夹</button>
      <button v-for="r in marks" @click="go(r)">
        {{ legacy ? name(r).split(" · ")[0] : name(r) }}
      </button>
      <button v-if="!legacy && article" @click="favorite">
        {{ favorites.includes(id) ? "取消收藏" : "添加到收藏夹" }}
      </button>
      <button @click="go('history')">历史记录</button
      ><button @click="go('downloads')">查看下载</button>
    </div>
    <div class="paper" :class="{ homepage: id === 'home' }" ref="paper">
      <Hao123
        v-if="id === 'home'"
        ref="home"
        v-model:query="current.draft"
        v-model:channel="current.channel"
        v-model:expanded="current.expanded"
        @go="go"
        @search="runSearch"
      />
      <div v-else-if="id.startsWith('offline:')" class="offline">
        <h2>Internet Explorer 无法显示该网页</h2>
        <p>当前处于脱机状态，未保存“{{ id.slice(8) }}”的网页副本。</p>
        <button v-if="current.pos" class="link" @click="back(-1)">
          返回上一页</button
        >　<button class="link" @click="go('home')">
          打开 hao123 网址之家
        </button>
      </div>
      <template v-else-if="request">
        <form @submit.prevent="runSearch(q, request.channel)">
          <button type="button" title="返回网址之家" @click="go('home')">
            <img src="./assets/baidu.gif" alt="百度" />
          </button>
          <input
            ref="search"
            v-model="q"
            placeholder="搜索模拟网页和旧页快照"
          />
          <button class="std">百度一下</button>
        </form>
        <p v-if="request.channel !== '网页'">
          百度{{ request.channel }}　<button
            class="link"
            @click="runSearch(request.term)"
          >
            搜索全部网页
          </button>
        </p>
        <p>模拟网页与旧页快照　共 {{ results.length }} 条结果</p>
        <p v-if="!results.length">
          没有找到相关网页。请更换关键词，或在计算机中查找文件。
        </p>
        <article v-for="r in results">
          <button class="link" @click="go(r.id)">{{ r.title }}</button><br />{{
            r.summary
          }}<br /><small>{{ r.date }}　百度快照</small>
        </article>
      </template>
      <LegacyWeb
        v-else-if="legacy && ['cache', 'live'].includes(id)"
        :id="id"
        @go="go"
        @external="emit('external')"
      />
      <template v-else-if="['history', 'star', 'downloads'].includes(id)">
        <h3>{{ name(id) }}</h3>
        <template v-if="id === 'downloads'">
          <button class="link" @click="emit('open', shell.downloads)">
            打开下载文件夹
          </button>
          <p v-for="d in state.downloads">
            <button
              class="link"
              :disabled="!visible(d.id)"
              @click="emit('open', d.id)"
            >
              {{ get(d.id)?.name || "文件不可用" }}
            </button>
            <br /><small
              >{{ name(d.source) }}　{{
                new Date(d.received).toLocaleString()
              }}</small
            >
          </p>
          <p v-if="!legacy && !state.downloads.length">尚无下载记录。</p>
        </template>
        <template v-if="id !== 'downloads' || legacy">
          <p
            v-for="r in id === 'history'
              ? [...history, ...shell.favorites]
              : favorites"
          >
            <button class="link" @click="go(r)">{{ name(r) }}</button>
          </p>
          <p
            v-if="
              id === 'history'
                ? !history.length && !shell.favorites.length
                : !favorites.length
            "
          >
            暂无记录。
          </p>
        </template></template
      >
      <template v-else-if="article">
        <div v-if="article.template === 'snapshot'" class="strip">
          网页快照　保存于 {{ article.date }}
        </div>
        <h3>{{ article.title }}</h3>
        <small>{{ article.date }}　历史缓存</small>
        <p v-for="b in article.blocks">
          <template v-if="b.kind === 'paragraph'">{{ b.text }}</template>
          <button v-else class="link" @click="act(b.actionId, id, go)">
            {{ b.label }}
          </button>
        </p>
      </template>
      <p v-else>此页已不可访问。</p>
    </div>
  </div>
</template>
<style scoped>
.browser {
  height: 100%;
  display: flex;
  flex-direction: column;
  container-type: inline-size;
  color: #111;
}
.bar,
.tabs,
.tabs > div,
.url,
.actions,
form {
  display: flex;
  align-items: center;
}
.bar {
  padding: 2px 2px 0;
  gap: 3px;
  user-select: none;
  font-size: 12px;
}
.bar svg {
  display: block;
  fill: currentColor;
  width: 16px;
  height: 16px;
}
.nav {
  border-radius: 50%;
  width: 33px;
  height: 33px;
  flex: none;
  background: linear-gradient(#49a2ef, #0065be 55%, #0988e0);
  border: 1px solid #015080;
  box-shadow:
    inset 0 1px 1px #fffd,
    0 1px 1px #fff9;
  color: white;
  padding: 5px;
  position: relative;
  z-index: 1;
}
.nav:disabled {
  opacity: 1;
  background: linear-gradient(#b3d4ef, #4e97d8);
  border-color: #477ca0;
}
.nav:not(:disabled):hover {
  filter: brightness(1.17);
}
.prev svg {
  width: 21px;
  height: 21px;
}
.next {
  width: 25px;
  height: 25px;
  padding: 4px;
  transform: rotate(180deg);
}
.next svg {
  width: 15px;
  height: 15px;
}
.url {
  flex: 0 1 42%;
  min-width: 98px;
  height: 25px;
  background: #fff;
  border: 1px solid #788b9e;
  box-shadow: 0 1px #fff8;
  padding: 0 2px;
  gap: 2px;
}
.url:focus-within {
  border-color: #3187bd;
}
.url input {
  min-width: 0;
  flex: 1;
  border: none;
  outline: none;
  padding: 2px;
}
.url button,
.actions > button {
  color: #526378;
  padding: 2px;
}
.url button:hover,
.actions > button:hover {
  color: #0081cd;
  background: #c4e6fc;
}
.actions {
  gap: 3px;
  position: relative;
}
.actions > button {
  color: #1a4262;
  filter: drop-shadow(0 1px 0 #fff);
}
.toolmenu {
  position: absolute;
  top: 100%;
  right: 0;
  background: #f4f4f4;
  border: 1px solid gray;
  box-shadow: 2px 3px 6px #0005;
  z-index: 3;
  padding: 2px;
}
.toolmenu button {
  display: block;
  width: 154px;
  text-align: left;
  padding: 5px 24px;
}
.tabs {
  align-self: flex-end;
  flex: 1;
  overflow: auto;
  scrollbar-width: thin;
  padding-top: 1px;
}
.tabs > div,
.newtab {
  max-width: 191px;
  flex: 1;
  min-width: 74px;
  height: 27px;
  background: #d5e5f196;
  border: 1px solid #7792a8;
  box-shadow: inset 0 1px #fffc;
  border-radius: 3px 3px 0 0;
  margin-right: 1px;
  border-bottom: 0;
}
.tabs .chosen {
  background: linear-gradient(white, #edf3f7);
}
.tabs button:first-child {
  text-align: left;
  flex: 1;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  position: relative;
  padding-left: 24px;
}
.url img {
  width: 16px;
  height: 16px;
  object-fit: contain;
}
.tabs button:first-child:before {
  content: "";
  position: absolute;
  left: 5px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  background: url("./assets/ie16.ico") center/contain no-repeat;
}
.tabs button:last-child:hover {
  background: #c43b1b;
  color: white;
}
.newtab {
  min-width: 25px;
  flex: 0 0 25px;
}
.newtab:hover {
  background: #ebf8ff;
}
.marks {
  background: linear-gradient(#f8fafc, #e5ebf1 55%, #dde6ef);
  border: 1px solid #9aaaba;
  padding: 2px 4px;
  user-select: none;
  font-size: 12px;
  white-space: nowrap;
  overflow: auto;
}
.marks span {
  color: #ffbc24;
  text-shadow: 0 1px #ad7020;
}
.marks button:first-child {
  border-right: 1px solid #b2bdc5;
  margin-right: 4px;
}
.marks button:hover,
.toolmenu button:hover {
  background: #daefff;
  box-shadow: inset 0 0 0 1px #9cc8e5;
}
@container (max-width:580px) {
  .bar {
    flex-wrap: wrap;
  }
  .url {
    flex: 1;
  }
  .tabs {
    order: 4;
    flex: 1 0 100%;
  }
  .marks button {
    padding: 3px;
  }
}
form input {
  flex: 1;
  min-width: 40px;
  font-size: 14px;
  padding: 5px;
}
.paper {
  background: white;
  border: 1px solid #768693;
  border-top: none;
  padding: 3%;
  flex: 1;
  overflow: auto;
  line-height: 1.85;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.paper.homepage {
  padding: 0;
  overflow-wrap: normal;
}
.offline {
  max-width: 560px;
  margin: 5% auto;
}
.offline h2 {
  color: #154b81;
  font-size: 20px;
  font-weight: 400;
  border-bottom: 1px solid #ddd;
}
form {
  padding: 8px 0;
  max-width: 680px;
}
form img {
  width: clamp(70px, 15cqw, 117px);
  display: block;
}
form input {
  height: 32px;
}
form .std {
  white-space: nowrap;
}
.strip {
  background: #fff6cf;
  padding: 7px;
}
.paper article {
  border-bottom: 1px solid #bbcfe4;
  padding: 12px;
  background: #f6faff;
  margin: 8px 0;
}
.missing,
.thumb {
  padding: 12px;
  background: #eee;
  color: #666;
}
.thumb {
  background: #f4e8c6;
  color: #634924;
}
.paper small {
  color: #357556;
}
</style>
