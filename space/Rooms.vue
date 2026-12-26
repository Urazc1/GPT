<script setup>
import {ref,computed,watch} from 'vue'
import Replies from './Replies.vue'
import Portrait from './Portrait.vue'
const p=defineProps(['page','detail','owner','items','photos','href','stamp','src','slug','room','matchesText'])
defineEmits(['open'])
const list=ref(true),asc=ref(false),month=ref(''),query=ref(''),all=ref(false),num=ref(1)
const rows=computed(()=>p.items(p.page))
const months=computed(()=>[...new Set(rows.value.map(x=>x.stamp.slice(0,7)))])
const filtered=computed(()=>{
 const data=rows.value.filter(x=>x.stamp.startsWith(month.value)&&p.matchesText(x,query.value))
 return asc.value?data.reverse():data
})
const show=computed(()=>filtered.value.slice(10*num.value-10,num.value*10))
const adjacent=n=>rows.value[rows.value.indexOf(p.detail)+n]
const pictures=computed(()=>{
 const files=p.photos(p.detail?.id).slice().sort((a,b)=>b.stamp.localeCompare(a.stamp))
 return asc.value?files.reverse():files
})
function reset(m=''){month.value=m;query.value='';location.hash=p.href(p.page)}
function leaveDetail(){if(p.detail)location.hash=p.href(p.page)}
watch([month,query,asc],()=>num.value=1)
watch(()=>p.detail,x=>{if(x)all.value=false})
</script>
<template>
<div class="qpage">
<div class="qtabs">
<template v-if="page==='album'"><a :class="{on:!all}" :href="href(page)" @click="all=false">相册</a><a :class="{on:all}" :href="href(page)" @click="all=true">照片</a><span class="right">{{rows.length}} 个相册　|　{{photos().length}} 张照片</span></template>
<template v-else><a class="on" :href="href(page)" @click="reset()">{{page==='say'?'我的说说':'我的日志'}}</a><a :href="href(page==='blog'?'say':'blog')">{{page==='blog'?'心情记录':'我的日志'}}</a><a :href="href('album')">相册</a><span class="right"><a :href="href('home')">返回主页</a></span></template>
</div>
<section v-if="page==='album'" class="photoPage">
<div class="qtools"><span class="right"><a @click="asc=!asc">按时间 {{asc?'↑':'↓'}}</a>　|　<a @click="list=!list">{{list?'列表模式':'缩略图模式'}}</a></span>
<a @click="all=false" :href="href('album')">全部相册</a>　<span v-if="detail">≫　{{detail.title}}（{{pictures.length}} 张）</span><span v-else-if="all">≫　全部照片</span></div>
<div v-if="detail" class="albumInfo"><b>{{detail.title}}</b>　{{stamp(detail)}}<p>{{detail.body}}</p></div>
<div class="shelf" :class="{lines:!list}">
<template v-if="!detail&&!all">
<a class="thumbnail" v-for="x in filtered" :href="href('album',x)"><div><img v-if="photos(x.id).length" :src="src(photos(x.id)[0])"><span v-else>暂无照片</span><em>{{photos(x.id).length}}</em></div><b>{{x.title}}</b><small>{{stamp(x)}}　创建</small></a>
<p v-if="!rows.length">暂无相册。</p>
</template>
<template v-else><a class="thumbnail" v-for="f in pictures" @click="$emit('open',f)"><div><img :src="src(f)" :alt="f.title"></div><b>{{f.title}}</b><small>{{stamp(f)}}</small></a><p v-if="!pictures.length">暂无照片。</p></template>
</div></section>
<div v-else class="qbody">
<main>
<section class="stream">
<div class="qtools"><template v-if="detail"><a :href="href(page)">« 返回列表</a><span class="right"><a v-if="adjacent(-1)" :href="href(page,adjacent(-1))">上一篇</a>　<a v-if="adjacent(1)" :href="href(page,adjacent(1))">下一篇</a></span></template>
<template v-else><span class="right"><a v-if="page==='blog'" @click="list=!list">切换到{{list?'摘要':'列表'}}　|　</a><a @click="asc=!asc">发表时间 {{asc?'↑':'↓'}}</a></span>
<b>{{month||'全部'}}{{page==='say'?'说说':'日志'}} ({{filtered.length}})</b></template></div>
<article v-if="detail&&page==='blog'"><h2>{{detail.title}}</h2><small>{{owner.name}}　|　{{stamp(detail)}}　个人日记</small><p>{{detail.body}}</p><Replies :key="detail.id" :entry="detail" :slug="slug" :link="href(page,detail)"/></article>
<template v-else-if="page==='say'">
<div class="say" v-for="x in detail?[detail]:show" :key="x.id"><Portrait :p="owner"/><div><a :href="href('profile')">{{owner.name}}</a>：{{x.body}}<Replies :room="room" :entry="x" :slug="slug" :link="href(page,x)"/></div></div>
</template>
<div v-else-if="list" class="journal"><div v-for="x in show"><small class="right">{{stamp(x)}}　▤</small><a :href="href(page,x)">◇　{{x.title}}</a></div></div>
<template v-else><div class="blog" v-for="x in show" :key="x.id"><a :href="href(page,x)">{{x.title}}</a><p>{{x.body.slice(0,180)}}</p><a :href="href(page,x)">查看全文 »</a><Replies compact :entry="x" :slug="slug" :link="href(page,x)"/></div></template>
<p v-if="!detail&&!show.length">暂无相关内容。</p>
<div v-if="!detail&&filtered.length>10" class="paging"><a v-for="n in Math.ceil(filtered.length/10)" @click="num=n" :class="{chosen:n===num}">{{n}}</a></div>
</section></main>
<aside>
<section><h3>{{page==='blog'?'日志搜索':'搜索说说'}}</h3><form class="qfind" @submit.prevent="leaveDetail"><input placeholder="输入关键词" v-model="query" @input="leaveDetail"><button>搜索</button></form></section>
<section><h3>{{page==='blog'?'日志分类':'说说分类'}}</h3><a class="archive" @click="reset()">全部{{page==='blog'?'日志':'说说'}} ({{rows.length}})</a><a class="archive" @click="reset()">{{page==='blog'?'个人日记':'心情记录'}} ({{rows.length}})</a></section>
<section><h3>按月归档</h3><a class="archive" :class="{chosen:m===month}" v-for="m in months" @click="reset(m)">{{m.replace('-',' 年 ')}} 月 ({{rows.filter(x=>x.stamp.startsWith(m)).length}})</a></section>
</aside></div></div>
</template>
