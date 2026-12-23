<script setup lang="ts">
import RefreshEvent from './RefreshEvent.vue'
import MemberHome from './MemberHome.vue'
import ReplyEditor from './ReplyEditor.vue'
import {ref,computed,watch,nextTick} from 'vue'
import Avatar from './Avatar.vue'
import PortraitPicker from './PortraitPicker.vue'
const picker=ref<InstanceType<typeof PortraitPicker>>()
const settingId=ref(0)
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
const groups=ref<Group[]>([]),trash=ref<Post[]>([]),threadOptions=ref(options())
const admin=ref(false),requests=ref(0),refreshStep=ref(0),refreshVersion=ref(0)
const replyDialog=ref<HTMLDialogElement>(),floating=ref<InstanceType<typeof ReplyEditor>>()
const newDraft=()=>({body:'',title:'',attach:options(),quoted:true,error:''})
const drafts=ref<Record<string,ReturnType<typeof newDraft>>>({quick:newDraft()})
const quickDraft=computed(()=>drafts.value.quick)
const draftKey=ref('quick'),active=computed(()=>drafts.value[draftKey.value]||quickDraft.value)
const targetId=ref(''),comment=ref(false),editTitle=ref(false),goLast=ref(true),noticeText=ref('')
const reference=computed(()=>targetId.value?list.value.find(x=>x.id===targetId.value):undefined)
let resume=false
function clearDrafts(){
 replyDialog.value?.close()
 drafts.value={quick:newDraft()};draftKey.value='quick';targetId.value='';noticeText.value='';resume=false
}
function showReply(x?:Post,short=false){
 targetId.value=x?.id||'';comment.value=short;editTitle.value=false
 draftKey.value=(short?'comment:':'reply:')+targetId.value
 drafts.value[draftKey.value]??=newDraft()
 active.value.error=''
 present()
}
function present(){
 nextTick(()=>{
  const box=replyDialog.value
  if(!box||!subject.value)return
  if(!box.open)box.showModal()
  floating.value?.focus()
 })
}
const scrollTopPage=()=>window.scrollTo(0,0)
const location=window.location
const posts=ref<Post[]>([]),boards=ref<string[][]>([]),route=ref(location.hash.slice(1)),q=ref(''),page=ref(1),slide=ref(0),closed=ref([false,false]),error=ref(''),busy=ref(false)
const title=ref(''),body=ref(''),board=ref(0),dialog=ref<HTMLDialogElement>(),mode=ref(''),problem=ref('')

const me=ref(''),profiles=ref<Profile[]>([]),avatar=ref(0),signature=ref('')
const only=ref(''),floor=ref<number>()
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
 if(busy.value||picker.value?.loading)return
 busy.value=true
 try{
 const r=await request(action,action==='profile'?{avatar:avatar.value,signature:signature.value,portrait:picker.value?.portrait()}:{})
 if(!r.ok){problem.value=(await r.json()).error;return}
 dialog.value?.close()
 if(action==='logout'){body.value=title.value='';threadOptions.value=options();clearDrafts();posts.value=[];me.value=''}
 await load()
 }catch{problem.value='保存失败，请检查连接后重试'}finally{busy.value=false}
}
function jump(n:number){
 if(!Number.isInteger(n)||n<1||n>list.value.length)return
 only.value='';page.value=Math.ceil(n/10)
 const id=list.value[n-1].id
 setTimeout(()=>document.getElementById(id)?.scrollIntoView(),30)
}
const numberOf=(x:Post)=>list.value.findIndex(item=>item.id===x.id)+1
const subject=computed(()=>posts.value.find(x=>'t/'+x.id===route.value&&!x.parent))
const b=computed(()=>subject.value?.board??(route.value.startsWith('b/')?Number(route.value.slice(2)):-1))
const home=computed(()=>!route.value||route.value==='home')
const navigation:Record<string,string>={
 home:'论坛首页',new:'最新主题',recent:'最新回复',hot:'热门主题',digest:'精华主题',unanswered:'无人回复'
}
const threads=computed(()=>posts.value.filter(x=>!x.parent))
const replies=(x:Post)=>posts.value.filter(y=>y.parent===x.id).reverse()
// The forum API returns visible posts newest first.
const lastReply=computed(()=>{
 const latest=new Map<string,Post>()
 for(const post of posts.value)if(post.parent&&!latest.has(post.parent))latest.set(post.parent,post)
 return latest
})
const group=(i:number)=>threads.value.filter(x=>x.board===i)
const hot=computed(()=>[...threads.value].sort((x,y)=>y.views-x.views))
const photos=computed(()=>threads.value.filter(x=>x.pic!==null).sort((a,b)=>a.pic!-b.pic!))
const notice=computed(()=>threads.value.find(x=>x.id==='old-0')||group(5)[0])
watch(photos,()=>{slide.value=0})
const isProfile=computed(()=>route.value.startsWith('u/'))
watch(isProfile,on=>document.body.classList.toggle('memberView',on),{immediate:true})
const memberName=computed(()=>{try{return decodeURIComponent(route.value.split('/')[1])}catch{return ''}})
const term=computed(()=>{try{return decodeURIComponent(route.value.slice(2))}catch{return ''}})
const list=computed(()=>{
 const r=route.value
 if(subject.value)return [subject.value,...replies(subject.value)]
 if(b.value>=0)return group(b.value)
 if(r==='hot')return hot.value
 if(r==='digest')return threads.value.filter(x=>x.digest)
 if(r==='unanswered')return threads.value.filter(x=>!lastReply.value.has(x.id))
 if(r==='recent'){
  const byId=new Map(threads.value.map(x=>[x.id,x]))
  return Array.from(lastReply.value.keys(),id=>byId.get(id)).filter((x):x is Post=>!!x)
 }
 if(r.startsWith('s/'))return threads.value.filter(x=>[x,...replies(x)].some(y=>(y.title+y.author+y.body).toLowerCase().includes(term.value.toLowerCase())))
 return threads.value
})
const heading=computed(()=>{
 const r=route.value
 if(isAccount.value)return r==='login'?'会员登录':'注册新会员'
 if(r==='admin')return '管理中心'
 if(r.startsWith('s/'))return '搜索 “'+term.value+'”'
 if(isProfile.value)return memberName.value+'的个人空间'
 return subject.value?.title||boards.value[b.value]?.[0]||navigation[r]||'最新主题'
})
const user=(x:Post)=>'#u/'+encodeURIComponent(x.author)
const latest=(i:number)=>posts.value.find(x=>x.board===i)!
const top=(i:number)=>threads.value.find(x=>x.id===(latest(i).parent||latest(i).id))!
const chunk=computed(()=>list.value.slice((page.value-1)*10,page.value*10))
async function load(){
 try{const r=await fetch('/api/forum');if(!r.ok)throw Error()
 const data=await r.json();refreshStep.value=data.refreshStep||0;refreshVersion.value=data.refreshVersion||0;requests.value=data.requests||0;groups.value=data.groups;trash.value=data.trash;admin.value=data.admin;boards.value=data.boards;posts.value=data.posts;me.value=data.me||'';profiles.value=data.profiles||[];error.value=''}
 catch{error.value='暂时无法连接论坛，请稍后刷新。'}
}
function open(which:string){
 if(which==='发表新帖'&&!me.value)which='登录'
 if(which==='个人设置'){settingId.value++;const p=profile(me.value);avatar.value=p.avatar;signature.value=p.signature}
 if(which==='登录'||which==='注册'){dialog.value?.close();location.hash=which==='登录'?'login':'register';return}
 board.value=Math.max(0,b.value);problem.value='';mode.value=which;dialog.value?.showModal()
}
async function submit(source:'new'|'quick'|'window'='new'){
 if(busy.value)return
 const popup=source==='window',reply=source!=='new',short=popup&&comment.value
 if(!me.value){resume=popup;replyDialog.value?.close();open('登录');return}
 const d=popup?active.value:quickDraft.value
 const content=reply?d.body:body.value
 const opts=reply?d.attach:threadOptions.value
 const issue=(s:string)=>{if(reply)d.error=s;else problem.value=s}
 issue('')
 if((!content.trim()&&!opts.files.length)||content.length>(short?200:3000)){issue(short?'点评为 1 到 200 字':'请填写正文或添加附件');return}
 if(popup&&targetId.value&&!reference.value){issue('原楼层已删除或不可见');return}
 const parent=reply?subject.value?.id:null
 if(reply&&!parent)return
 const target=popup?reference.value?.id:null
 const key=popup?draftKey.value:'quick'
 const before=route.value
 busy.value=true
 try{
 const r=short?await request('comment',{post:target,body:content}):await request('post',{
  board:reply?b.value:board.value,parent,title:reply?d.title:title.value,body:content,
  replyto:target,quoted:!!target&&d.quoted
 },opts)
 const data=await r.json()
 if(route.value!==before)return
 if(!r.ok){
  issue(data.error)
  if(r.status===401){resume=popup;replyDialog.value?.close();open('登录')}
  return
 }
 if(reply){
  if(popup)replyDialog.value?.close()
  drafts.value[key]=newDraft()
 }else{dialog.value?.close();title.value=body.value='';threadOptions.value=options()}
 await load()
 if(route.value!==before||short)return
 if(!parent)location.hash='t/'+data.id
 else if(popup||goLast.value)jump(list.value.findIndex(x=>x.id===data.id)+1)
 else noticeText.value=data.id
 }catch{issue('网络异常，请先刷新确认是否发布成功。')}finally{busy.value=false}
}
window.onhashchange=()=>{
 dialog.value?.close()
 const next=location.hash.slice(1)
 if(!isAccount.value&&['login','register'].includes(next))back=route.value||'home'
 else if(isAccount.value&&next===back){
  if(resume&&me.value)present()
  resume=false
 }else if(!(isAccount.value&&['login','register'].includes(next)))clearDrafts()
 only.value='';floor.value=undefined;route.value=next;page.value=1;window.scrollTo(0,0)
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
<div class="util" :class="{profileBar:isProfile}"><div><span class="right"><template v-if="me">您好，<a :href="'#u/'+encodeURIComponent(me)"><b>{{me}}</b></a>　<a :href="'#u/'+encodeURIComponent(me)+'/friends'">好友<span class="red" v-if="requests"> ({{requests}})</span></a>　<a @click="open('个人设置')">个人设置</a>　<a @click="account('logout')">退出</a></template><template v-else>您好，游客！　<a href="#login">登录</a>　<a class="red" href="#register">立即注册</a></template>　|　<a @click="open('社区帮助')">帮助</a></span><template v-if="isProfile"><a href="#home">宽街社区首页</a>　|　</template><a @click="open('收藏本站')">收藏本站</a></div></div>
<main v-if="isProfile" class="memberPage">
<p v-if="error">{{error}} <a @click="load">刷新</a></p>
<MemberHome v-else-if="boards.length" :key="memberName+'|'+me" :owner="memberName" :tab="route.split('/')[2]||'home'" :me="me" :profiles="profiles" :info="profile(memberName)" :posts="posts" @requests="requests=$event" @settings="open('个人设置')"/>
<footer><a href="#home">宽街社区</a>　|　<a href="#new">最新主题</a>　|　<a href="#hot">热门主题</a><br>Powered by KuanJie BBS</footer>
</main>
<main v-else>
<header><City :scene="-1"/><a class="logo" href="#home"><i>≋</i>宽街<span>社区</span><em>BBS</em></a><div class="motto">长春人的网上大院</div></header>
<nav aria-label="论坛导航">
<button class="right" @click="open('发表新帖')">✎ 发表新帖</button>
<a v-for="(label,key) in navigation" :key="key" :class="{active:key===(route||'home')}" :href="'#'+key">{{label}}</a>
</nav>
<form class="search" @submit.prevent="q.trim()&&(location.hash='s/'+encodeURIComponent(q.trim()))"><input v-model="q" placeholder="请输入关键词，搜索帖子或作者" required maxlength="60"><button>搜 索</button>　 热搜：<a v-for="x in ['有轨电车','吉他','长春','游戏','耳机']" :href="'#s/'+encodeURIComponent(x)" @click="q=x">{{x}}</a></form>
<p v-if="error">{{error}} <a @click="load">刷新</a></p>
<template v-else-if="boards.length">
<template v-if="isAccount"><section v-if="me"><h2>会员中心</h2><p>您已登录。 <a href="#home">返回首页</a></p></section><Account v-else :key="route" :register="route==='register'" @done="signedIn"/></template>
<Admin v-else-if="route==='admin'" :groups="groups" :trash="trash" :admin="admin" :boards="boards" :profiles="profiles" :posts="posts" :reload="load"/>
<section v-else-if="route.startsWith('t/')&&!subject"><h2>提示信息</h2><p>该主题不存在或您所在的身份组无权访问。　<a v-if="!me" href="#login">登录</a>　<a href="#home">返回首页</a></p></section>
<template v-else-if="home">
<RefreshEvent :key="me+':'+refreshVersion" :member="me" :version="refreshVersion" :saved="refreshStep" @reload="load"/>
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
<button @click="open('发表新帖')">＋ 发帖</button> <button @click="showReply()">回复</button></div>
<section><template v-if="subject">
<div class="topic"><div>查看: <b>{{subject.views}}</b>　|　回复: <b>{{list.length-1}}</b></div><h1><img class="digest" v-if="subject.digest" src="/skin/digest.gif" alt="精华" title="精华主题">{{heading}}</h1></div>
<article v-for="x in (only?list.filter(post=>post.author===only):chunk)" :key="x.id" :id="x.id">
<aside v-for="p in [profile(x.author)]">
<a class="author" :href="user(x)">{{x.author}}</a>
<a :href="user(x)"><img class="avatar" v-if="p.portrait" :src="p.portrait"><Avatar v-else :n="p.avatar"/></a>
<b>{{p.rank}}</b><div class="stars">{{'★★★★★'.slice(0,p.stars)}}</div>
<div class="medals"><Badge v-for="n in p.medals" :n="n" medal/></div>
<dl><dt>UID</dt><dd>{{p.uid}}</dd><dt>帖子</dt><dd>{{p.count}}</dd><dt>积分</dt><dd>{{p.points}}</dd><dt>注册时间</dt><dd>{{p.joined}}</dd></dl>
</aside>
<div class="postmain"><div class="stamp"><b class="right">{{['楼主','沙发','板凳','地板'][numberOf(x)-1]||numberOf(x)+'#'}}</b><span class="paper"></span>发表于 {{date(x)}}　|　<a @click="only=only?'':x.author;page=1">{{only?'查看全部':'只看该作者'}}</a><em v-if="x.parent&&x.author===subject.author">　楼主</em></div>
<strong v-if="x.parent&&x.title" class="reTitle">{{x.title}}</strong><div class="content"><small v-if="x.replyto&&!list.some(y=>y.id===x.replyto)" class="missing">原楼层已删除或不可见</small><template v-for="origin in list.filter(o=>o.id===x.replyto)"><blockquote v-if="x.quoted" class="citation"><a :title="'跳转至 '+numberOf(origin)+' 楼'" @click="jump(numberOf(origin))">{{origin.author}} 发表于 {{date(origin)}}</a><span><Formatted :text="excerpt(origin)"/></span></blockquote><div v-else class="direct">回复 <a @click="jump(numberOf(origin))">{{numberOf(origin)}}# {{origin.author}}</a></div></template><City v-if="x.pic!==null" :scene="x.pic"/><Formatted :text="x.body"/><Attachments :post="x"/></div>
<div v-if="profile(x.author).signature" class="sign"><Formatted :text="profile(x.author).signature"/></div>
<div class="remarks" v-if="x.comments?.length"><strong>点评</strong><div v-for="c in x.comments" :key="c.id"><a :href="'#u/'+encodeURIComponent(c.author)">{{c.author}}</a>　<Formatted :text="c.body"/>　<small>发表于 {{date(c)}}</small></div></div>
<div class="foot"><a class="right" @click="scrollTopPage">返回顶部 ↑</a><button v-if="x.parent" class="remark" @click="showReply(x,true)">点评</button><button class="answer" @click="showReply(x)">回复</button></div></div></article>
</template>
<template v-else><h2><button class="right" @click="open('发表新帖')">发表新帖</button>{{heading}}</h2><div class="item muted"><span>主题</span><span>作者</span><span>回复 / 查看</span><span>{{route==='recent'?'最后回复':'发表时间'}}</span></div>
<div class="item" v-for="x in chunk"><a :href="link(x)">▧　<span v-if="x.audience.length" class="restricted">[限阅] </span><img class="digest" v-if="x.digest" src="/skin/digest.gif" alt="精华" title="精华主题">{{x.title}} <small v-if="x.files.length">[附件 {{x.files.length}}]</small></a><a :href="user(x)">{{x.author}}</a><span>{{replies(x).length}} / {{x.views}}</span><span>{{date(route==='recent'?lastReply.get(x.id)||x:x)}}</span></div>
<p v-if="!list.length">没有找到相关主题。</p></template>
</section>
<div v-if="!only" class="pages"><button v-for="i in Math.ceil(list.length/10)" :disabled="i===page" @click="page=i">{{i}}</button> <a href="#home">返回首页</a></div>
<template v-if="subject">
<div class="actions lower"><a class="right" :href="'#b/'+b">‹ 返回列表</a><button @click="open('发表新帖')">发新帖 ▾</button> <button @click="showReply()">回复</button></div>
<section class="rapid" aria-label="快速回复"><div class="replyrow">
<aside><img class="avatar" v-if="profile(me).portrait" :src="profile(me).portrait"><Avatar v-else :n="profile(me).avatar"/><template v-if="!me"><a @click="open('登录')">登录</a>　<a href="#register">注册</a></template></aside>
<form @submit.prevent="submit('quick')">
<ReplyEditor v-model="quickDraft.body" :options="quickDraft.attach" :groups="groups" @send="submit('quick')"/>
<small class="right">{{quickDraft.body.length}} / 3000　Ctrl + Enter</small>
<button class="send" :disabled="busy">发表回复</button> <label><input type="checkbox" v-model="goLast">回帖后跳转到最后一页</label>
　<span role="alert" class="red">{{quickDraft.error}}</span><a v-if="noticeText" @click="jump(list.findIndex(x=>x.id===noticeText)+1)">发表成功，查看回复 »</a>
</form></div></section>
<dialog class="replyWindow" ref="replyDialog" aria-labelledby="replyTitle" @cancel="busy&&$event.preventDefault()">
<form @submit.prevent="submit('window')">
<div class="winHead"><button type="button" class="right" title="关闭" :disabled="busy" @click="replyDialog?.close()">×</button><b id="replyTitle">{{comment?'点评':'参与/回复主题'}}</b></div>
<template v-if="!comment">
<div class="reLine"><input v-if="editTitle" v-model="active.title" maxlength="60" :placeholder="'RE: '+heading" aria-label="回复标题"><template v-else>{{active.title||'RE: '+heading}}</template>　<a @click="editTitle=!editTitle">[{{editTitle?'确定':'修改'}}]</a></div>
<div class="origin" v-if="reference"><a class="right" @click="active.quoted=!active.quoted">{{active.quoted?'取消引用':'引用原文'}}</a><a @click="replyDialog?.close();jump(numberOf(reference))">{{active.quoted?'':'回复 '+numberOf(reference)+'# '}}{{reference.author}} 发表于 {{date(reference)}}</a><div v-if="active.quoted"><Formatted :text="excerpt(reference)"/></div></div>
</template>
<ReplyEditor :key="draftKey" ref="floating" v-model="active.body" :options="active.attach" :groups="groups" :short="comment" @send="submit('window')"/>
<div class="winBar"><small class="right">{{comment?'还可输入 '+(200-active.body.length)+' 个字符':'Ctrl + Enter　'+active.body.length+' / 3000'}}</small><button class="send" :disabled="busy">{{comment?'发布':'参与/回复主题'}}</button>　<span role="alert" class="red">{{active.error}}</span></div>
</form></dialog></template>
</template></template>
<footer>宽街社区　|　<a @click="open('社区帮助')">使用帮助</a>　|　<a href="#home">返回首页</a><br>Powered by <b>KuanJie BBS</b>　·　长春音乐 ARG 虚构社区 · 测试版</footer>
</main>
<dialog ref="dialog"><h2><button class="right" @click="dialog?.close()">×</button>{{mode}}</h2>
<p v-if="mode==='收藏本站'">按 Ctrl + D 收藏当前页面。</p>
<p v-else-if="mode==='社区帮助'">点击版块进入主题列表，点击作者查看其发起的主题。<br>登录后可发帖与回复，点击个人设置修改头像与签名。<br>远端帖子连接未加密，请仅填写虚构测试信息。</p>
<form v-else-if="mode==='个人设置'" class="auth" @submit.prevent="account('profile')">
<PortraitPicker :key="settingId" ref="picker" v-model="avatar" :current="profile(me).portrait"/>
个人签名（最多 100 字）<textarea v-model="signature" maxlength="100" placeholder="写一句个性签名"></textarea>
<button class="send" :disabled="busy||picker?.loading">{{busy?'保存中…':'保存设置'}}</button> <span class="red" role="alert">{{problem}}</span></form>
<form v-else class="editor" @submit.prevent="submit()">
发帖人：{{me}}　　仅限虚构内容
<select v-model="board"><option v-for="(x,i) in boards" :value="i">{{x[0]}}</option></select><input v-model.trim="title" required maxlength="60" placeholder="帖子标题">
<Editor v-model="body" @send="submit()"/><PostOptions :options="threadOptions" :groups="groups"/>
<button class="send" :disabled="busy">{{busy?'正在提交…':mode}}</button> {{problem}}</form></dialog>
</template>
