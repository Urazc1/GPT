<script setup lang="ts">
import {ref,computed,watch} from 'vue'
import Avatar from './Avatar.vue'
import Badge from './Badge.vue'
import Editor from './Editor.vue'
import Formatted from './Formatted.vue'
import City from './City.vue'
import Admin from './Admin.vue'
import {type Post,type Profile,date,link,excerpt} from './forum'
import Account from './Account.vue'
import PostOptions from './PostOptions.vue'
import Attachments from './Attachments.vue'
import {type Group,options,request} from './forum'
const groups=ref<Group[]>([]),trash=ref<Post[]>([]),threadOptions=ref(options()),replyOptions=ref(options())
const admin=ref(false)
const reference=ref<Post>(),quoted=ref(false)
const scrollTopPage=()=>window.scrollTo(0,0)
const location=window.location
const posts=ref<Post[]>([]),boards=ref<string[][]>([]),route=ref(location.hash.slice(1)),q=ref(''),page=ref(1),slide=ref(0),closed=ref([false,false]),error=ref(''),busy=ref(false)
const title=ref(''),body=ref(''),board=ref(0),dialog=ref<HTMLDialogElement>(),mode=ref(''),problem=ref('')

const me=ref(''),profiles=ref<Profile[]>([]),avatar=ref(0),signature=ref('')
const quick=ref<InstanceType<typeof Editor>>(),draft=ref(''),quickError=ref(''),only=ref(false),floor=ref<number>()
function profile(author:string){
 const p=profiles.value.find(x=>x.name===author)
 const count=posts.value.filter(x=>x.author===author).length
 const points=count*5+(p?.rank?360+Math.floor(p.uid/67)*97:0)
 return {uid:p?.uid||'—',avatar:p?.avatar||0,portrait:p?.portrait,signature:p?.signature||'',joined:p?.joined.slice(0,10)||'—',count,points,
 stars:Math.max(1,['新手上路','注册会员','中级会员','高级会员','金牌会员','版主','管理员'].indexOf(p?.rank||'')+1),
 rank:p?.rank||(points>=1000?'金牌会员':points>=300?'高级会员':points>=50?'注册会员':'新手上路'),
 medals:p?.medals||(points>=50?[4,2]:[4])}
}
const isAccount=computed(()=>['login','register'].includes(route.value))
let back='home'
async function signedIn(){
 await load()
 location.hash=back
}
async function account(action:string){
 if(busy.value)return
 busy.value=true
 try{
 const r=await request(action,{avatar:avatar.value,signature:signature.value})
 if(!r.ok){problem.value=(await r.json()).error;return}
 dialog.value?.close()
 if(action==='logout'){draft.value=body.value=title.value='';threadOptions.value=options();replyOptions.value=options();reference.value=undefined;posts.value=[];me.value=''}
 await load()
 }finally{busy.value=false}
}
function quote(x:Post,full:boolean){
 reference.value=x;quoted.value=full
 quick.value?.focus()
}
function jump(n:number){
 if(!Number.isInteger(n)||n<1||n>list.value.length)return
 only.value=false;page.value=Math.ceil(n/10)
 const id=list.value[n-1].id
 setTimeout(()=>document.getElementById(id)?.scrollIntoView(),30)
}
const numberOf=(x:Post)=>list.value.indexOf(x)+1
const subject=computed(()=>posts.value.find(x=>'t/'+x.id===route.value&&!x.parent))
const b=computed(()=>subject.value?.board??(route.value.startsWith('b/')?Number(route.value.slice(2)):-1))
const home=computed(()=>!route.value||route.value==='home')
const threads=computed(()=>posts.value.filter(x=>!x.parent))
const replies=(x:Post)=>posts.value.filter(y=>y.parent===x.id).reverse()
const group=(i:number)=>threads.value.filter(x=>x.board===i)
const hot=computed(()=>[...threads.value].sort((x,y)=>y.views-x.views))
const photos=computed(()=>threads.value.filter(x=>x.pic!==null).sort((a,b)=>a.pic!-b.pic!))
const notice=computed(()=>threads.value.find(x=>x.id==='old-0')||group(5)[0])
watch(photos,()=>{slide.value=0})
const term=computed(()=>{try{return decodeURIComponent(route.value.slice(2))}catch{return ''}})
const list=computed(()=>{
 const r=route.value
 if(subject.value)return [subject.value,...replies(subject.value)]
 if(b.value>=0)return group(b.value)
 if(r==='hot')return hot.value
 if(r.startsWith('s/'))return threads.value.filter(x=>[x,...replies(x)].some(y=>(y.title+y.author+y.body).toLowerCase().includes(term.value.toLowerCase())))
 if(r.startsWith('u/'))return threads.value.filter(x=>x.author===term.value)
 return threads.value
})
const heading=computed(()=>isAccount.value?(route.value==='login'?'会员登录':'注册新会员'):route.value==='admin'?'管理中心':subject.value?.title||boards.value[b.value]?.[0]||(route.value==='hot'?'热门主题':route.value.startsWith('s/')?'搜索 “'+term.value+'”':route.value.startsWith('u/')?term.value+' 发表的主题':'最新主题'))
const user=(x:Post)=>'#u/'+encodeURIComponent(x.author)
const latest=(i:number)=>posts.value.find(x=>x.board===i)!
const top=(i:number)=>threads.value.find(x=>x.id===(latest(i).parent||latest(i).id))!
const chunk=computed(()=>list.value.slice((page.value-1)*10,page.value*10))
async function load(){
 try{const r=await fetch('/api/forum');if(!r.ok)throw Error()
 const data=await r.json();groups.value=data.groups;trash.value=data.trash;admin.value=data.admin;boards.value=data.boards;posts.value=data.posts;me.value=data.me||'';profiles.value=data.profiles||[];error.value=''}
 catch{error.value='暂时无法连接论坛，请稍后刷新。'}
}
function open(which:string){
 if(which==='发表新帖'&&!me.value)which='登录'
 if(which==='个人设置'){const p=profile(me.value);avatar.value=p.avatar;signature.value=p.signature}
 if(which==='登录'||which==='注册'){dialog.value?.close();location.hash=which==='登录'?'login':'register';return}
 board.value=Math.max(0,b.value);problem.value='';mode.value=which;dialog.value?.showModal()
}
async function submit(reply=false){
 if(!me.value){open('登录');return}
 const content=reply?draft.value:body.value
 const issue=reply?quickError:problem
 issue.value=''
 const opts=reply?replyOptions.value:threadOptions.value
 if((!content.trim()&&!opts.files.length)||content.length>3000){issue.value='正文为 1 到 3000 字';return}
 if(busy.value)return
 busy.value=true
 try{
 const parent=reply?subject.value?.id:null
 const r=await request('post',{board:reply?b.value:board.value,parent,title:title.value,body:content,replyto:reply?reference.value?.id:null,quoted:reply&&quoted.value},opts)
 const data=await r.json()
 if(!r.ok){issue.value=data.error;if(r.status===401)open('登录');return}
 if(reply){only.value=false;draft.value='';reference.value=undefined;replyOptions.value=options()}else{dialog.value?.close();title.value=body.value='';threadOptions.value=options()}
 await load()
 if(parent)jump(list.value.findIndex(x=>x.id===data.id)+1)
 else location.hash='t/'+data.id
 }catch{issue.value='网络异常，请先刷新确认是否发布成功。'}finally{busy.value=false}
}
window.onhashchange=()=>{
 const next=location.hash.slice(1)
 if(!isAccount.value&&['login','register'].includes(next))back=route.value||'home'
 else if(!isAccount.value||next!==back){reference.value=undefined;draft.value=quickError.value='';replyOptions.value=options()}
 only.value=false;floor.value=undefined;route.value=next;page.value=1;window.scrollTo(0,0)
 if(home.value||next==='admin'||next.startsWith('t/'))load()
}
watch(()=>subject.value?.id,async id=>{
 if(id)try{const r=await fetch('/api/read/'+id,{method:'POST'});if(r.ok&&subject.value?.id===id)subject.value.views=(await r.json()).views}catch{}
})
watch(heading,t=>document.title=home.value?'宽街社区 · 长春人的网上大院':t+' - 宽街社区',{immediate:true})
load()
</script>
<template>
<svg width="0" height="0" style="position:absolute"><defs>
<linearGradient v-for="(colors,key) in {blue:['#ebffff','#54bafa','#136abb'],mint:['#eaffca','#94dc56','#51a225'],silver:['#fff','#e2eaf1','#839eb5'],gold:['#fffcb4','#ffdf4d','#ff970c']}" :id="key" x2="0" y2="1"><stop v-for="(color,j) in colors" :offset="j/2" :stop-color="color"/></linearGradient>
<linearGradient id="mist" x2="0" y2="1"><stop stop-color="white" stop-opacity="0"/><stop offset=".7" stop-color="#ffd79b" stop-opacity=".88"/></linearGradient>
</defs></svg>
<div class="util"><div><span class="right"><template v-if="me">您好，<b>{{me}}</b>　<a @click="open('个人设置')">个人设置</a>　<a @click="account('logout')">退出</a></template><template v-else>您好，游客！　<a href="#login">登录</a>　<a class="red" href="#register">立即注册</a></template>　|　<a href="#b/5">站务公告</a>　|　<a @click="open('社区帮助')">帮助</a></span><a href="#home">宽街社区首页</a>　|　<a @click="open('收藏本站')">收藏本站</a></div></div>
<main>
<header><City :scene="-1"/><a class="logo" href="#home"><i>≋</i>宽街<span>社区</span><em>BBS</em></a><div class="motto">长春人的网上大院</div></header>
<nav><button class="right" @click="open('发表新帖')">✎ 发表新帖</button><a v-for="(label,i) in ['论坛首页','最新主题','热门主题','光影长春','音乐工坊','站务公告']" :class="{active:[home,route==='new',route==='hot',b===1,b===2,b===5][i]}" :href="'#'+['home','new','hot','b/1','b/2','b/5'][i]">{{label}}</a></nav>
<form class="search" @submit.prevent="q.trim()&&(location.hash='s/'+encodeURIComponent(q.trim()))"><input v-model="q" placeholder="请输入关键词，搜索帖子或作者" required maxlength="60"><button>搜 索</button>　 热搜：<a v-for="x in ['有轨电车','吉他','长春','游戏','耳机']" :href="'#s/'+encodeURIComponent(x)" @click="q=x">{{x}}</a></form>
<p v-if="error">{{error}} <a @click="load">刷新</a></p>
<template v-else-if="boards.length">
<template v-if="isAccount"><section v-if="me"><h2>会员中心</h2><p>您已登录。 <a href="#home">返回首页</a></p></section><Account v-else :key="route" :register="route==='register'" @done="signedIn"/></template>
<Admin v-else-if="route==='admin'" :groups="groups" :trash="trash" :admin="admin" :boards="boards" :profiles="profiles" :posts="posts" :reload="load"/>
<section v-else-if="route.startsWith('t/')&&!subject"><h2>提示信息</h2><p>该主题不存在或您所在的身份组无权访问。　<a v-if="!me" href="#login">登录</a>　<a href="#home">返回首页</a></p></section>
<template v-else-if="home">
<div class="notice"><span class="right">主题：<b>{{threads.length}}</b>　帖子：<b>{{posts.length}}</b>　作者：<b>{{new Set(posts.map(x=>x.author)).size}}</b></span><Badge :n="5"/>　<strong>公告：</strong><template v-if="notice"><a :href="link(notice)">{{notice.title}}</a>　<small>({{date(notice).slice(0,10)}})</small></template><span v-else>暂无公告</span></div>
<section class="feature">
<div class="photo" v-if="photos[slide]"><a :href="link(photos[slide])"><City :scene="photos[slide].pic!"/><strong>{{photos[slide].title.replace('【随拍】','')}}</strong></a><div><button v-for="i in photos.length" @click="slide=i-1" :class="{on:i===slide+1}">{{i}}</button></div></div>
<div v-else class="photo"><City :scene="0"/></div><div class="feed" v-for="(set,k) in [threads,hot]"><h3><a class="right" :href="k?'#hot':'#new'">更多 »</a><span>{{k?'🔥':'▤'}}</span> {{k?'热门主题':'最新帖子'}}</h3>
<a v-for="(x,i) in set.slice(0,7)" :href="link(x)" :title="x.title"><small class="right">{{k?x.views:date(x).slice(11)}}</small><i v-if="k">{{i+1}}</i><em v-else>›</em><img class="digest" v-if="x.digest" src="/skin/digest.gif" alt="精华" title="精华主题">{{x.title}}</a></div>
</section>
<section v-for="(arr,k) in [[0,1,2],[3,4,5]]">
<h2 @click="closed[k]=!closed[k]"><button class="right">{{closed[k]?'+':'−'}}</button>{{k?'数码娱乐与站务':'长春生活区'}}</h2>
<table v-show="!closed[k]"><thead><tr><td>版块</td><td>主题</td><td>帖子</td><td>最后发表</td></tr></thead>
<tbody><tr v-for="i in arr"><td><a class="icon" :href="'#b/'+i"><Badge :n="i"/></a><a class="board" :href="'#b/'+i">{{boards[i][0]}}</a><small>版主：{{boards[i][2]}}</small><div>{{boards[i][1]}}</div></td><td>{{group(i).length}}</td><td>{{posts.filter(x=>x.board===i).length}}</td><td v-if="latest(i)"><a :href="link(top(i))">{{top(i).title}}</a><div>{{date(latest(i))}}　<a :href="user(latest(i))">{{latest(i).author}}</a></div></td><td v-else>暂无帖子</td></tr></tbody></table>
</section>
</template>
<template v-else>
<div class="crumb"><a href="#home">宽街社区</a> » <a v-if="subject" :href="'#b/'+b">{{boards[b][0]}} » </a>{{heading}}</div>
<div v-if="subject" class="actions"><form class="right" @submit.prevent="jump(floor||1)">直达电梯 <input v-model.number="floor" type="number" min="1" :max="list.length" aria-label="楼层"> <button>GO</button>　<a :href="'#b/'+b">« 返回列表</a></form>
<button @click="open('发表新帖')">＋ 发帖</button> <button @click="quick?.focus()">↩ 回复</button></div>
<section><template v-if="subject">
<div class="topic"><div>查看: <b>{{subject.views}}</b>　|　回复: <b>{{list.length-1}}</b></div><h1><img class="digest" v-if="subject.digest" src="/skin/digest.gif" alt="精华" title="精华主题">{{heading}}</h1></div>
<article v-for="x in (only?list.filter(post=>post.author===subject?.author):chunk)" :key="x.id" :id="x.id">
<aside v-for="p in [profile(x.author)]">
<a class="author" :href="user(x)">{{x.author}}</a>
<a :href="user(x)"><img class="avatar" v-if="p.portrait" :src="p.portrait"><Avatar v-else :n="p.avatar"/></a>
<b>{{p.rank}}</b><div class="stars">{{'★★★★★'.slice(0,p.stars)}}</div>
<div class="medals"><Badge v-for="n in p.medals" :n="n" medal/></div>
<dl><dt>UID</dt><dd>{{p.uid}}</dd><dt>帖子</dt><dd>{{p.count}}</dd><dt>积分</dt><dd>{{p.points}}</dd><dt>注册时间</dt><dd>{{p.joined}}</dd></dl>
</aside>
<div class="postmain"><div class="stamp"><b class="right">{{['楼主','沙发','板凳','地板'][numberOf(x)-1]||numberOf(x)+'#'}}</b><span class="paper"></span>发表于 {{date(x)}}　|　<a @click="only=!only;page=1">{{only?'查看全部':'只看楼主'}}</a><em v-if="x.parent&&x.author===subject.author">　楼主</em></div>
<div class="content"><small v-if="x.replyto&&!list.some(y=>y.id===x.replyto)" class="missing">原楼层已删除或不可见</small><template v-for="origin in list.filter(o=>o.id===x.replyto)"><blockquote v-if="x.quoted" class="citation"><Formatted :text="excerpt(origin)"/><a @click="jump(numberOf(origin))">{{origin.author}} 发表于 {{date(origin)}}　{{numberOf(origin)}}# ↗</a></blockquote><div v-else class="direct">回复 <a @click="jump(numberOf(origin))">{{numberOf(origin)}}# {{origin.author}}</a></div></template><City v-if="x.pic!==null" :scene="x.pic"/><Formatted :text="x.body"/><Attachments :post="x"/></div>
<div v-if="profile(x.author).signature" class="sign"><Formatted :text="profile(x.author).signature"/></div>
<div class="foot"><a class="right" @click="scrollTopPage">返回顶部 ↑</a><a @click="quote(x,false)">↩ 回复</a>　<a @click="quote(x,true)">❞ 引用</a></div></div></article>
</template>
<template v-else><h2><button class="right" @click="open('发表新帖')">发表新帖</button>{{heading}}</h2><div class="item muted"><span>主题</span><span>作者</span><span>回复 / 查看</span><span>发表时间</span></div>
<div class="item" v-for="x in chunk"><a :href="link(x)">▧　<span v-if="x.audience.length" class="restricted">[限阅] </span><img class="digest" v-if="x.digest" src="/skin/digest.gif" alt="精华" title="精华主题">{{x.title}} <small v-if="x.files.length">[附件 {{x.files.length}}]</small></a><a :href="user(x)">{{x.author}}</a><span>{{replies(x).length}} / {{x.views}}</span><span>{{date(x)}}</span></div>
<p v-if="!list.length">没有找到相关主题。</p></template>
</section>
<div v-if="!only" class="pages"><button v-for="i in Math.ceil(list.length/10)" :disabled="i===page" @click="page=i">{{i}}</button> <a href="#home">返回首页</a></div>
<section v-if="subject" class="rapid"><h2>快速回复</h2><div class="replyrow">
<aside><b>{{me||'游客'}}</b><Avatar :n="profile(me).avatar"/><a v-if="!me" @click="open('登录')">登录</a> <a v-if="!me" href="#register">注册</a></aside>
<form @submit.prevent="submit(true)"><div v-if="reference" class="direct"><a class="right" @click="reference=undefined">取消 ×</a>{{quoted?'引用':'回复'}} <a @click="jump(numberOf(reference))">{{numberOf(reference)}}# {{reference.author}}</a><blockquote v-if="quoted" class="citation"><Formatted :text="excerpt(reference)"/></blockquote></div><Editor v-model="draft" ref="quick" @send="submit(true)"/><PostOptions :options="replyOptions" :groups="groups" reply/><button class="send" :disabled="busy">发表回复</button>　Ctrl + Enter 快速发布　<span class="red">{{quickError}}</span><small class="right">{{draft.length}} / 3000</small></form></div></section>
</template></template>
<footer>宽街社区　|　<a @click="open('社区帮助')">使用帮助</a>　|　<a href="#home">返回首页</a><br>Powered by <b>KuanJie BBS</b>　·　长春音乐 ARG 虚构社区 · 测试版</footer>
</main>
<dialog ref="dialog"><h2><button class="right" @click="dialog?.close()">×</button>{{mode}}</h2>
<p v-if="mode==='收藏本站'">按 Ctrl + D 收藏当前页面。</p>
<p v-else-if="mode==='社区帮助'">点击版块进入主题列表，点击作者查看其发起的主题。<br>登录后可发帖与回复，点击个人设置修改头像与签名。<br>远端帖子连接未加密，请仅填写虚构测试信息。</p>
<form v-else-if="mode==='个人设置'" class="auth" @submit.prevent="account('profile')">
<strong>选择头像</strong><div class="choices"><button type="button" v-for="i in 12" :class="{chosen:avatar===i-1}" @click="avatar=i-1"><Avatar :n="i-1"/></button></div>
个人签名（最多 100 字）<textarea v-model="signature" maxlength="100" placeholder="写一句个性签名"></textarea>
<button class="send">保存设置</button> {{problem}}</form>
<form v-else class="editor" @submit.prevent="submit()">
发帖人：{{me}}　　仅限虚构内容
<select v-model="board"><option v-for="(x,i) in boards" :value="i">{{x[0]}}</option></select><input v-model.trim="title" required maxlength="60" placeholder="帖子标题">
<Editor v-model="body" @send="submit()"/><PostOptions :options="threadOptions" :groups="groups"/>
<button class="send" :disabled="busy">{{busy?'正在提交…':mode}}</button> {{problem}}</form></dialog>
</template>
