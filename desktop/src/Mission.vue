<script setup lang="ts">
import { ref } from "vue";
import { story, contentVersion } from "./catalog/profile";
import { snapshot, sendAnswers, requestId } from "./story/runtime";
import { get, open, state } from "./session";
const emit = defineEmits(["close"]);
const view = ref("desk"),
  feedback = ref(""),
  busy = ref(false),
  completion = ref<number>();
async function submit() {
  if (busy.value || !snapshot.value?.canSubmit) return;
  const answers = [...state.drafts];
  if (answers.some((s) => !s.trim() || s.length > 500)) {
    feedback.value = "请填写完整，每项不超过 500 字。";
    return;
  }
  const signature = JSON.stringify([contentVersion, ...answers]);
  if (!state.submission || state.unsaved !== signature) {
    state.submission = requestId();
    state.unsaved = signature;
  }
  busy.value = true;
  feedback.value = "";
  try {
    const reply = await sendAnswers(answers, state.submission);
    if (!reply) return;
    if (["BE", "NE", "CE", "HE"].includes(reply.result)) {
      view.value = reply.result;
      completion.value = reply.completion;
      state.submission = state.unsaved = "";
    } else if (reply.result === "invalid" || reply.result === "closed") {
      feedback.value =
        reply.result === "closed"
          ? "暂时无法提交。"
          : "无法识别，请检查填写格式。";
      state.submission = state.unsaved = "";
    } else feedback.value = "结果待核验。请稍后重试。";
  } catch {
    feedback.value = "连接中断，草稿已保留。请重试。";
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div v-if="story" class="mission">
    <div class="banner">
      <strong>{{
        view === "report" ? "调查报告" : get("mission")?.name
      }}</strong>
      <span>校园传闻调查　/　{{ story.date.replaceAll("-", ".") }}</span>
    </div>
    <main v-if="view === 'desk'">
      <h2>{{ story.task }}</h2>
      <section v-for="(issue, i) in story.issues" :key="issue.fileId">
        <b>0{{ i + 1 }}</b>
        <div>
          <h3>{{ issue.title }}</h3>
          <p>{{ issue.prompt }}</p>
        </div>
        <nav>
          <button class="link" @click="open(issue.fileId)">
            {{ get(issue.fileId)?.name }}</button
          ><button class="link" @click="open('web', issue.pageId)">
            相关网页
          </button>
        </nav>
      </section>
    </main>
    <main v-else-if="view === 'report'">
      <label v-for="(issue, i) in story.issues"
        >0{{ i + 1 }}　{{ issue.prompt }}
        <textarea
          v-model="state.drafts[i]"
          maxlength="500"
          :disabled="busy"
          rows="2"
        />
      </label>
    </main>
    <main v-else class="ending">
      <strong>{{ view }}</strong>
      <template v-if="view === 'NE'"
        ><h2>调查结束</h2>
        <p>
          整体完成度　{{ completion ?? "未满"
          }}{{ completion == null ? "" : "%" }}
        </p>
        <tt>返回信号异常</tt></template
      >
      <h2 v-else-if="view === 'BE'">副本失败</h2>
      <h2 v-else-if="view === 'HE'">调查完成</h2>
      <h2 v-else>副本异常</h2>
    </main>
    <footer v-if="view === 'desk'">
      <button class="link" @click="open('notepad')">打开记事本</button>
      <button
        class="std"
        :disabled="!snapshot?.canSubmit"
        @click="view = 'report'"
      >
        {{ snapshot?.canSubmit ? "填写调查报告" : "暂未开放提交" }}
      </button>
    </footer>
    <footer v-else-if="view === 'report'">
      <button class="link" :disabled="busy" @click="view = 'desk'">
        返回调查
      </button>
      <span role="status">{{ feedback || "草稿自动保存" }}</span>
      <button
        class="std"
        :disabled="busy || !snapshot?.canSubmit"
        @click="submit"
      >
        {{ busy ? "提交中…" : "提交报告" }}
      </button>
    </footer>
    <footer v-else>
      <button class="std" @click="emit('close')">返回桌面</button>
    </footer>
  </div>
</template>
<style scoped>
.mission {
  display: flex;
  flex-direction: column;
  background: white;
  height: 100%;
  overflow: hidden;
  color: #173853;
  container-type: inline-size;
}
.banner,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 22px;
}
.banner {
  background: linear-gradient(105deg, #093662, #206697 75%, #3886ac);
  color: #c9eafd;
  border-bottom: 2px solid #95cced;
}
strong {
  font:
    21px "Microsoft YaHei",
    sans-serif;
  color: white;
}
main {
  overflow: auto;
  flex: 1;
  padding: 0 24px 12px;
}
h2 {
  font-size: 17px;
  font-weight: 400;
  margin: 18px 0;
  color: #07529b;
}
section {
  display: grid;
  grid-template-columns: 40px 1fr auto;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid #d5e3f0;
  gap: 10px;
  line-height: 1.65;
}
b {
  font: italic 23px Georgia;
  color: #6292b2;
  text-align: center;
}
h3,
p {
  margin: 0;
}
h3 {
  font-size: 14px;
  font-weight: 500;
}
p {
  color: #596d7c;
}
nav {
  display: grid;
  justify-items: end;
  gap: 4px;
}
footer {
  background: linear-gradient(#f7fafc, #e6eef6);
  border-top: 1px solid #bdcde0;
  padding: 10px 22px;
}
label {
  display: block;
  margin: 12px 0;
}
textarea {
  display: block;
  resize: vertical;
  width: 100%;
  margin-top: 5px;
  font-size: 14px;
}
.ending {
  text-align: center;
  padding-top: 10%;
  background: linear-gradient(white, #eef7fb);
}
.ending strong {
  color: #285880;
  font-size: 56px;
}
tt {
  display: block;
  margin: 22px;
  color: #855225;
}
@container (max-width:530px) {
  main {
    padding: 0 12px;
  }
  section {
    grid-template-columns: 28px auto;
  }
  nav {
    grid-column: 2;
    display: flex;
    gap: 16px;
  }
  .banner,
  footer {
    padding: 9px;
  }
  .banner span {
    max-width: 110px;
  }
  strong {
    font-size: 19px;
  }
}
</style>
