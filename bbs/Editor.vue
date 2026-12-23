<script setup lang="ts">
import {nextTick,ref} from 'vue'
import FacePicker from './FacePicker.vue'
import Formatted from './Formatted.vue'
const value=defineModel<string>({required:true})
const emit=defineEmits(['send'])
const el=ref<HTMLTextAreaElement>(),preview=ref(false),wide=ref(false)
function insert(before:string,after=''){
 const t=el.value!,a=t.selectionStart,b=t.selectionEnd
 const next=value.value.slice(0,a)+before+value.value.slice(a,b)+after+value.value.slice(b)
 if(next.length>3000)return
 value.value=next
 nextTick(()=>{t.focus();t.setSelectionRange(a+before.length,b+before.length)})
}
function focus(){nextTick(()=>{el.value?.focus();el.value?.scrollIntoView({block:'center'})})}
defineExpose({focus})
</script>
<template><div class="composer">
<div class="tools"><a class="right" @click="preview=!preview">{{preview?'返回编辑':'预览'}}</a>
<button v-for="(tag,i) in ['b','i','u','color','quote']" type="button" :disabled="preview" :title="['加粗','斜体','下划线','红色文字','引用'][i]" @click="insert('['+tag+']','[/'+tag+']')">{{['B','I','U','A','❞ 引用'][i]}}</button></div>
<div v-show="!preview" class="composearea" :class="{largePalette:wide}"><textarea ref="el" v-model="value" maxlength="3000" placeholder="请输入正文" @keydown.ctrl.enter.prevent="emit('send')"></textarea><FacePicker class="palette" @resize="wide=$event" @pick="insert($event)"/></div>
<div class="content preview" v-if="preview"><Formatted :text="value"/></div>
</div></template>
