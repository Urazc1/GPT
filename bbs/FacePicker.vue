<script setup lang="ts">
import {ref,computed} from 'vue'
import {faces,tuzki,stickerUrl} from './format'
import Face from './Face.vue'
const emit=defineEmits<{pick:[code:string],resize:[wide:boolean]}>()
const rabbit=ref(false),page=ref(1),hover=ref(0)
const pages=Math.ceil(tuzki.length/40)
const ids=computed(()=>tuzki.slice((page.value-1)*40,page.value*40))
function switchPack(next:boolean){
 rabbit.value=next
 hover.value=0
 emit('resize',next)
}
function pick(code:string){hover.value=0;emit('pick',code)}
</script>
<template>
<div class="facePicker" :class="{rabbits:rabbit}" @mouseleave="hover=0">
<div class="packTabs">
<button type="button" :aria-pressed="!rabbit" @click="switchPack(false)">默认表情</button>
<button type="button" :aria-pressed="rabbit" @click="switchPack(true)">兔斯基</button>
</div>
<div v-if="!rabbit" class="baseFaces"><button v-for="(face,n) in faces" :key="face" type="button" :title="face" @click="pick('['+face+']')"><Face :n="n"/></button></div>
<template v-else>
<div class="rabbitGrid" @mouseleave="hover=0">
<button v-for="(icon,i) in ids" :key="icon" type="button" :aria-label="'兔斯基 '+(40*(page-1)+i+1)" @mouseenter="hover=icon" @focus="hover=icon" @blur="hover=0" @click="pick('{:7_'+(423+40*(page-1)+i)+':}')"><img :src="stickerUrl(icon)" alt=""></button>
</div>
<div class="packPages"><button type="button" @click="page=page===1?pages:page-1">上页</button> {{page}}/{{pages}} <button type="button" @click="page=page===pages?1:page+1">下页</button></div>
<div v-if="hover" class="faceZoom"><img :src="stickerUrl(hover)" alt="兔斯基预览"></div>
</template>
</div>
</template>
