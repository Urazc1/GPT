<script setup lang="ts">
import {onUnmounted,ref,shallowRef,watch} from 'vue'
import Avatar from './Avatar.vue'

const props=defineProps<{current?:string}>()
const avatar=defineModel<number>({required:true})
const canvas=ref<HTMLCanvasElement>(),input=ref<HTMLInputElement>()
const photo=shallowRef<ImageBitmap>()
const original=ref(props.current),loading=ref(false),error=ref(''),zoom=ref(1)
let x=0,y=0,disposed=false
let drag:{id:number,x:number,y:number}|undefined
onUnmounted(()=>{disposed=true;photo.value?.close()})

function draw(){
 const img=photo.value
 if(!img||!canvas.value)return
 const side=Math.min(img.width,img.height)/zoom.value
 x=Math.max(0,Math.min(img.width-side,x-side/2))+side/2
 y=Math.max(0,Math.min(img.height-side,y-side/2))+side/2
 const ctx=canvas.value.getContext('2d')!
 ctx.clearRect(0,0,240,240)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,x-side/2,y-side/2,side,side,0,0,240,240)
}
watch(zoom,draw)
function center(){
 if(!photo.value)return
 zoom.value=1
 x=photo.value.width/2;y=photo.value.height/2
 draw()
}
function move(dx:number,dy:number){
 const img=photo.value
 if(!img||!canvas.value)return
 const scale=Math.min(img.width,img.height)/zoom.value/canvas.value.clientWidth
 x-=dx*scale;y-=dy*scale
 draw()
}
function start(e:PointerEvent){
 if(e.button!==0)return
 canvas.value!.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY}
}
function pan(e:PointerEvent){
 if(drag?.id!==e.pointerId)return
 move(e.clientX-drag.x,e.clientY-drag.y)
 drag.x=e.clientX;drag.y=e.clientY
}
async function upload(){
 const file=input.value?.files?.[0]
 if(!file)return
 input.value!.value=''
 error.value=''
 if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)){error.value='请选择 JPG、PNG、WebP 或 GIF 图片';return}
 if(file.size>5*1024*1024){error.value='图片过大，请选择 5 MB 以内的图片';return}
 loading.value=true
 try{
  const img=await createImageBitmap(file)
  if(disposed){img.close();return}
  photo.value?.close()
  photo.value=img
  center()
 }catch{error.value='图片无法读取，请重新选择'}
 finally{loading.value=false}
}
function preset(index:number){
 photo.value?.close()
 photo.value=undefined
 original.value=undefined
 avatar.value=index
 error.value=''
}
function portrait(){
 if(photo.value)return canvas.value!.toDataURL('image/png')
 return original.value?undefined:null
}
defineExpose({portrait,loading})
</script>
<template>
<div class="portraitEdit">
 <canvas v-show="photo" ref="canvas" width="240" height="240" tabindex="0" aria-label="头像裁剪，拖动或按方向键调整位置"
  @pointerdown="start" @pointermove="pan" @lostpointercapture="drag=undefined"
  @keydown.left.prevent="move(-4,0)" @keydown.right.prevent="move(4,0)" @keydown.up.prevent="move(0,-4)" @keydown.down.prevent="move(0,4)"></canvas>
 <template v-if="!photo"><img class="avatar" v-if="original" :src="original" alt="当前头像"><Avatar v-else :n="avatar"/></template>
 <div class="portraitTools">
  <input ref="input" type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" aria-label="选择头像文件" @change="upload">
  <button type="button" :disabled="loading" @click="input?.click()">{{loading?'读取中…':'上传头像'}}</button>
  <a v-if="photo" @click="center">重新居中</a>
  <template v-if="photo">
   <div>拖动图片调整位置</div>
   <div>缩小 <input type="range" aria-label="头像缩放" min="1" max="4" step="0.05" v-model.number="zoom"> 放大</div>
  </template>
  <template v-else><div>支持 JPG、PNG、WebP、GIF</div><div>限 5 MB，动图取第一帧</div></template>
  <div class="red" role="alert" v-if="error">{{error}}</div>
 </div>
</div>
<strong>系统头像</strong>
<div class="choices"><button type="button" v-for="i in 12" :key="i" :aria-label="'系统头像 '+i" :disabled="loading" :class="{chosen:!photo&&!original&&avatar===i-1}" @click="preset(i-1)"><Avatar :n="i-1"/></button></div>
</template>
<style>
.portraitEdit{min-height:142px;margin-bottom:12px;padding-bottom:12px;border-bottom:1px dotted #aec5d6}
.portraitEdit .avatar,.portraitEdit canvas{float:left;margin:1px 0 0;width:128px;height:128px;border:4px solid white;outline:1px solid #abc2d6}
.portraitEdit canvas{touch-action:none;cursor:move}
.portraitEdit canvas:focus{outline:1px dotted #215b87}
.portraitTools{margin-left:144px;padding-top:9px;line-height:22px}
.portraitTools button{font-weight:bold;margin:0 10px 7px 0}
.portraitTools input[type=range]{width:116px;vertical-align:middle;box-shadow:none;padding:0}
</style>
