<script setup>
import {ref,computed,watch} from 'vue'
import Portrait from './Portrait.vue'
import Rooms from './Rooms.vue'
import Replies from './Replies.vue'
import Music from './Music.vue'
import Admin from './Admin.vue'
const forum='http://'+location.hostname+':3100/'
const route=ref(location.hash.slice(1)||'lin')
const slug=computed(()=>route.value.split('/')[0]),page=computed(()=>route.value.split('/')[1]||'home'),id=computed(()=>route.value.split('/')[2])
const preview=new URLSearchParams(location.search).get('preview')==='1'?'?preview=1':''
const room=ref(),error=ref(''),answer=ref(''),message=ref(''),busy=ref(false),photo=ref(null)
const menu={home:'主页',blog:'日志',album:'相册',note:'留言板',say:'说说',profile:'个人档',music:'音乐'}
const classic=computed(()=>['night','green'].includes(config.value?.theme)&&config.value.period!==false)
const film=computed(()=>classic.value&&config.value.theme==='green')
const ink=computed(()=>classic.value&&!film.value)
const filter=ref(''),player=ref()
const panel=computed(()=>classic.value&&['blog','say','album'].includes(page.value))
const lookup=()=>{if(filter.value.trim())location.hash=href('search')}
const matchesText=(x,q)=>[x.title,x.body,...(x.replies||[]).map(c=>c.body)].some(t=>t.toLowerCase().includes(q.trim().toLowerCase()))
const matches=computed(()=>room.value.entries.filter(x=>matchesText(x,filter.value)))
watch(slug,()=>{filter.value=''})
const wall=computed(()=>classic.value?(film.value?'speed':'silhouette'):config.value.theme)
const levels=computed(()=>Math.max(1,Math.round(room.value.entries.length*1.6)))
const user=uid=>room.value?.people?.find(p=>p.uid===uid)
const owner=computed(()=>room.value?.owner||user(room.value?.uid))
const config=computed(()=>room.value?.config)
const items=kind=>room.value.entries.filter(e=>e.kind===kind)
const photos=album=>room.value.files.filter(f=>f.kind==='photo'&&(!album||f.owner===album))
const song=computed(()=>room.value?.files?.find(f=>f.kind==='song'))
const banner=computed(()=>room.value?.files?.find(f=>f.kind==='banner'))
const src=f=>'/api/space/'+slug.value+'/file/'+f.id+preview
const href=(kind,item)=>'#'+slug.value+'/'+kind+(item?'/'+item.id:'')
const stamp=x=>x.stamp.slice(0,16).replace('T',' ')
const detail=computed(()=>room.value?.entries?.find(x=>x.id===id.value&&x.kind===page.value))
const style=computed(()=>({'--panel':config.value.opacity/100,'--wall':'url("'+(banner.value?src(banner.value):'/space/'+wall.value+(classic.value?'.png':'.jpg'))+'")',...(config.value.accent?{'--ink':config.value.accent}:{})}))
const index=computed(()=>photo.value?photos(photo.value.owner).findIndex(x=>x.id===photo.value.id):-1)
function move(n){const list=photos(photo.value.owner);photo.value=list[(index.value+n+list.length)%list.length]}
window.onhashchange=()=>{route.value=location.hash.slice(1)||'lin';photo.value=null;window.scrollTo(0,0)}
window.onkeydown=e=>{if(!photo.value)return;if(e.key==='Escape')photo.value=null;else if(e.key==='ArrowLeft')move(-1);else if(e.key==='ArrowRight')move(1)}
let serial=0
async function load(){
 const seq=++serial
 room.value=null;message.value=error.value=answer.value=''
 if(slug.value==='admin'){document.title='空间管理';return}
 try{
 const r=await fetch('/api/space/'+encodeURIComponent(slug.value)+preview)
 const data=await r.json()
 if(seq!==serial)return
 if(!r.ok)throw Error(data.error)
 room.value=data;document.title=(data.config?.title||data.owner.name+'的空间')+' - 星笺空间'
 }catch(e){error.value=e.message}
}
watch(slug,load,{immediate:true})
async function enter(){
 if(busy.value)return
 busy.value=true
 try{
 const r=await fetch('/api/space/'+slug.value+'/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({answer:answer.value})})
 if(r.ok)await load()
 else message.value=(await r.json()).error
 }catch{message.value='暂时无法验证，请稍后重试'}finally{busy.value=false}
}
</script>
<template>
<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="mist" x2="0" y2="1"><stop stop-color="white" stop-opacity="0"/><stop offset=".7" stop-color="#ffd79b" stop-opacity=".88"/></linearGradient></defs></svg>
<div class="top" :class="{oldbar:classic}"><div class="wrap"><a class="brand" href="#lin"><b>★</b> 星笺空间 <em>iSpace</em></a><template v-if="classic"><a :href="href('home')">⌂　个人主页</a><a :href="href('album')">▣　相册</a><a v-for="p in room.other" :href="'#'+p.slug">♟　{{user(p.uid)?.name}} 的空间</a></template><template v-else><a href="#lin">冬天不冷</a><a href="#xu">追车的阿航</a></template><span class="right"><a :href="forum">宽街社区</a>　|　访客浏览</span><form v-if="classic" @submit.prevent="lookup" class="finder"><input v-model="filter" placeholder="搜索本空间" maxlength="40" required><button title="搜索">⌕</button></form></div></div>
<Admin v-if="slug==='admin'"/>
<div v-else-if="error" class="blank">{{error}}　<a href="#lin">返回空间</a></div>
<div v-else-if="!room" class="blank">正在打开空间…</div>
<div v-else-if="room.locked" class="gate">
<div class="cloud"></div><div class="lockbox">
<div class="locktitle"><b>★</b> {{owner.name}} 的空间</div>
<div class="lockinner"><div class="lockuser"><Portrait :p="owner"/><b>{{owner.name}}</b></div>
<div class="question"><h2><i class="lock"></i> 主人设置了访问权限</h2>
<form v-if="room.mode==='question'" @submit.prevent="enter">
<p>答对以下问题，即可进入该空间。</p>
<div><label>问题：</label>{{room.question}}</div>
<div><label for="answer">答案：</label><input id="answer" v-model="answer" maxlength="120" autocomplete="off" required></div>
<div class="indent"><button :disabled="busy">{{busy?'正在验证…':'提交答案'}}</button>　<span class="warn">{{message}}</span></div>
</form><p v-else>该空间暂时仅主人可见。</p></div></div>
<div class="lockfoot"><a :href="forum">返回宽街社区</a>　|　<a :href="slug==='lin'?'#xu':'#lin'">访问另一个空间</a></div></div>
<footer>星笺空间　·　长春音乐 ARG 虚构个人主页</footer></div>
<div v-else :class="['space',config.theme,{retro:classic,ink,racing:film,inside:page!=='home',gallery:page==='album',front:page==='home'}]" :style="style">
<div class="sky" :class="{custom:banner}"></div>
<div class="wrap shell">
<header><div class="caption"><h1>{{config.title}}</h1><span v-if="classic" class="badges"><b>◆</b> LV.{{levels}}</span>
<div class="address" v-if="classic">http://space.kuanjie.local/{{owner.uid}}　<span>◈</span></div>
<p>{{config.motto}}</p></div>
<div v-if="film&&!banner" class="speedtype"><em>NO.</em>54<small>ON THE ROAD</small></div>
<div v-if="ink&&!banner" class="fairy">「　单曲循环　」<small>Listen to the silence ...</small></div>
<Music ref="player" v-if="config.track" :key="slug" :song="config.track" :url="song?src(song):''" :slug="slug"/></header>
<nav><a v-for="(label,key) in menu" :class="{active:key===page}" :href="href(key)">{{label}}</a><details v-if="classic" class="more"><summary>更多 ▾</summary><a :href="href('search')">空间搜索</a><a v-for="p in room.other" :href="'#'+p.slug">好友空间</a></details></nav>
<Rooms v-if="panel" :key="slug+page" v-bind="{page,detail,owner,items,photos,href,stamp,src,slug,room,matchesText}" @open="photo=$event"/>
<div v-else class="columns" :class="{reverse:config.layout==='right'}">
<aside class="personal" v-if="!classic||page!=='blog'">
<section v-if="film" class="shortcuts"><h3>空间应用</h3><a v-for="(label,k,i) in menu" :href="href(k)"><i>{{['★','▤','▣','✉','✎','♟','♫'][i]}}</i>{{label}}<em v-if="items(k).length">{{items(k).length}}</em></a></section>
<section class="bioBox"><h3>个人资料</h3><div class="bio"><Portrait :p="owner"/><strong>{{owner.name}} <i>◆</i></strong><div v-if="classic" class="ranks"><span title="空间等级">☀ ☀ ☾ ★</span> <b>◆</b> <i>♣</i> <em>♫</em></div><small>吉林　长春</small><div class="profileStats" v-if="classic"><a v-for="k in ['say','blog','album']" :href="href(k)"><b>{{k==='album'?photos().length:items(k).length}}</b>{{k==='album'?'照片':menu[k]}}</a></div><p>{{config.intro}}</p><a :href="href('profile')">查看详细资料 »</a></div></section>
<section v-if="!classic||page!=='home'"><h3>空间统计</h3><div class="counts"><a v-for="key in ['say','blog','album','note']" :href="href(key)">{{menu[key]}} <b>{{items(key).length}}</b></a></div></section>
<template v-if="classic&&page==='home'"><section v-if="classic&&page==='home'&&config.track" class="musicWidget"><h3><a :href="href('music')">音乐盒 »</a>背景音乐</h3><div><i class="recordDisc" :class="{spinning:player?.playing}" @click="player?.toggle()"></i><a @click="player?.toggle()">{{config.track}}</a><small><a @click="player?.toggle()">{{player?.playing?'Ⅱ 暂停':'▶ 播放'}}</a>　♬</small></div></section><section><h3><a :href="href('album')">更多 »</a>我的相册</h3>
<a class="cover" v-for="x in items('album').slice(0,2)" :href="href('album',x)"><img v-if="photos(x.id).length" :src="src(photos(x.id)[0])">{{x.title}} ({{photos(x.id).length}})</a></section>
<section v-if="!film"><h3>最近照片</h3><div class="recent"><a v-for="f in photos().slice(0,6)" @click="photo=f"><img :src="src(f)" :alt="f.title"></a></div></section>
</template>
<section v-if="room.other.length"><h3>好友秀</h3><a class="friend" v-for="p in room.other" :href="'#'+p.slug"><Portrait :p="user(p.uid)"/>{{user(p.uid)?.name}}</a></section>
</aside>
<main :class="{wide:page!=='home'}">
<div v-if="film&&page==='home'&&photos().length" class="negatives"><a class="right" :href="href('album')">全部照片 »</a><b>PHOTO LIFE</b>　光影日记<div><a v-for="(f,i) in photos().slice(0,4)" @click="photo=f"><img :src="src(f)" :alt="f.title"><span>▲ {{String(i+1).padStart(2,'0')}}</span></a></div></div>
<div class="signature" v-if="ink&&page==='home'&&config.track"><span>♪</span>　{{config.track}}　<i>﹏﹏</i></div>
<section v-if="page==='search'"><h3>站内搜索</h3><article><form @submit.prevent="lookup"><input v-model="filter" placeholder="搜索说说、日志、相册或留言"> <button>搜 索</button></form><p v-if="!matches.length">没有找到相关内容。</p>
<div class="blog" v-for="x in matches"><a :href="href(x.kind,x)">[{{menu[x.kind]}}] {{x.title||x.body.slice(0,45)}}</a><small>{{stamp(x)}}</small></div></article></section>
<section v-if="page==='music'"><h3>音乐盒</h3><article v-if="config.track"><div class="recordDisc" :class="{spinning:player?.playing}"></div><h2>{{config.track}}</h2><p>{{owner.name}} 的背景音乐</p><button @click="player?.toggle()">{{player?.playing?'Ⅱ 暂停':'▶ 播放'}}</button></article><p v-else>主人没有设置背景音乐。</p></section>
<section v-if="page==='home'||page==='say'"><h3><a v-if="page==='home'" :href="href('say')">更多 »</a>我的说说</h3>
<div class="say" v-for="x in items('say').slice(0,page==='home'?2:undefined)" :key="x.id"><Portrait :p="owner"/><div><a :href="href('profile')">{{owner.name}}</a>：{{x.body}}<Replies :entry="x" :room="room" :slug="slug" :link="href('say',x)" :compact="page==='home'"/></div></div><p v-if="!items('say').length">暂时没有说说。</p></section>
<section class="logs" v-if="page==='home'||page==='blog'"><h3><a :href="href('blog')" v-if="page==='home'||detail">{{detail?'返回日志列表':'更多 »'}}</a>最新日志</h3>
<article v-if="detail"><h2>{{detail.title}}</h2><small>{{stamp(detail)}}　{{owner.name}}</small><p>{{detail.body}}</p></article>
<template v-else><div class="blog" v-for="x in items('blog').slice(0,page==='home'?3:undefined)"><small v-if="!classic" class="right">{{stamp(x).slice(0,10)}}</small><a :href="href('blog',x)">{{x.title}}</a><p>{{x.body.slice(0,74)}}{{x.body.length>74?'…':''}}</p><a :href="href('blog',x)">查看全文 »</a><Replies v-if="classic" :key="x.id" :entry="x" :slug="slug" :link="href('blog',x)" compact/></div><p v-if="!items('blog').length">还没有写日志。</p></template></section>
<section v-if="page==='album'"><h3><a v-if="detail" :href="href('album')">返回全部相册</a>{{detail?.title||'我的相册'}}</h3>
<article v-if="detail"><small>{{stamp(detail)}}　共 {{photos(detail.id).length}} 张</small><p>{{detail.body}}</p><a class="thumbnail" v-for="f in photos(detail.id)" @click="photo=f"><img :src="src(f)" :alt="f.title">{{f.title}}<small>{{stamp(f)}}</small></a></article>
<div v-else class="albums"><a v-for="x in items('album')" :href="href('album',x)" class="thumbnail"><img v-if="photos(x.id).length" :src="src(photos(x.id)[0])"><span v-else>暂无照片</span>{{x.title}} ({{photos(x.id).length}})<small>{{stamp(x)}}</small></a><p v-if="!items('album').length">暂无相册。</p></div></section>
<section v-if="page==='profile'"><h3>个人档</h3><article><h2>{{owner.name}}</h2><p>所在地：吉林 长春</p><p>个人说明：{{config.intro}}</p><p>空间寄语：{{config.motto}}</p></article></section>
<section v-if="page==='note'||page==='home'"><h3><a v-if="page==='home'" :href="href('note')">更多 »</a>留言板</h3>
<div class="say" v-for="x in items('note').slice(0,page==='home'?3:undefined)"><Portrait :p="user(x.author)"/><div><b>{{user(x.author)?.name}}</b>　<small class="right">{{stamp(x)}}</small><p>{{x.body}}</p></div></div><p v-if="!items('note').length">还没有留言。</p></section>
</main>
<aside v-if="!classic&&page==='home'" class="rail"><section v-if="classic&&page==='home'&&config.track" class="musicWidget"><h3><a :href="href('music')">音乐盒 »</a>背景音乐</h3><div><i class="recordDisc" :class="{spinning:player?.playing}" @click="player?.toggle()"></i><a @click="player?.toggle()">{{config.track}}</a><small><a @click="player?.toggle()">{{player?.playing?'Ⅱ 暂停':'▶ 播放'}}</a>　♬</small></div></section><section><h3><a :href="href('album')">更多 »</a>我的相册</h3>
<a class="cover" v-for="x in items('album').slice(0,2)" :href="href('album',x)"><img v-if="photos(x.id).length" :src="src(photos(x.id)[0])">{{x.title}} ({{photos(x.id).length}})</a></section>
<section v-if="!film"><h3>最近照片</h3><div class="recent"><a v-for="f in photos().slice(0,6)" @click="photo=f"><img :src="src(f)" :alt="f.title"></a></div></section>
<section><h3>日志归档</h3><a v-for="x in items('blog').slice(0,6)" class="archive" :href="href('blog',x)">{{x.title}}</a></section></aside>
</div><footer>星笺空间　·　长春音乐 ARG 虚构个人主页　|　<a :href="forum">宽街社区</a></footer></div>
<div v-if="photo" class="lightbox" @click.self="photo=null"><div><button class="right" @click="photo=null">关闭 ×</button><strong>{{photo.title}}</strong>　{{stamp(photo)}}<img :src="src(photo)"><button @click="move(-1)">上一张</button>　{{index+1}} / {{photos(photo.owner).length}}　<button @click="move(1)">下一张</button></div></div>
</div>
</template>
