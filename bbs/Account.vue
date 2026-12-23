<script setup lang="ts">
import {ref,onMounted} from 'vue'
import {request} from './forum'
const props=defineProps<{register:boolean}>()
const emit=defineEmits(['done'])
const name=ref(''),password=ref(''),repeat=ref(''),answer=ref(''),id=ref(''),image=ref(''),problem=ref(''),busy=ref(false),agreed=ref(false),remember=ref(false)
let serial=0
async function refresh(){
 const turn=++serial
 answer.value=id.value=image.value=''
 try{
  const r=await fetch('/api/captcha')
  if(!r.ok)throw Error()
  const result=await r.json()
  if(turn===serial){id.value=result.id;image.value=result.image}
 }catch{problem.value='验证码加载失败，请点击换一张'}
}
onMounted(refresh)
async function submit(){
 if(busy.value)return
 if(props.register&&password.value!==repeat.value){problem.value='两次密码不一致';return}
 busy.value=true;problem.value=''
 try{
  const r=await request(props.register?'register':'login',{name:name.value,password:password.value,challenge:id.value,answer:answer.value,remember:remember.value})
  if(!r.ok){problem.value=(await r.json()).error;await refresh();return}
  emit('done')
 }catch{problem.value='连接失败，请重新提交';refresh()}finally{busy.value=false}
}
</script>
<template>
<div class="crumb"><a href="#home">宽街社区</a> » {{register?'注册新会员':'会员登录'}}</div>
<section class="passport"><h2>{{register?'注册新会员':'会员登录'}}</h2>
<div class="passportSide"><h3>{{register?'已经有账号？':'还没有账号？'}}</h3>
<a class="switch" :href="register?'#login':'#register'">{{register?'直接登录':'立即注册'}}</a>
<p>成为宽街会员，参与版块讨论，上传图片和音乐，设置你的头像和签名。</p>
<a href="#home">« 返回论坛首页</a></div>
<form class="accountForm" @submit.prevent="submit">
<h3>{{register?'填写注册资料':'欢迎回来，请输入用户名和密码'}}</h3>
<div><label for="username">用户名</label><input id="username" v-model.trim="name" autocomplete="username" required minlength="2" maxlength="14"><small v-if="register">2 至 14 个字符，请用虚构昵称</small></div>
<div><label for="pass">密　码</label><input id="pass" type="password" v-model="password" :autocomplete="register?'new-password':'current-password'" required minlength="8" maxlength="128"><small v-if="register">请用 8 位以上的专用测试密码</small></div>
<div v-if="register"><label for="repeat">确认密码</label><input id="repeat" type="password" v-model="repeat" autocomplete="new-password" required><small v-if="repeat&&repeat!==password" class="red">两次输入不同</small></div>
<div class="challenge"><label for="verify">验证码</label><input id="verify" v-model.trim="answer" required minlength="4" maxlength="4" autocomplete="off"><a @click="refresh"><img v-if="image" :src="image" alt="验证码图片">换一张</a></div>
<div class="indented"><template v-if="register"><details><summary>宽街社区注册协议</summary>仅供虚构内容测试。请勿使用真实身份资料或常用密码，不上传私人资料和未获授权的文件。昵称和帖子通过未加密连接存入远端测试库。</details>
<label><input type="checkbox" required v-model="agreed"> 我已阅读并同意社区注册协议</label></template>
<label v-else><input type="checkbox" v-model="remember"> 自动登录（7 天）</label></div>
<div class="indented"><button class="send" :disabled="busy||!id">{{register?'提交注册':'登 录'}}</button>　<span class="red">{{problem}}</span></div>
<small>本论坛为虚构测试环境，请勿使用真实个人信息。</small></form>
</section></template>
