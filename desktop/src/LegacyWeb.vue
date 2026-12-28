<script setup lang="ts">
defineProps<{ id: string }>();
const emit = defineEmits(["external", "go"]);
function go(id: string) {
  emit("go", id);
}
</script>
<template>
  <template v-if="['cache', 'live'].includes(id)">
    <div class="strip">
      {{
        id === "cache"
          ? "旧页快照 · 保存于 2013-08-22"
          : "当前版 · 已恢复部分旧附件"
      }}　<button class="link" @click="go(id === 'cache' ? 'live' : 'cache')">
        {{ id === "cache" ? "访问当前页面" : "返回旧快照" }}
      </button>
    </div>
    <h3>宽街社区 › 民间奇闻 › 放学路上听来的事</h3>
    <article>
      <b>白桦糖</b>　楼主　2011-11-06 19:32
      <p>
        走到第二根电线竿，有个小孩在后头说「等我一下」。我们那会儿都说千万别回头。今天翻出来一张图，有人也见过吗？
      </p>
      <div v-if="id === 'cache'" class="missing">
        ×　附件 001.jpg　原图失效，未能缓存
      </div>
      <div v-else class="thumb">
        ▧　001.jpg · 已恢复缩略图<br />纸面一角有一对很大的耳朵，旁边的字只剩一半。
      </div>
    </article>
    <article>
      <b>航拍不是航拍</b>　2 楼　2011-11-07 12:35
      <p>
        我也听过，好像说的是放学别回头？我同桌他哥说他们学校也有这事儿，哪个学校我就不知道了。
      </p>
      <small v-if="id === 'live'"
        >个人签名 · 老图重拍的系列放小红书了，搜照片右下角的名字。<br /><button
          class="link"
          @click="emit('external')"
        >
          测试工具 · 模拟站外搜索
        </button></small
      >
    </article></template
  >
</template>
<style scoped>
.strip {
  background: #fff6cf;
  padding: 7px;
}
article {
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
</style>
