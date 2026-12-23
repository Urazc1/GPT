<script setup lang="ts">
import {parse,faces,stickerUrl} from './format'
import Face from './Face.vue'
defineProps<{text:string,depth?:number}>()
</script>
<template><template v-for="part in parse(text,depth)"><template v-if="typeof part==='string'">{{part}}</template><img v-else-if="part.icon" class="face tuzki" :src="stickerUrl(part.icon)" :alt="part.code" :title="'兔斯基 '+part.code"><Face v-else-if="part.n!==undefined" :n="part.n" :title="faces[part.n]"/><a v-else-if="part.href" :href="part.href" target="_blank" rel="noopener noreferrer">{{part.href}}</a><code v-else-if="part.tag==='code'">{{part.content}}</code><component v-else :is="part.tag" :class="{red:part.tag==='span'}"><Formatted :text="part.content" :depth="(depth||0)+1"/></component></template></template>
