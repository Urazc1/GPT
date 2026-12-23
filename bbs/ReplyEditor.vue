<script setup lang="ts">
import {nextTick,ref} from 'vue'
import FacePicker from './FacePicker.vue'
import {type Options,type Group} from './forum'
import PostOptions from './PostOptions.vue'
import Face from './Face.vue'
import Formatted from './Formatted.vue'
const props=defineProps<{options:Options,groups:Group[],short?:boolean}>()
const value=defineModel<string>({required:true})
const emit=defineEmits(['send'])
const field=ref<HTMLTextAreaElement>(),attachments=ref<HTMLDivElement>()
const panel=ref(''),advanced=ref(false),preview=ref(false)
function toggle(which:string){panel.value=panel.value===which?'':which}
function focus(){preview.value=false;nextTick(()=>field.value?.focus({preventScroll:true}))}
function insert(tag:string,literal=''){
 const el=field.value!
 const start=el.selectionStart,end=el.selectionEnd
 const open=tag?'['+tag+']':'',close=tag?'[/'+tag+']':''
 const text=literal||value.value.slice(start,end)
 const result=value.value.slice(0,start)+open+text+close+value.value.slice(end)
 if(result.length>(props.short?200:3000))return
 value.value=result
 panel.value=''
 focus()
 nextTick(()=>el.setSelectionRange(start+open.length+text.length,start+open.length+text.length))
}
function attach(image:boolean){
 panel.value='files'
 attachments.value?.querySelector<HTMLInputElement>(image?'input[accept^="image"]':'input[type=file]:not([accept])')?.click()
}
defineExpose({focus})
</script>
<template>
<div class="replyEditor" :class="{advanced,short}">
<div class="composer" :class="{choosing:panel==='faces'}">
<div class="tools">
<a v-if="!short" class="right" @click="advanced=!advanced;preview=false">{{advanced?'简洁模式':'高级模式'}}</a>
<a v-if="advanced" class="right" @click="preview=!preview">{{preview?'返回编辑':'预览'}}</a>
<button type="button" title="文字加粗" @click="insert('b')">B</button>
<button type="button" title="红色文字" class="inkBtn" @click="insert('color')">A</button>
<template v-if="!short">
<button type="button" title="插入图片" @click="attach(true)"><svg viewBox="0 0 18 15"><path fill="#bde4ff" stroke="#6583a4" d="M1 1h16v13H1z"/><path fill="#548747" d="M2 13l4-7 3 4 3-3 4 6z"/><circle cx="12" cy="4" r="2" fill="#fc3"/></svg></button>
<button type="button" title="添加链接，选中网址或在标签间输入完整网址" @click="insert('url')"><svg viewBox="0 0 18 15"><g stroke="#6892b0" stroke-width="2" fill="none"><rect x="1" y="4" width="10" height="5" rx="2"/><rect x="7" y="4" width="10" height="5" rx="2"/></g><path stroke="#39913d" stroke-width="2" d="M13 7v8m-4-4h8"/></svg></button>
<button type="button" title="引用" @click="insert('quote')">❝</button>
<button type="button" title="代码" @click="insert('code')">‹ ›</button>
<button type="button" title="表情" @click="toggle('faces')"><Face :n="1"/></button>
<button type="button" title="提及昵称" @click="insert('','@')">@</button>
<button type="button" title="上传附件" @click="attach(false)"><svg viewBox="0 0 18 16"><path d="M6 10l7-7c3-2 5 1 3 3L7 14c-4 3-8-2-5-5l8-8" fill="none" stroke="#6998b3" stroke-width="2"/></svg></button>
<template v-if="advanced"><button type="button" title="斜体" @click="insert('i')"><i>I</i></button><button type="button" title="下划线" @click="insert('u')"><u>U</u></button></template>
</template>
</div>
<FacePicker v-if="!short" v-show="panel==='faces'" class="smileBox" @pick="insert('',$event)" />
<textarea v-show="!preview" ref="field" v-model="value" :maxlength="short?200:3000" :aria-label="short?'点评内容':'回复内容'" @keydown.ctrl.enter.prevent="emit('send')" @focus="panel==='faces'&&(panel='')"></textarea>
<div v-if="preview" class="content preview"><Formatted :text="value"/></div>
</div>
<div ref="attachments" v-if="!short" v-show="advanced||panel==='files'||options.files.length||options.audience.length"><PostOptions :options="options" :groups="groups" reply/></div>
</div>
</template>
