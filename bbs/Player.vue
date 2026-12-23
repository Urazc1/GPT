<script setup lang="ts">
import {ref} from 'vue'
defineProps<{src:string,name:string}>()
const audio=ref<HTMLAudioElement>()
const playing=ref(false),position=ref(0),duration=ref(0),volume=ref(70),failed=ref(false)
function clock(time:number){
 const n=Math.floor(Number.isFinite(time)?time:0)
 return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
async function toggle(){
 const a=audio.value!
 if(!a.paused){a.pause();return}
 try{a.volume=volume.value/100;await a.play()}catch{failed.value=true}
}
function stop(){
 audio.value!.pause()
 audio.value!.currentTime=0
}
function metadata(){
 const n=audio.value!.duration
 duration.value=Number.isFinite(n)?n:0
}
</script>
<template>
<div class="music">
<audio ref="audio" :src="src" preload="metadata" @loadedmetadata="metadata" @durationchange="metadata" @play="playing=true" @pause="playing=false" @timeupdate="position=audio!.currentTime" @error="failed=true"></audio>
<div class="playerhead"><span class="right">KJ PLAYER　1.0</span>♫　{{name}}</div>
<div class="lcd"><span class="right">{{clock(position)}} / {{clock(duration)}}</span><span v-if="failed">无法播放，请下载后收听</span><template v-else><i v-for="i in 18" :style="{height:(playing?3+(i*7+Math.floor(position*5))%13:3+i%3)+'px'}"></i>　{{playing?'正在播放':'立体声'}}</template></div>
<div class="transport"><button type="button" @click="toggle" :title="playing?'暂停':'播放'">{{playing?'Ⅱ':'▶'}}</button><button type="button" @click="stop" title="停止">■</button>
<input aria-label="播放进度" type="range" :max="duration" min="0" step="0.01" :value="position" @input="audio!.currentTime=Number(($event.target as HTMLInputElement).value)">
音量 <input aria-label="音量" type="range" min="0" max="100" v-model.number="volume" @input="audio!.volume=Number(($event.target as HTMLInputElement).value)/100"></div>
</div></template>
