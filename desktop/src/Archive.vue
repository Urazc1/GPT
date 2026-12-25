<script setup lang="ts">
import { ref } from "vue";
import { create, open, get, entries, show } from "./session";
const password = ref(""),
  dir = ref("docs"),
  dialog = ref(false),
  busy = ref(false);
function extract() {
  if (busy.value) return;
  if (password.value !== "20130716") {
    password.value = "";
    return show("密码不正确。请查看压缩包注释。");
  }
  busy.value = true;
  setTimeout(() => {
    const existing = entries.value.find(
      (x) => x.parent === dir.value && x.name === "冲印记录.txt" && !x.trash,
    );
    if (existing) open(existing.id);
    else
      create(
        dir.value,
        false,
        "冲印记录.txt",
        "湖西路，两份。小卷要洗第一张。",
      );
    busy.value = false;
    password.value = "";
    dialog.value = false;
  }, 500);
}
</script>
<template>
  <div class="archive">
    <div class="toolbar">
      <button @click="dialog = true">📂 解压到…</button
      ><button @click="dialog = true">查看</button
      ><button
        @click="show('压缩文件校验完成。共 1 个文件，无错误。', 'WinRAR', true)"
      >
        测试
      </button>
    </div>
    <p>冲印备份.rar　-　RAR 压缩文件</p>
    <table>
      <thead>
        <tr>
          <th>名称</th>
          <th>大小</th>
          <th>修改时间</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <button class="link" @click="dialog = true">冲印记录.txt *</button>
          </td>
          <td>38 B</td>
          <td>2013-07-22</td>
        </tr>
      </tbody>
    </table>
    <p>注释　{{ get("backup")?.body }}</p>
    <form v-if="dialog" @submit.prevent="extract">
      <label
        >解压到
        <select v-model="dir" :disabled="busy">
          <option v-for="k in ['docs', 'desk', 'old']" :value="k">
            {{ get(k)?.name }}
          </option>
        </select></label
      >
      <label
        >密码
        <input
          autofocus
          autocomplete="off"
          type="password"
          v-model="password"
          aria-label="压缩包密码"
      /></label>
      <button class="std" :disabled="busy">
        {{ busy ? "正在解压…" : "确定解压" }}
      </button>
      <button
        type="button"
        class="std"
        :disabled="busy"
        @click="dialog = false"
      >
        取消
      </button>
    </form>
  </div>
</template>
<style scoped>
p,
form {
  margin: 10px;
}
table {
  border-collapse: collapse;
  width: 100%;
  text-align: left;
}
th,
td {
  padding: 5px;
  border: 1px solid #d7e0ec;
}
th,
form {
  background: #edf3fa;
}
form {
  padding: 9px;
}
label {
  display: block;
  margin-bottom: 8px;
}
input {
  max-width: 70%;
}
</style>
