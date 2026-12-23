<script setup>
import {ref,computed,onMounted} from 'vue'
const forumAdmin='http://'+location.hostname+':3100/#admin'
const roles=ref([]),rooms=ref([]),slug=ref('lin'),tab=ref('settings'),profile=ref({}),entry=ref({}),files=ref([]),person=ref(''),loading=ref(false),error=ref(''),info=ref(''),verified=ref(false),key=ref(''),pick=ref(),photo=ref(),music=ref()
const room=computed(()=>rooms.value.find(x=>x.slug===slug.value))
const labels={settings:'空间装扮与权限',say:'说说',blog:'日志',album:'相册',note:'留言板'}
const themeNames={night:'黑白旋律',green:'光轨 54',pink:'夕照晚风',sea:'晴空海蓝'}
const now=()=>new Date(Date.now()+28800000).toISOString().slice(0,19)
const draftTime=ref('2011-11-14T18:30:00')
const candidates=computed(()=>roles.value.filter(x=>!rooms.value.some(r=>r.uid===x.uid)))
const owner=uid=>roles.value.find(x=>x.uid===uid)?.name
const photos=album=>room.value.files.filter(f=>f.owner===album)
async function getRooms(){
 const r=await fetch('/api/admin/spaces')
 if(!r.ok){verified.value=false;return}
 const data=await r.json()
 roles.value=data.people;rooms.value=data.rooms;verified.value=true
}
function reset(kind=tab.value,x=null){
 tab.value=kind;info.value=error.value='';photo.value=null
 profile.value={...room.value?.config,answers:'',removeBanner:false,removeTrack:false}
 entry.value=x?{...x}:{kind,stamp:draftTime.value,title:'',body:'',author:roles.value.find(u=>u.uid!==room.value?.uid)?.uid}
 files.value=[];if(music.value)music.value.value='';if(pick.value)pick.value.value=''
}
async function login(){
 const r=await fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:key.value.trim()})})
 key.value=''
 if(!r.ok){error.value='管理密钥无效';return}
 await init()
}
async function init(){try{await getRooms();if(verified.value)reset('settings')}catch{error.value='空间服务没有响应'}}
onMounted(init)
async function logout(){await fetch('/api/admin/logout',{method:'POST'});rooms.value=[];roles.value=[];verified.value=false;error.value=info.value=''}
async function submit(action,payload={}){
 if(loading.value)return
 error.value=info.value=''
 if(action==='remove'&&!window.confirm('确定删除这项内容？删除相册会同时删除其中的照片，无法恢复。'))return
 loading.value=true
 try{
 const form=new FormData()
 const record={...payload,action,slug:slug.value}
 form.append('payload',JSON.stringify(record))
 if(action==='settings'&&music.value?.files[0])form.append('music',music.value.files[0])
 if(action==='settings'||action==='entry')for(const f of files.value)form.append('image',f,f.name)
 const r=await fetch('/api/admin/spaces',{method:'POST',body:form})
 const data=await r.json()
 if(!r.ok){if(r.status===403)verified.value=false;error.value=data.error;return}
 if(action==='entry')draftTime.value=entry.value.stamp
 await getRooms()
 if(action==='create'){slug.value=data.slug;person.value='';reset('settings')}
 else if(tab.value==='album'&&action!=='settings'){
 const id=action==='entry'?data.id:entry.value.id
 reset('album',room.value.entries.find(x=>x.id===id))
 }else reset()
 info.value=action==='remove'?'已经删除':action==='create'?'已开通，初始权限为仅自己可见。':'保存成功'
 }catch{error.value='提交失败，请刷新确认。'}finally{loading.value=false}
}
function choose(e){files.value=Array.from(e.target.files)}
</script>
<template>
<div class="wrap manage">
<h2><a class="right" :href="forumAdmin">返回论坛管理中心</a>个人空间管理</h2>
<form class="key" v-if="!verified" @submit.prevent="login"><h3>站长身份验证</h3><p>使用空间独立管理密钥，访客浏览无需登录。</p><input type="password" v-model="key" placeholder="管理密钥" required> <button>进入后台</button></form>
<template v-else-if="room">
<div class="owners"><a class="right" @click="logout">退出管理</a>
当前空间 <select v-model="slug" @change="reset('settings')"><option v-for="r in rooms" :value="r.slug">{{owner(r.uid)}}</option></select>
<a :href="'/space/#'+slug" target="_blank">访客页面 ↗</a>　<a :href="'/space/?preview=1#'+slug" target="_blank">管理员预览 ↗</a>
　<select v-model="person"><option value="">其他虚拟会员</option><option v-for="p in candidates" :value="p.uid">{{p.name}}</option></select><button :disabled="!person||loading" @click="submit('create',{uid:person})">开通空间</button></div>
<div class="tabs"><button v-for="(label,k) in labels" :class="{chosen:k===tab}" @click="reset(k)">{{label}}</button></div>
<form v-if="tab==='settings'" class="form" @submit.prevent="submit('settings',profile)">
<label>空间名称<input required maxlength="40" v-model="profile.title"></label>
<label>空间寄语<input maxlength="90" v-model="profile.motto"></label>
<label>个人说明<textarea maxlength="160" v-model="profile.intro"></textarea></label>
<div class="themes"><a v-for="(name,t) in themeNames" :class="{selected:profile.theme===t}" @click="profile.theme=t"><img :src="t==='night'?'/space/silhouette.png':t==='green'?'/space/speed.png':'/space/'+t+'.jpg'">{{name}}</a></div>
<label v-if="['night','green'].includes(profile.theme)">页面风格<select :value="profile.period===false?'original':'retro'" @change="profile.period=$event.target.value==='retro'"><option value="retro">经典个性装扮</option><option value="original">原版插画布局</option></select></label>
<label>自定义横幅<input ref="pick" type="file" accept="image/jpeg,image/png,image/webp,image/gif" @change="choose"></label>
<div class="offset">建议使用 1600 × 290 的横图。<label v-if="room.files.some(f=>f.kind==='banner')"><input type="checkbox" v-model="profile.removeBanner"> 移除现有横幅</label></div>
<label>模块布局<select v-model="profile.layout"><option value="left">资料在左侧</option><option value="right">资料在右侧</option></select></label>
<label>底色浓度<input type="range" min="65" max="100" v-model.number="profile.opacity"> {{profile.opacity}}%</label>
<label>标题颜色<input type="color" :value="profile.accent||'#315577'" @input="profile.accent=$event.target.value"> <a @click.prevent="profile.accent=''">恢复主题色</a></label>
<label>音乐标题<input maxlength="60" v-model="profile.track" placeholder="留空隐藏播放器"></label>
<label>背景音乐<input type="file" ref="music" accept=".mp3,.wav,.ogg,.m4a,.flac"></label>
<div class="offset">单曲上限 20 MB，访客点击播放。未上传时使用内置试听曲。<label v-if="room.files.some(f=>f.kind==='song')"><input v-model="profile.removeTrack" type="checkbox"> 移除已上传的音乐</label></div>
<hr>
<label>访问权限<select v-model="profile.mode"><option value="open">所有人可见</option><option value="question">答对问题可访</option><option value="private">仅自己可见</option></select></label>
<template v-if="profile.mode==='question'"><label>访问问题<input required maxlength="90" v-model="profile.question"></label>
<label>正确答案<input maxlength="360" placeholder="留空沿用原答案。多个答案用 | 隔开" v-model="profile.answers"></label>
<div class="offset">修改问题或切换到答题访问时须填写新答案。修改验证设置后访客需重新验证。</div></template>
<button class="save" :disabled="loading">保存空间设置</button>
</form>
<div v-else class="editing"><form class="form" @submit.prevent="submit('entry',entry)">
<h3>{{entry.id?'编辑':'新增'}}{{labels[tab]}} <a v-if="entry.id" @click="reset()">＋ 新建</a></h3>
<label v-if="tab==='note'">留言人<select v-model="entry.author" required><option v-for="p in roles" :value="p.uid">{{p.name}}</option></select></label>
<label v-if="tab==='blog'||tab==='album'">{{tab==='blog'?'日志标题':'相册名称'}}<input required v-model="entry.title" maxlength="100"></label>
<label>北京时间<input type="datetime-local" v-model="entry.stamp" required step="1"> <a @click.prevent="entry.stamp=now()">现在</a></label>
<label>{{tab==='album'?'相册说明':'内容'}}<textarea :class="{long:tab==='blog'}" v-model="entry.body" :required="tab!=='album'" maxlength="20000"></textarea></label>
<template v-if="tab==='album'"><label>添加照片<input ref="pick" multiple type="file" accept="image/jpeg,image/png,image/webp,image/gif" @change="choose"></label><div class="offset">每次最多 6 张，每张 20 MB 以内，合计 40 MB。新照片默认使用相册时间，保存后可单独修改。</div></template>
<button class="save" :disabled="loading">{{entry.id?'保存修改':'发表'+labels[tab]}}</button>
</form>
<div v-if="tab==='album'&&entry.id" class="photoeditor">
<div v-for="f in photos(entry.id)"><img :src="'/api/space/'+slug+'/file/'+f.id+'?preview=1'"><span>{{f.title}}　{{f.stamp.replace('T',' ')}}</span>　<a @click="photo={...f}">修改说明与时间</a>　<a @click="submit('remove',{id:f.id})">删除</a>
<form v-if="photo?.id===f.id" @submit.prevent="submit('photo',photo)"><input v-model="photo.title" maxlength="100"><input type="datetime-local" v-model="photo.stamp" step="1" required><button :disabled="loading">保存照片</button></form></div></div>
<h3>已发布的{{labels[tab]}}</h3>
<div v-for="x in room.entries.filter(x=>x.kind===tab)" class="record"><span class="right"><a @click="reset(tab,x)">{{tab==='album'?'管理照片 / 编辑':'编辑'}}</a>　<a @click="submit('remove',{id:x.id})">删除</a></span>{{x.stamp.replace('T',' ')}}　{{owner(x.author)}}　{{(x.title||x.body).slice(0,35)}}</div></div>
</template><div v-if="info||error" class="feedback" :class="{warn:error}">{{error||info}}</div>
</div></template>
