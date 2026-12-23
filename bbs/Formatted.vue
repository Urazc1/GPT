<script setup lang="ts">
import {parse,faces} from './format'
import Face from './Face.vue'
defineProps<{text:string,depth?:number}>()
</script>
<template><template v-for="part in parse(text,depth)"><template v-if="typeof part==='string'">{{part}}</template><Face v-else-if="part.n!==undefined" :n="part.n" :title="faces[part.n]"/><component v-else :is="part.tag" :class="{red:part.tag==='span'}"><Formatted :text="part.content" :depth="(depth||0)+1"/></component></template></template>
