<script setup lang="ts">
const spaceAdmin='http://'+location.hostname+':3200/space/#admin'
import {ref,computed,watch} from 'vue'
import RefreshAdmin from './RefreshAdmin.vue'
import PostOptions from './PostOptions.vue'
import {type Group,options,request} from './forum'
import Avatar from './Avatar.vue'
import Badge from './Badge.vue'
import Editor from './Editor.vue'
import Formatted from './Formatted.vue'
import {type Profile,type Post,localTime,date,link,excerpt} from './forum'
const props=defineProps<{admin:boolean,groups:Group[],trash:Post[],profiles:Profile[],posts:Post[],boards:string[][],reload:()=>Promise<void>}>()
const key=ref(''),busy=ref(false),message=ref(''),error=ref(''),tab=ref(0),search=ref(''),saved=ref('')
const actors=computed(()=>props.profiles.filter(x=>x.virtual))
const empty=()=>({name:'',uid:0,avatar:0,portrait:'',joined:'2009-09-01T08:00:00',rank:'注册会员',signature:'',medals:[4]})
const form=ref(empty()),names=['宽街元老','优秀版主','热心会员','摄影达人','新人报到','原创音乐']
const author=ref(''),board=ref(0),title=ref(''),body=ref(''),stamp=ref(localTime()),parent=ref(''),target=ref(''),quoted=ref(false),digest=ref(false)
const threads=computed(()=>props.posts.filter(x=>!x.parent))
const selected=computed(()=>threads.value.find(x=>x.id===parent.value))
const floors=computed(()=>selected.value?[selected.value,...props.posts.filter(x=>x.parent===parent.value).reverse()]:[])
const source=computed(()=>floors.value.find(x=>x.id===target.value))
const filter=ref(''),kind=ref('全部'),editing=ref<Post>(),newGroup=ref(''),member=ref(''),userFilter=ref(''),ids=ref<number[]>([])
const opts=ref(options()),editOpts=ref(options()),revision=ref({title:'',body:'',asActor:'',stamp:'',digest:false})
const users=computed(()=>props.profiles.filter(p=>p.name.includes(userFilter.value)))
const results=computed(()=>props.posts.filter(x=>(kind.value==='全部'||(kind.value==='回复')===!!x.parent)&&(x.title+x.author+x.body+rootTitle(x)).includes(filter.value)))
function rootTitle(x:Post){return threads.value.find(t=>t.id===x.parent)?.title||''}
function assignment(p:Profile){member.value=p.name;ids.value=(p.groups||[]).filter(n=>n!==1)}
function revise(x:Post){
 editing.value=x;message.value=error.value=saved.value=''
 revision.value={title:x.title,body:x.body,asActor:x.author,stamp:localTime(Date.parse(x.stamp)),digest:!!x.digest}
 editOpts.value={audience:[...x.audience],keep:[...x.files],files:[]}
}
function trashPost(x:Post){
 if(window.confirm(x.parent?'将这条回复移入回收站？':'将整个主题移入回收站？所有跟帖也会隐藏。'))send('admin/trash',{id:x.id,restore:false})
}
watch(actors,a=>{if(a.length&&!author.value)author.value=a[0].name},{immediate:true})
watch(parent,()=>{target.value='';quoted.value=false})
function change(i:number){if(tab.value!==i){opts.value=options();editing.value=undefined;body.value=title.value='';digest.value=false}tab.value=i;error.value=message.value=saved.value=''}
function edit(p?:Profile){
 change(0)
 form.value=p?{...p,portrait:p.portrait||'',rank:p.rank||'注册会员',medals:[...p.medals||[]]}:empty()
}
async function upload(e:Event){
 const input=e.target as HTMLInputElement,file=input.files?.[0]
 if(!file)return
 try{
 const bitmap=await createImageBitmap(file)
 const c=document.createElement('canvas');c.width=c.height=96
 const size=Math.min(bitmap.width,bitmap.height)
 c.getContext('2d')!.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,96,96)
 bitmap.close();form.value.portrait=c.toDataURL();error.value=''
 }catch{error.value='无法读取头像，请换一张图片'}finally{input.value=''}
}
async function send(action:string,data:object){
 if(busy.value)return
 busy.value=true;error.value=message.value=saved.value=''
 try{
 const response=await request(action,data,action==='post'?opts.value:action==='admin/edit'?editOpts.value:undefined)
 const result=await response.json()
 if(!response.ok){error.value=result.error;if(response.status===403)await props.reload();return}
 await props.reload()
 if(action==='admin/logout'){change(0);form.value=empty();title.value=body.value=author.value=parent.value=''}
 else if(action==='admin/actor'){
  const actor=actors.value.find(p=>p.name===form.value.name)
  if(actor){edit(actor);author.value=actor.name}
  message.value='资料已保存'
 }else if(action==='post'){
  saved.value='#t/'+(tab.value===2?parent.value:result.id)
  opts.value=options();message.value='已发布';title.value=body.value='';digest.value=false
  stamp.value=localTime(Math.min(Date.parse(stamp.value+'+08:00')+60000,Date.now()))
 }else if(action==='admin/edit'){editing.value=undefined;message.value='修改已保存'}
 else if(action==='admin/trash'){message.value='回收站已更新'}
 else if(action==='admin/groups'){message.value='身份组已保存';newGroup.value=''}
 else if(action==='admin/digest')message.value='精华标记已更新'
 }catch{error.value='连接失败，请刷新确认'}finally{busy.value=false;key.value=''}
}
function publish(){
 if(tab.value===2&&!selected.value){error.value='请选择主题';return}
 send('post',{asActor:author.value,board:tab.value===2?selected.value!.board:board.value,parent:tab.value===2?parent.value:null,stamp:stamp.value,title:title.value,body:body.value,digest:digest.value,replyto:tab.value===2?target.value:null,quoted:quoted.value})
}
function reply(x:Post){change(2);parent.value=x.id}
</script>
<template>
<section class="manage">
<h2><a class="right" v-if="admin" @click="send('admin/logout',{})">退出管理</a>宽街社区 » 管理中心</h2>
<form v-if="!admin" class="gate" @submit.prevent="send('admin/login',{key:key.trim()})">
<b>站长身份验证</b><p>请输入本机项目目录 .data 下的 admin-key.txt 中的管理密钥。</p>
<input v-model="key" type="password" autocomplete="off" required placeholder="管理密钥"> <button class="send" :disabled="busy">进入后台</button>
</form>
<template v-else>
<div class="tabs"><button v-for="(t,i) in ['虚拟会员','发表主题','代发回复','主题管理','身份组','回收站','刷新事件']" :class="{here:tab===i}" @click="change(i)">{{t}}</button>　<a :href="spaceAdmin">空间管理 »</a></div>
<div v-if="tab===0" class="directory">
<div class="roster"><button @click="edit()">＋ 新建虚拟会员</button>
<input placeholder="搜索会员" v-model="search">
<div><a v-for="p in actors.filter(x=>x.name.includes(search))" :class="{here:form.uid===p.uid}" @click="edit(p)">{{p.name}}<small> #{{p.uid}}</small></a></div></div>
<form class="details" @submit.prevent="send('admin/actor',form)">
<h3>{{form.uid?'编辑资料 · UID '+form.uid:'建立虚拟会员'}}</h3>
<label>用 户 名 <input v-model.trim="form.name" :disabled="!!form.uid" required maxlength="14" placeholder="角色昵称"></label>　创建后不可改名
<label>注册时间 <input type="datetime-local" step="1" v-model="form.joined" required></label><br>
<label>会员等级 <input v-model="form.rank" list="ranks" required maxlength="12"></label><datalist id="ranks"><option v-for="n in ['新手上路','注册会员','中级会员','高级会员','金牌会员','版主','管理员']">{{n}}</option></datalist>　仅用于展示，不授予权限
<div class="pick"><img class="avatar" v-if="form.portrait" :src="form.portrait"><Avatar v-else :n="form.avatar"/>
<button type="button" v-for="i in 12" :class="{chosen:form.avatar===i-1&&!form.portrait}" @click="form.avatar=i-1;form.portrait=''"><Avatar :n="i-1"/></button>
<label>上传头像 <input type="file" accept="image/jpeg,image/png,image/webp" @change="upload"></label></div>
<div class="award"><label v-for="(text,n) in names"><input type="checkbox" :value="n" v-model="form.medals"><Badge :n="n" medal/>{{text}}</label></div>
个人签名　<small>{{form.signature.length}} / 100</small>
<textarea v-model="form.signature" maxlength="100"></textarea>
<button class="send" :disabled="busy">保存会员资料</button>　<a v-if="form.uid" @click="author=form.name;change(1)">用此身份发帖 »</a>
</form></div>
<form v-else-if="tab<3" class="publish" @submit.prevent="publish">
发帖身份 <select v-model="author" required><option v-for="p in actors">{{p.name}}</option></select>　发表时间 <input required type="datetime-local" step="1" v-model="stamp"> <a @click="stamp=localTime()">现在</a>
<p v-if="tab===1">所属版块 <select v-model="board"><option v-for="(a,i) in boards" :value="i">{{a[0]}}</option></select> <input placeholder="主题标题" v-model="title" required maxlength="60" size="42"> <label><input type="checkbox" v-model="digest">设为精华 <img src="/skin/digest.gif" alt="精华"></label></p>
<template v-else><p>回复主题 <select required v-model="parent"><option value="">选择主题</option><option v-for="x in threads" :value="x.id">[{{boards[x.board][0]}}] {{x.title}} · {{x.author}} · {{date(x)}}</option></select></p>
<p>回复楼层 <select v-model="target"><option value="">普通跟帖</option><option v-for="(x,i) in floors" :value="x.id">{{i+1}}# {{x.author}}　{{date(x)}}　{{x.body.slice(0,24)}}</option></select> <label v-if="target"><input type="checkbox" v-model="quoted">引用原文</label></p>
<blockquote v-if="source"><Formatted :text="excerpt(source)"/></blockquote></template>
<Editor v-model="body" @send="publish"/><PostOptions :options="opts" :groups="groups" :reply="tab===2"/><button class="send" :disabled="busy">{{tab===1?'发表主题':'发表回复'}}</button>
</form>
<template v-else-if="tab===3">
<form v-if="editing" class="publish" @submit.prevent="send('admin/edit',{...revision,id:editing.id})">
<h3><a class="right" @click="editing=undefined">« 返回管理列表</a>{{editing.parent?'编辑回复 · '+rootTitle(editing):'编辑主题'}}</h3>
<p>发帖人 <select v-model="revision.asActor"><option v-if="!actors.some(x=>x.name===editing?.author)">{{editing.author}}</option><option v-for="p in actors">{{p.name}}</option></select>　发表时间 <input v-model="revision.stamp" required type="datetime-local" step="1"></p>
<p v-if="!editing.parent">主题标题 <input v-model="revision.title" maxlength="60" size="50" required> <label><input type="checkbox" v-model="revision.digest">精华</label></p>
<Editor v-model="revision.body" @send="send('admin/edit',{...revision,id:editing.id})"/>
<PostOptions :options="editOpts" :groups="groups" :reply="!!editing.parent"/>
<button class="send" :disabled="busy">保存修改</button>　<a @click="editing=undefined">取消</a>
</form>
<div v-else class="manageList">
<input v-model="filter" placeholder="标题、正文或作者"> <select v-model="kind"><option>全部</option><option>主题</option><option>回复</option></select>　共 {{results.length}} 条
<div v-for="x in results" :key="x.id">
<span class="right"><a v-if="!x.parent" @click="reply(x)">回复</a>　<button v-if="!x.parent" @click="send('admin/digest',{id:x.id,digest:!x.digest})">{{x.digest?'取消精华':'设为精华'}}</button> <button @click="revise(x)">编辑</button> <button class="red" @click="trashPost(x)">删除</button></span>
<img v-if="x.digest" src="/skin/digest.gif" alt="精华"><a :href="link(x)">{{x.parent?'[回复] '+rootTitle(x):x.title}}</a>　<small>{{x.author}}　{{date(x)}}</small>
<div class="snippet">{{x.body.slice(0,70)}}　{{x.files.length?'附件 '+x.files.length+' 个':''}} <b v-if="x.audience.length">[限阅]</b></div></div>
</div></template>
<div v-else-if="tab===4" class="directory">
<div class="roster"><input v-model="userFilter" placeholder="查找会员"><div><a v-for="p in users" :class="{here:member===p.name}" @click="assignment(p)">{{p.name}} <small>{{p.virtual?'角色':'会员'}}</small></a></div></div>
<div class="details">
<h3>身份组管理</h3>
<form class="addgroup" @submit.prevent="send('admin/groups',{name:newGroup})"><input v-model.trim="newGroup" required maxlength="16" placeholder="新身份组名称"> <button :disabled="busy">创建身份组</button></form>
<div class="groups"><b v-for="g in groups">{{g.name}}</b></div>
<p>所有登录用户都属于「注册会员」。其他组可以多选，只控制阅读权限，不会授予后台权限。</p>
<h3>{{member?'修改身份组 · '+member:'从左侧选择会员'}}</h3>
<form v-if="member" @submit.prevent="send('admin/groups',{name:member,ids})">
<div class="groups"><label v-for="g in groups.filter(g=>g.id!==1)"><input type="checkbox" v-model="ids" :value="g.id">{{g.name}}</label></div>
<button class="send" :disabled="busy">保存身份组</button></form></div></div>
<RefreshAdmin v-else-if="tab===6" :reload="reload"/>
<div v-else class="manageList">
已删除的主题恢复后，其未单独删除的回复也会恢复。
<div v-for="x in trash"><button class="right" @click="send('admin/trash',{id:x.id,restore:true})">恢复</button>
{{x.parent?'[回复] '+x.body.slice(0,42):x.title}}　<small>{{x.author}}　{{date(x)}}</small></div>
<div v-if="!trash.length">回收站为空</div>
</div>
</template>
<div class="receipt" v-if="error||message"><b :class="{red:error}">{{error||message}}</b>　<a v-if="saved" :href="saved">查看主题 »</a></div>
</section></template>
