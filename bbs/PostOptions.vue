<script setup lang="ts">
import {ref} from 'vue'
import {type Options,type Group,size} from './forum'
const p=defineProps<{options:Options,groups:Group[],reply?:boolean}>()
const error=ref('')
function add(e:Event){
 const el=e.target as HTMLInputElement
 const list=[...p.options.files,...Array.from(el.files||[])]
 error.value=''
 if(list.length+p.options.keep.length>6)error.value='每帖最多 6 个文件'
 else if(list.some(x=>x.size>20*1048576||!x.size)||list.reduce((n,x)=>n+x.size,0)>40*1048576)error.value='文件不能为空，单个上限 20 MB，单次合计上限 40 MB'
 else p.options.files=list
 el.value=''
}
</script>
<template>
<div class="filetools">
<div class="uploader"><b>上传附件</b>　<label>图片<input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" @change="add"></label>
<label>音乐<input type="file" multiple accept=".mp3,.wav,.ogg,.flac,.m4a" @change="add"></label>
<label>普通附件<input type="file" multiple @change="add"></label>　<small>每帖 6 个，单个 20 MB，单次 40 MB</small></div>
<div v-if="error" class="red">{{error}}</div>
<div class="fileline" v-for="(f,i) in options.keep"><a class="right" @click="options.keep.splice(i,1)">移除</a>已上传　{{f.name}}　{{size(f.size)}}</div>
<div class="fileline" v-for="(f,i) in options.files"><a class="right" @click="options.files.splice(i,1)">取消</a>待上传　{{f.name}}　{{size(f.size)}}</div>
<div class="acl"><b>查看权限</b>　<label><input type="radio" :checked="!options.audience.length" @click="options.audience=[]">{{reply?'跟随主题':'公开'}}</label>
<label v-for="g in groups"><input type="checkbox" v-model="options.audience" :value="g.id">{{g.name}}</label>
<small>多选时满足任一组即可{{reply?'，仍受主题限制':''}}</small></div>
</div></template>
