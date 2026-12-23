<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,watch} from 'vue'
import './refresh-event.css'

const props=defineProps<{member:string,saved:number,version:number}>()
const emit=defineEmits<{reload:[]}>()
const baseKey='kj:refresh:1:'+(props.member?'user:'+props.member:'guest')
const key=baseKey+(props.version?':'+props.version:'')
const done=7
const answers=['确认','亼卌','取消']
function read(){
 try{
  const stored=localStorage.getItem(key)
  const n=Number(stored)
  if(Number.isInteger(n)&&n>=0&&n<=done)return n
  const pending=JSON.parse(stored||'{}')
  if(answers.includes(pending?.choice))return done
 }catch{}
 return 0
}
const step=ref(Math.max(read(),props.saved))
const panel=ref<HTMLDialogElement>()
const active=computed(()=>step.value>0&&step.value<done)
const offset=computed(()=>[0,1,2,4,8,10,8,0][step.value])
const full=computed(()=>step.value===5||step.value===6)

// Keep an unacknowledged answer across reloads. A new version never reads the
// previous round, even if a tab resumes after the administrator reset it.
let synced=props.saved
function remember(value:number,choice?:string){
 step.value=Math.max(value,step.value,read())
 try{
  if(step.value===done&&synced<done&&!choice)return
  localStorage.setItem(key,choice?JSON.stringify({choice}):String(step.value))
 }catch{}
}
async function sync(choice?:string){
 if(step.value<=synced)return
 if(step.value===done&&!choice){
  try{choice=JSON.parse(localStorage.getItem(key)||'{}')?.choice}catch{}
 }
 try{
  const response=await fetch('/api/refresh-progress',{method:'POST',keepalive:true,
   headers:{'Content-Type':'application/json'},body:JSON.stringify({member:props.member,version:props.version,
    step:step.value,choice,legacy:step.value===done&&!choice})})
  if(response.status===409||response.status===401){emit('reload');return}
  if(!response.ok)return
  const data=await response.json()
  synced=Math.max(synced,data.step)
  if(synced>=step.value)remember(synced)
 }catch{ /* Retry the saved step on reconnect or the next homepage visit. */ }
}
function retry(){sync()}
function advance(choice?:string){
 remember(Math.min(done,step.value+1),choice)
 sync(choice)
}
function fromStorage(event:StorageEvent){
 if(event.key==='kj:refresh:reset'){emit('reload');return}
 if(event.key===key&&read()>step.value)step.value=read()
}
watch(()=>props.saved,value=>{
 synced=Math.max(synced,value)
 if(value>step.value)remember(value)
})
function renderStage(){
 document.getElementById('app')?.classList.toggle('kjInterference',active.value)
 document.documentElement.classList.toggle('kjLocked',full.value)
 document.documentElement.classList.toggle('kjTracking',step.value===5)
 if(full.value){
  if(!panel.value?.open)panel.value?.showModal()
  panel.value?.querySelector('button')?.focus({preventScroll:true})
 }else panel.value?.close()
}
onMounted(()=>{
 if(props.version){
  try{localStorage.removeItem(props.version===1?baseKey:baseKey+':'+(props.version-1))}catch{}
 }
 if(step.value)remember(step.value)
 renderStage()
 sync()
 window.addEventListener('storage',fromStorage)
 window.addEventListener('online',retry)
})
watch(step,renderStage,{flush:'post'})
onBeforeUnmount(()=>{
 window.removeEventListener('storage',fromStorage)
 window.removeEventListener('online',retry)
 panel.value?.close()
 document.documentElement.classList.remove('kjLocked','kjTracking')
 document.getElementById('app')?.classList.remove('kjInterference')
})

// Fixed, cumulative scan-line damage. Redrawing the page preserves the pattern.
const damage=computed(()=>{
 const count=[0,4,11,23,41,64,64,0][step.value]
 let seed=913
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 return Array.from({length:count},(_,i)=>{
  const level=i<4?1:i<11?2:i<23?3:i<41?4:5
  const w=2+random()*level*6
  const h=i%3===0?0.2+random()*level*1.4:0.1+random()*level*.34
  const dx=level*2
  return {left:(3+random()*94-w/2)+'%',top:(random()*98)+'%',width:w+'%',height:h+'%',
   boxShadow:dx+'px 1px #0cbdcc, -'+dx+'px -1px #bc174a, '+Math.round(w/3)+'vw '+(h+.4)+'vh 0 -1px #07080a'}
 })
})
</script>

<template>
<Teleport to="body">
 <template v-if="active">
  <svg width="0" height="0" aria-hidden="true" style="position:absolute">
   <defs>
    <filter id="kjSplit" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
     <feColorMatrix in="SourceGraphic" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/>
     <feOffset :dx="-offset" result="red"/>
     <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/>
     <feOffset :dx="offset" result="cyan"/>
     <feBlend in="red" in2="cyan" mode="screen"/>
    </filter>
   </defs>
  </svg>
  <div class="kjDamage" aria-hidden="true" :class="{severe:step>=3}">
   <i v-for="(rect,i) in damage" :key="i" :style="rect"></i>
  </div>
 </template>
 <button v-if="step<5" type="button" class="kjRefresh" :class="'kjStep'+step" @click="advance()">刷新</button>
 <dialog v-if="full" ref="panel" class="kjTakeover" :aria-label="step===5?'刷新':'是否刷新'" @cancel.prevent>
  <button v-if="step===5" class="kjCover" type="button" aria-label="刷新" @click="advance()">
   <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
    <defs>
     <filter id="kjTape" x="-3%" width="106%" y="-3%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency=".006 .78" numOctaves="2" seed="12" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.1" xChannelSelector="R" yChannelSelector="G"/>
     </filter>
    </defs>
    <text filter="url(#kjTape)" x="100" y="86" text-anchor="middle" font-size="100" textLength="200" lengthAdjust="spacingAndGlyphs">刷新</text>
   </svg>
   <span class="kjSnow" aria-hidden="true"></span>
  </button>
  <div v-else class="kjQuestion">
   <div class="kjBox">
    <div class="kjCaption">宽街社区</div>
    <div class="kjPrompt"><span aria-hidden="true">?</span>是否刷新</div>
    <div class="kjAnswers">
     <button type="button" v-for="answer in answers" :key="answer" @click="advance(answer)">{{answer}}</button>
    </div>
   </div>
  </div>
 </dialog>
</Teleport>
</template>
