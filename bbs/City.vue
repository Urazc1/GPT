<script setup lang="ts">
import {onMounted,ref,watch} from 'vue'
const p=defineProps<{scene:number}>()
const el=ref<HTMLCanvasElement>()
function paint(){
 const wide=p.scene<0,snow=p.scene===1,dusk=p.scene===2
 const c=el.value!, w=c.width=wide?960:360,h=c.height=wide?92:196
 const g=c.getContext('2d')!
 let s=135
 const rand=(n:number)=>Math.floor((s=s*16807%2147483647)/2147483647*n)
 const box=(x:number,y:number,a:number,b:number,f:string)=>{g.fillStyle=f;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
 function line(x:number,y:number,u:number,v:number,f:string,r=1){
 g.strokeStyle=f;g.lineWidth=r;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 function dot(x:number,y:number,r:number,f:string){g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 const sky=g.createLinearGradient(0,0,0,h)
 sky.addColorStop(0,dusk?'#526298':snow?'#739bc4':wide?'#9edafa':'#489ee1')
 sky.addColorStop(.75,dusk?'#ffb477':'#e2f6ff')
 g.fillStyle=sky;g.fillRect(0,0,w,h)
 for(let i=0;i<12;i++){
 const x=rand(w),y=rand(h*.47)+12
 for(let j=0;j<14;j++)dot(x+rand(75),y-rand(7),rand(10)+3,'#ffffff50')
 box(x,y,70,3,'#ffffff96')}
 const ground=wide?87:142
 for(let k=0;k<2;k++)for(let x=0;x<w;){
 let a=10+rand(34),b=rand(wide?39:54)+10-k*9,y=ground-b
 box(x,y,a,b,k?'#80afca':'#acd1e5');box(x,y,a*.7,b,k?'#c2ddeb':'#deeff7')
 for(let j=y+3;j<ground;j+=5)for(let z=x+2;z<x+a*.65;z+=5)box(z,j,3,2,dusk?'#ffdd90':'#7fa9c5')
 x+=a+rand(6)}
 if(wide){
 for(let i=0;i<65;i++)box(682-i*i/450,14+i,1+i*i/225,1,'#547e9c')
 box(682,1,1,32,'#487897');box(676,24,13,4,'#527b94');box(679,29,7,5,'#38658a')
 for(let i=0;i<4;i++){box(508+i*30,45-i%2*11,25,42+i%2*11,'#679abc');for(let j=0;j<6;j++)box(510+i*30+j*4,46-i%2*11,2,40+i%2*11,'#bce6f6')}
 }
 box(0,ground,w,h-ground,snow?'#f1f6f8':'#8996a0')
 if(!wide)for(let i=0;i<4;i++){line(356-i*19,139,150-i*100,200,'#474f53',4);line(356-i*19,138,150-i*100,199,'#d5dae0',1)}
 function tree(x:number,y:number,r:number){
 box(x-2,y,4,ground-y,'#445456')
 const colors=snow?['#7895b0','#a3bcd0','#d6e6f3','#f4fbff']:dusk?['#414456','#66515a','#b56845','#f49e49']:['#266455','#408447','#79ae43','#b7d856']
 for(let i=0;i<90;i++){const a=rand(r*2)-r,b=rand(r*2)-r;if(a*a+b*b<r*r)dot(x+a,y+b,r*.32,colors[Math.min(3,Math.max(0,Math.floor(1.5-b/r*2+rand(2)-.5)))])}}
 for(let x=0;x<w;x+=wide?16:28)tree(x,ground-9-rand(10),wide?8+rand(8):15+rand(13))
 if(!wide){tree(20,69,58);tree(341,73,46)}
 const wire=wide?'#537c93':'#263c50'
 for(const x of wide?[440,738,925]:[48,306]){
 box(x,wide?19:7,wide?2:4,ground,wire)
 line(x-31,24,x+35,24,wire,2);line(x,12,x+32,24,wire)}
 line(0,0,w,34,wire);line(0,42,w,4,wire);line(0,29,w,15,wire)
 g.save();g.translate(wide?769:69,wide?44:68);g.scale(wide?.58:1.15,wide?.58:1.15)
 const green=dusk?'#ac4331':'#187456',cream='#fff1c7'
 line(34,3,65,-18,wire,3);line(65,-18,43,-36,wire,2);line(32,-36,55,-36,wire,2)
 box(5,66,184,9,'#263a3b')
 for(let i of [14,49,79,158,182])dot(i,73,6,'#29343a')
 g.transform(1,0,-.03,.86,0,7)
 box(57,1,140,71,green);box(57,2,140,43,'#dfd7af');box(56,-2,140,6,'#455657')
 for(let i=0;i<11;i++){let x=60+i*12;box(x,10,10,29,'#2c4753');box(x+1,12,8,11,'#6296a9');box(x+2,26,6,10,'#436877')}
 box(60,47,136,2,cream)
 for(let x of [62,171]){box(x,8,20,63,'#274f48');for(let j of [1,10]){box(x+j,10,8,58,'#577465');box(x+j,12,7,26,'#263948')}}
 g.restore()
 g.save();g.translate(wide?769:69,wide?44:68);g.scale(wide?.58:1.15,wide?.58:1.15)
 box(1,4,62,68,green);box(1,4,62,41,cream);box(4,0,56,5,'#36464c');box(0,5,64,3,'#687675')
 box(15,3,34,10,'#242f37');g.fillStyle=cream;g.font='bold 10px Arial';g.fillText('54',26,12)
 for(let i of [4,33]){box(i,15,26,25,'#233945');box(i+2,16,22,18,'#699caa');box(i+2,27,22,9,'#355868');line(i+3,34,i+15,17,'#a1c8cf',2)}
 box(1,47,62,2,cream);box(0,69,64,5,'#273c3c')
 for(let x of [9,54]){dot(x,58,5,'#344745');dot(x,58,3.5,'#fff3ae')}
 g.fillStyle=cream;g.font='8px Arial';g.fillText('203',24,60);g.restore()
 if(wide){const fade=g.createLinearGradient(0,0,540,0);fade.addColorStop(0,'#f3fbff');fade.addColorStop(.45,'#eefaff');fade.addColorStop(1,'#e9faff00');g.fillStyle=fade;g.fillRect(0,0,w,h)}
 if(snow)for(let i=0;i<230;i++)dot(rand(w),rand(h),1,'#ffffffbc')
}
onMounted(paint);watch(()=>p.scene,paint)
</script>
<template><canvas ref="el" aria-label="长春有轨电车街景插画"></canvas></template>
