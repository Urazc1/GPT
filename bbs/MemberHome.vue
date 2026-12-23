<script setup lang="ts">
import {ref,computed,watch,onMounted,reactive} from 'vue'
import Avatar from './Avatar.vue'
import Badge from './Badge.vue'
import Formatted from './Formatted.vue'
import FacePicker from './FacePicker.vue'
import City from './City.vue'
import {type Post,type Profile,link,date,request} from './forum'
import './member.css'

type Note={id:number,author:string,body:string,kind:string,stamp:string}
type Home={requests:number,relation:string,friends:string[],incoming:string[],visits:{name:string,stamp:string}[],count:number,notes:Note[]}
const p=defineProps<{owner:string,me:string,tab:string,profiles:Profile[],posts:Post[],info:{uid:number|string,avatar:number,portrait?:string,joined:string,points:number,count:number,rank:string,signature:string,medals:number[]}}>()
const emit=defineEmits<{settings:[],requests:[count:number]}>()
const nav:Record<string,string>={home:'空间首页',feed:'动态',record:'记录',blog:'日志',photos:'相册',topics:'主题',share:'分享',wall:'留言板',info:'个人资料'}
const home=()=>p.tab==='home'
const self=computed(()=>p.owner===p.me)
const href=(name:string,key='home')=>'#u/'+encodeURIComponent(name)+(key==='home'?'':'/'+key)
const to=(key:string)=>href(p.owner,key)
const base=location.origin+location.pathname
const url=base+href(p.owner)
const find=(name:string)=>p.profiles.find(x=>x.name===name)
const own=computed(()=>p.posts.filter(x=>x.author===p.owner))
const topics=computed(()=>own.value.filter(x=>!x.parent))
const pictures=computed(()=>own.value.flatMap(x=>{
 const pics:{post:Post,src:string}[]=x.files.filter(f=>f.mime.startsWith('image/')).map(f=>({post:x,src:'/api/file/'+f.id}))
 if(x.pic!==null)pics.unshift({post:x,src:''})
 return pics
}))
const subject=(x:Post)=>x.parent?p.posts.find(y=>y.id===x.parent)?.title:x.title
const state=ref<Home>(),busy=ref(false),err=ref(''),msg=ref(''),faces=ref(false)
const drafts=reactive<Record<string,string>>({})
const draftKey=computed(()=>home()?'wall':p.tab)
const draft=computed({get:()=>drafts[draftKey.value]||'',set:v=>drafts[draftKey.value]=v})
const favorites=ref(p.profiles.filter(x=>localStorage.getItem('fav:'+base+href(x.name))==='1').map(x=>x.name))
const saved=computed(()=>favorites.value.includes(p.owner))
const notes=(kind:string)=>state.value?.notes.filter(n=>n.kind===kind)||[]
const cards=computed(()=>home()?['feed','share','blog','topics','wall']:['feed','record','blog','topics','share','wall'].filter(x=>x===p.tab))
const feed=computed(()=>[
 ...own.value.map(post=>({stamp:post.stamp,text:(post.parent?'回复了主题　':'发表了主题　')+subject(post),href:link(post)})),
 ...(state.value?.notes||[]).filter(x=>x.author===p.owner&&x.kind!=='wall').map(x=>({stamp:x.stamp,text:'发表了'+nav[x.kind]+'　'+x.body.slice(0,45),href:to(x.kind)}))
].sort((a,b)=>b.stamp.localeCompare(a.stamp)))
const friends=computed(()=>state.value?.friends||[])
const relation=computed(()=>state.value?.relation||'none')
const actionText:Record<string,string>={friends:'解除好友',sent:'撤销申请',received:'同意申请',none:'加为好友'}
async function act(action:string,other=p.owner,kind='',id?:number){
 if(busy.value)return
 if(!p.me&&action!=='visit'){location.hash='login';return}
 if((action==='remove'||action==='delete')&&!confirm(action==='remove'?'确定解除与 '+other+' 的好友关系？':'确认删除这条内容？'))return
 busy.value=true;err.value=msg.value=''
 try{
  const body=action==='publish'?draft.value:undefined
  const r=await request('member',{owner:p.owner,action,other,kind,body,id})
  const data=await r.json()
  if(!r.ok){err.value=data.error;return}
  state.value=data
  emit('requests',data.requests)
  if(action==='publish'&&drafts[kind]===body){drafts[kind]='';faces.value=false}
  if(action==='add')msg.value=data.relation==='sent'?'好友申请已发送':'已加为好友'
 }catch{err.value='加载失败，请重试。'}finally{busy.value=false}
}
function friend(){
 const op:Record<string,string>={friends:'remove',sent:'cancel',received:'accept',none:'add'}
 act(op[relation.value])
}
function favorite(){
 if(saved.value){
  localStorage.removeItem('fav:'+url)
  favorites.value=favorites.value.filter(x=>x!==p.owner)
 }else{
  localStorage.setItem('fav:'+url,'1')
  favorites.value.push(p.owner)
 }
}
async function copy(){
 try{await navigator.clipboard.writeText(url);msg.value='地址已复制'}catch{prompt('复制空间地址',url)}
}
function greet(){
 location.hash=to('wall')
 if(!drafts.wall)drafts.wall='来踩踩，留个脚印！[微笑]'
}
watch(()=>p.tab,()=>{faces.value=false;msg.value='';err.value=''})
onMounted(()=>act('visit'))
</script>
<template>
<div class="memberHead">
<strong>{{owner}}的个人空间</strong>
<div><a :href="href(owner)">{{base}}#u/{{owner}}</a> <a @click="favorite">[{{saved?'已收藏':'收藏'}}]</a> <a @click="copy">[复制]</a> <a v-if="favorites.length" :href="to('saved')">[我的收藏]</a>　<span role="status">{{msg}}</span></div>
<div class="memberNav"><a v-for="(label,key) in nav" :class="{here:tab===key}" :href="to(key)">{{label}}</a></div>
</div>
<div class="memberAlert" v-if="err" role="alert">{{err}}　<a v-if="!state" @click="act('visit')">重试</a>　<a href="#home">返回论坛</a></div>
<div v-if="state" class="memberColumns">
<div class="memberLeft">
<section><h3><a v-if="self" class="right" @click="emit('settings')">修改头像</a>头像</h3>
<div class="memberPortrait"><img v-if="info.portrait" :src="info.portrait" class="avatar" :alt="owner"><Avatar v-else :n="info.avatar"/><b>{{owner}}</b></div>
<div class="memberLinks">
<a v-if="self" @click="emit('settings')"><i>✎</i>个人设置</a>
<a v-else class="friendToggle" @click="friend"><i>♟</i>{{actionText[relation]}}</a>
<a v-if="self" :href="to('friends')"><i>♣</i>我的好友</a><a v-else @click="greet"><i>☞</i>打个招呼</a>
<a :href="to('wall')"><i>✎</i>{{self?'留言板':'给我留言'}}</a><a :href="to('topics')"><i>▤</i>查看主题</a>
</div></section>
<section><h3>统计信息</h3>
<div class="memberStats"><b>已有 <span class="red">{{state.count}}</span> 人来访过</b>
<div><a :href="to('info')">积分: {{info.points}}</a><a :href="to('feed')">帖子: {{info.count}}</a><a :href="to('friends')">好友: {{friends.length}}</a><a :href="to('topics')">主题: {{topics.length}}</a><a :href="to('blog')">日志: {{notes('blog').length}}</a><a :href="to('photos')">照片: {{pictures.length}}</a><a :href="to('share')">分享: {{notes('share').length}}</a><a :href="to('wall')">留言: {{notes('wall').length}}</a></div>
</div></section>
<section v-if="tab!=='photos'"><h3><a :href="to('photos')">相册</a></h3>
<div v-if="pictures.length" class="memberPhotos"><a v-for="x in pictures.slice(0,4)" :href="link(x.post)"><img v-if="x.src" :src="x.src"><City v-else :scene="x.post.pic!"/></a></div><div v-else class="memberEmpty">现在还没有相册</div></section>
<section v-if="tab!=='record'"><h3><a :href="to('record')">记录</a></h3><div v-if="!notes('record').length" class="memberEmpty">现在还没有记录</div><div class="memberLine" v-for="n in notes('record').slice(0,3)"><Formatted :text="n.body"/></div></section>
</div>
<div class="memberMiddle">
<section v-if="home()||tab==='info'"><h3><a :href="to('info')">个人资料</a></h3>
<div class="memberData">
<div><span>用户组</span>{{info.rank}}</div>
<div><span>注册时间</span>{{info.joined}}</div>
<div><span>个人签名</span><Formatted :text="info.signature||'暂无签名'"/></div>
<template v-if="tab==='info'"><div><span>UID</span>{{info.uid}}</div><div><span>勋章</span><Badge v-for="n in info.medals" :n="n" medal/></div><div><span>积分</span>{{info.points}}</div></template>
</div><div v-if="home()" class="memberMore"><a :href="to('info')">查看全部个人资料</a></div></section>
<section v-if="tab==='photos'"><h3>相册　·　帖子图片</h3>
<div v-if="pictures.length" class="memberPhotos"><a v-for="x in pictures" :href="link(x.post)" :title="subject(x.post)"><img v-if="x.src" :src="x.src"><City v-else :scene="x.post.pic!"/></a></div><div v-else class="memberEmpty">现在还没有相册</div></section>
<section v-if="tab==='saved'">
<h3>本浏览器收藏的空间</h3>
<div v-for="name in favorites" :key="name" class="memberLine"><a :href="href(name)">{{name}}的个人空间</a></div>
<div v-if="!favorites.length" class="memberEmpty">现在还没有收藏</div>
</section>
<section v-if="tab==='friends'">
<h3>好友 ({{friends.length}})</h3>
<div v-for="name in state.incoming" class="memberLine"><a :href="href(name)">{{name}}</a> 请求加您为好友　<button @click="act('accept',name)">同意</button> <button @click="act('decline',name)">拒绝</button></div>
<div v-for="name in friends" class="memberLine"><a v-if="self" class="right" @click="act('remove',name)">解除好友</a><a :href="href(name)">{{name}}</a></div>
<div v-if="!friends.length&&!state.incoming.length" class="memberEmpty">现在还没有好友</div>
</section>
<section v-for="kind in cards" :key="kind">
<h3><a v-if="home()&&kind==='wall'" class="right" :href="to(kind)">全部</a><a :href="to(kind)">{{nav[kind]}}</a></h3>
<template v-if="kind==='feed'">
<div class="memberLine" v-for="row in feed.slice(0,home()?4:undefined)"><small class="right" :title="date(row)">{{date(row).slice(5,10)}}</small><a :href="row.href">{{row.text}}</a></div>
<div v-if="!feed.length" class="memberEmpty">现在还没有动态</div>
</template>
<template v-else-if="kind==='topics'">
<div class="topicLinks" v-if="topics.length"><a v-for="x in topics.slice(0,home()?8:undefined)" :href="link(x)">{{x.title}}</a></div>
<div v-else class="memberEmpty">现在还没有主题</div>
</template>
<template v-else>
<form class="memberWrite" v-if="(self&&!home())||kind==='wall'" @submit.prevent="act('publish',owner,kind)">
<template v-if="me">
<button type="button" title="表情" @click="faces=!faces">☺</button>
<FacePicker v-if="faces" class="smileBox" @pick="draft+=$event;faces=false"/>
<textarea :aria-label="nav[kind]" v-model="draft" :maxlength="kind==='blog'?3000:300" :placeholder="kind==='wall'?'留个言吧…':'写'+nav[kind]+'…'"></textarea>
<button :disabled="busy||!draft.trim()">{{kind==='wall'?'留言':'发表'+nav[kind]}}</button>
</template><template v-else>请先 <a href="#login">登录</a> 后留言。</template>
</form>
<div class="memberLine" v-for="n in notes(kind).slice(0,home()?4:undefined)" :key="n.id"><a v-if="self||me===n.author" class="right" @click="act('delete',owner,kind,n.id)">删除</a><a :href="href(n.author)">{{n.author}}</a>　<small>{{date(n)}}</small><div class="noteBody"><Formatted :text="n.body"/></div></div>
<div v-if="!notes(kind).length" class="memberEmpty">现在还没有{{kind==='wall'?'留言':nav[kind]}}</div>
</template></section>
</div>
<div class="memberRight">
<section><h3><a :href="to('friends')">好友</a></h3>
<div v-if="state.incoming.length" class="memberLine"><a :href="to('friends')">待处理的好友申请 ({{state.incoming.length}})</a></div>
<div class="memberPeople" v-if="friends.length"><div v-for="name in friends.slice(0,12)"><a :href="href(name)" :title="name"><img v-if="find(name)?.portrait" class="avatar" :src="find(name)?.portrait"><Avatar v-else :n="find(name)?.avatar||0"/>{{name}}</a></div></div>
<div v-else class="memberEmpty">现在还没有好友</div></section>
<section><h3>最近访客</h3>
<div class="memberPeople visitors" v-if="state.visits.length"><div v-for="v in state.visits" :key="v.name"><button v-if="self||me===v.name" title="删除访问记录" @click="act('unvisit',v.name)">−</button><a :href="href(v.name)" :title="v.name"><img v-if="find(v.name)?.portrait" class="avatar" :src="find(v.name)?.portrait"><Avatar v-else :n="find(v.name)?.avatar||0"/>{{v.name}}</a><small :title="date(v)">{{date(v).slice(0,10)}}</small></div></div>
<div v-else class="memberEmpty">现在还没有访客</div></section>
</div>
</div>
</template>
