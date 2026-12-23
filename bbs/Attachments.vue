<script setup lang="ts">
import Player from './Player.vue'
import {type Post,size,date} from './forum'
defineProps<{post:Post}>()
const path=(id:string)=>'/api/file/'+id
</script>
<template><div v-if="post.files.length" class="attachments">
<div class="attached" v-for="f in post.files" :key="f.id">
<a v-if="f.mime.startsWith('image/')" :href="path(f.id)" target="_blank" rel="noopener"><img class="attachedImage" :src="path(f.id)" :alt="f.name" loading="lazy"></a>
<Player v-if="f.mime.startsWith('audio/')" :name="f.name" :src="path(f.id)"/>
<div class="download"><a class="right" :href="path(f.id)+'?download=1'" download @click="f.downloads++">下载附件</a>
<i :class="{sound:f.mime.startsWith('audio/')}">{{f.name.split('.').pop()?.slice(0,4).toUpperCase()}}</i>
<a :href="path(f.id)+'?download=1'" download @click="f.downloads++">{{f.name}}</a>　({{size(f.size)}})
<div>{{date(post)}} 上传　　下载次数：{{f.downloads}}</div></div>
</div></div></template>
