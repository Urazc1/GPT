<script setup>
import {ref,onBeforeUnmount} from 'vue'
const props=defineProps({song:String,slug:String,url:String})
const playing=ref(false),player=ref(),failed=ref(false)
let ctx,timer
function stop(){clearInterval(timer);ctx?.close();ctx=null;playing.value=false}
async function toggle(){
 if(player.value){
  failed.value=false
  if(!player.value.paused){player.value.pause();return}
  try{await player.value.play()}catch{failed.value=true}
  return
 }
 if(playing.value){stop();return}
 ctx=new AudioContext();playing.value=true
 const notes=props.slug==='lin'?[64,67,62,69,71,67,64,62,60,64,67,71,69,67,62,59]:[60,64,67,72,69,67,64,67,62,65,69,74,72,69,65,62]
 let step=0
 function pluck(){
  const t=ctx.currentTime
  for(const octave of step%4===0?[0,-12]:[0]){
   const gain=ctx.createGain(),o=ctx.createOscillator()
   o.type='triangle';o.frequency.value=440*2**((notes[step%16]+octave-69)/12)
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.075,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+1.9)
   o.connect(gain);gain.connect(ctx.destination);o.start(t);o.stop(t+2)
  }
  step++
 }
 pluck();timer=setInterval(pluck,props.slug==='lin'?370:300)
}
defineExpose({playing,toggle})
onBeforeUnmount(stop)
</script>
<template><div class="player"><audio v-if="url" :src="url" ref="player" preload="none" loop @play="playing=true" @pause="playing=false" @error="failed=true"></audio><button @click="toggle" :title="playing?'暂停':'播放背景音乐'">{{playing?'Ⅱ':'▶'}}</button><span>{{failed?'音乐暂时无法播放':song}}</span><i v-for="n in 8" :style="{height:(n*7%12+4)+'px',animationDelay:(n*0.07)+'s'}" :class="{play:playing}"></i></div></template>
