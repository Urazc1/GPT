<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {date,request} from './forum'
type Entry={id:number|null,name:string|null,uid:number|null,step:number|null,version:number|null,choice:string|null,chosenAt:string|null,here:number}
const props=defineProps<{reload:()=>Promise<void>}>()
const rows=ref<Entry[]>([]),busy=ref(false),error=ref(''),message=ref(''),query=ref(''),filter=ref('全部')
const stages=['未开始','第 1 次','第 2 次','第 3 次','第 4 次','第 5 次 · 全屏','第 6 次 · 待选择','已完成']
const label=(row:Entry)=>row.name||'游客 #'+row.id
const visible=computed(()=>rows.value.filter(row=>
 (label(row)+' '+(row.uid||'')).toLowerCase().includes(query.value.trim().toLowerCase())&&
 (filter.value==='全部'||(filter.value==='已完成'?row.step===7:filter.value==='进行中'?!!row.step&&row.step<7:!row.step))))
async function load(reset?:Entry){
 if(busy.value)return
 busy.value=true
 message.value=error.value=''
 try{
  if(reset){
   const r=await request('admin/refresh/reset',{id:reset.id,version:reset.version})
   if(!r.ok){
    error.value=(await r.json()).error
    if(r.status===403)await props.reload()
    return
   }
   message.value='已重置「'+label(reset)+'」的进度，返回首页即可重新测试。'
   try{localStorage.setItem('kj:refresh:reset',Date.now().toString())}catch{}
   await props.reload()
  }
  const response=await fetch('/api/admin/refresh')
  if(!response.ok){
   error.value=(await response.json()).error
   if(response.status===403)await props.reload()
   return
  }
  rows.value=await response.json()
 }catch{error.value='连接失败，请更新列表确认。'}finally{busy.value=false}
}
onMounted(()=>load())
</script>
<template>
<div class="eventAdmin">
 <div class="eventTools">
  <a class="right" href="#home">返回首页测试 »</a>
  <input v-model="query" placeholder="用户名、UID 或游客编号" type="search">
  <select v-model="filter" aria-label="筛选进度"><option>全部</option><option>未开始</option><option>进行中</option><option>已完成</option></select>
  <button :disabled="busy" @click="load()">更新列表</button>　共 {{visible.length}} 条
 </div>
 <p>重置只清空本轮进度，保留上次选择和时间。游客按浏览器区分，触发事件后显示。</p>
 <div v-if="error||message" role="status" class="receipt" :class="{red:!!error}">{{error||message}}</div>
 <table>
  <thead><tr><th>用户</th><th>本轮进度</th><th>最后选择</th><th>选择时间（北京时间）</th><th>操作</th></tr></thead>
  <tbody>
   <tr v-for="row in visible" :key="row.name?'m'+row.uid:'g'+row.id">
    <td><b>{{label(row)}}</b> <small v-if="row.uid">UID {{row.uid}}</small> <em v-if="row.here">{{row.name?'当前账号':'本机游客'}}</em></td>
    <td>{{stages[row.step||0]}}</td>
    <td><strong v-if="row.choice">{{row.choice}}</strong><span v-else>{{row.step===7?'旧版未记录':'—'}}</span></td>
    <td>{{row.chosenAt?date({stamp:row.chosenAt}):'—'}}</td>
    <td><button :disabled="busy||!row.step" @click="load(row)">重置进度</button></td>
   </tr>
  </tbody>
 </table>
 <p v-if="!visible.length&&!busy">没有符合条件的用户。</p>
</div>
</template>
<style>
.eventAdmin{padding:18px}
.eventTools input{width:205px;margin-right:5px}
.eventTools select{margin-right:6px}
.eventAdmin p{margin:10px 0;color:#677e90}
.eventAdmin td,.eventAdmin th{padding:8px 6px;text-align:center;width:16%}
.eventAdmin td:first-child,.eventAdmin th:first-child{width:31%;text-align:left}
.eventAdmin td:nth-child(4),.eventAdmin th:nth-child(4){width:21%}
.eventAdmin small{color:#73869a}
.eventAdmin em{font-style:normal;color:#478330}
.eventAdmin strong{color:#155691}
.eventAdmin tr:hover td{background:#f2f9ff}
.eventAdmin button:disabled{opacity:.5;cursor:default}
</style>
