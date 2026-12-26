<script setup>
import {ref} from 'vue'
const p=defineProps({entry:Object,room:Object,slug:String,link:String,compact:Boolean})
const name=uid=>p.room.people.find(person=>person.uid===uid)?.name||'好友'
const space=uid=>p.room.other.find(person=>person.uid===uid)?.slug
const key='vis:'+p.slug+':'+p.entry.id
const open=ref(false),text=ref(''),notice=ref('')
const state=ref(JSON.parse(sessionStorage.getItem(key)||'{"comments":[],"liked":false,"views":0}'))
function save(){sessionStorage.setItem(key,JSON.stringify(state.value))}
if(!p.compact&&p.entry.kind==='blog'){state.value.views++;save()}
function post(){
 if(!text.value.trim())return
 state.value.comments.push(text.value.trim());text.value='';save()
}
async function copy(){
 const url=new URL(p.link,location.href).href
 try{await navigator.clipboard.writeText(url);notice.value='链接已复制'}catch{notice.value=url}
}
</script>
<template>
<div class="responses">
<span class="right"><a @click="state.liked=!state.liked;save()">{{state.liked?'取消赞':'赞'}}</a>　|　<a @click="open=!open">评论({{(entry.replies?.length||0)+state.comments.length}})</a>　|　<a @click="copy">分享</a></span>
{{entry.stamp.slice(0,16).replace('T',' ')}}　{{entry.kind==='blog'?'阅读('+state.views+')':'来自网页'}}
<small v-if="notice">{{notice}}</small>
<div v-if="!compact||open" class="thread">
<div class="oldReply" v-for="c in entry.replies" :key="c.stamp"><a v-if="space(c.author)" :href="'#'+space(c.author)">{{name(c.author)}}</a><b v-else>{{name(c.author)}}</b>：{{c.body}}<time :datetime="c.stamp" :title="c.stamp.replace('T',' ')">{{c.stamp.slice(5,16).replace('T',' ')}}</time></div>
<div v-for="c in state.comments"><b>访客：</b>{{c}}</div>
<form @submit.prevent="post"><input v-model="text" @focus="open=true" maxlength="300" placeholder="我也说一句…"><template v-if="open"> <button>发表</button>　仅本次浏览可见</template></form>
</div></div>
</template>

<style scoped>
.oldReply time{margin-left:10px;color:var(--muted,#738291);font-size:11px;white-space:nowrap}
.oldReply+form{margin-top:7px}
</style>
