import {createRequire} from 'node:module'
const {createCanvas,Path2D}=createRequire(new URL('./package.json',import.meta.url))('@napi-rs/canvas')
export function draw(theme,photo=-1){
 const night=theme==='night',pink=theme==='pink',sea=theme==='sea'
 const w=1600,h=290,c=createCanvas(w*1.5,h*1.5),g=c.getContext('2d')
 g.scale(1.5,1.5)
 let s=247+photo*23
 const rand=n=>((s=s*16807%2147483647)/2147483647)*n
 const rect=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)}
 const circle=(x,y,r,f)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=f;g.fill()}
 const path=(d,f,b,width=1)=>{const p=new Path2D(d);if(f){g.fillStyle=f;g.fill(p)}if(b){g.strokeStyle=b;g.lineWidth=width;g.stroke(p)}}
 const grad=(y,y2,list)=>{const z=g.createLinearGradient(0,y,0,y2);list.forEach((v,i)=>z.addColorStop(i/(list.length-1),v));return z}
 const colors=night?['#101737','#233768','#515898','#dc92a0','#ffddae']:pink?['#a05e88','#d990a4','#f4b4a4','#ffdcaa','#fff3bc']:sea?['#297fad','#53b7da','#8cd8e6','#e0f6e5','#fbf0c3']:['#418d96','#76b8b4','#b1d9bf','#ffe6ae','#fff3cb']
 rect(0,0,w,h,grad(0,280,colors))
 if(night){
  for(let i=0;i<840;i++){const x=rand(w),y=rand(185),r=rand(1.25);circle(x,y,r,'rgba(255,255,250,'+rand(.9)+')');if(i%27===0){path('M-5 0L-1 -1L0 -6L1 -1L5 0L1 1L0 6L-1 1Z'.replace(/^M/,'M'),'#fff9ce');rect(x-3,y,7,.8,'#fff7e6');rect(x,y-3,.8,7,'white')}}
  const glow=g.createRadialGradient(975,72,5,975,72,95);glow.addColorStop(0,'#fff1bb60');glow.addColorStop(1,'#fae3fc00');circle(975,72,95,glow)
  path('M981 43 A29 29 0 1 0 999 91 A33 33 0 0 1 981 43','#fff9cc')
 }else{
  for(let j=0;j<11;j++){const x=rand(w),y=50+rand(115);for(let i=0;i<35;i++)circle(x+rand(220),y-rand(18),rand(30),'#fff9e323')}
  circle(975,95,43,'#fff7ca')
  for(let i=0;i<6;i++){const x=850+rand(290),y=30+rand(70);path('M'+x+' '+y+'q8 -3 12 3q3 -9 12 -8',null,'#133f48a1',1.5)}
 }
 for(let k=0;k<3;k++){
  const ink=night?['#77709f','#3a4271','#1a2748'][k]:pink?['#cf8485','#994e6d','#523451'][k]:['#83af9a','#477e7d','#1e5360'][k]
  for(let x=0;x<w;){
   const a=10+rand(42),y=125+k*39+rand(62)+Math.sin(x*.02)*10
   rect(x,y,a,290-y,ink)
   if(rand(1)>.6){rect(x+4,y-6,a*.4,8,ink);rect(x+7,y-22,1,22,ink)}
   for(let i=x+4;i<x+a-5;i+=7)for(let j=y+5;j<275;j+=9)if(rand(1)>.48)rect(i,j,4,4,rand(1)>.58?'#ffe5a6c4':'#c3e4ff42')
   x+=a+rand(5)
  }
 }
 const dark=night?'#101830':pink?'#422c46':'#153e49'
 for(const x of [223,1328,1510]){
  rect(x,48,7,232,dark);rect(x-28,58,62,4,dark)
  for(let i=-2;i<=2;i++)rect(x+i*12,53,5,6,dark)
 }
 for(let i=0;i<3;i++)path('M0 '+(90+i*12)+'Q100 101 220 '+(53+i*7)+'Q425 165 697 200 M1600 '+(98+i*8)+'Q1420 114 1330 '+(54+i*7)+'Q1180 120 957 145',null,dark,1.4)
 g.setLineDash([4,5]);path('M629 131C767 202 857 62 802 72C745 86 823 151 900 61',null,'#fff8decc',1.5);g.setLineDash([])
 path('M884 56L933 37L911 75L905 60L895 66Z','#fffef2')
 path('M895 66L896 57L933 37L905 60Z','#a6bedb')
 if(!night){
  g.save();g.translate(881,136)
  path('M61 19L117 -22L152 14M111 -22L140 -22',null,dark,4)
  rect(3,21,313,102,'#28584c');rect(0,19,316,65,'#fbe2b3')
  rect(0,15,316,8,'#4d574a');rect(0,85,316,3,'#fce2b0');rect(0,115,316,9,dark)
  for(let i=0;i<11;i++){const x=6+i*28;rect(x,34,24,43,'#203e46');rect(x+2,36,20,20,'#71948d');rect(x+2,58,20,15,'#3d6261');path('M'+(x+2)+' 55l14 -19h4l-14 19Z','#ffffff63')}
  rect(75,27,34,88,'#263e39');rect(80,34,10,70,'#c4b18a');rect(94,34,10,70,'#c4b18a')
  rect(8,17,51,15,dark);g.font='bold 14px Arial';g.fillStyle='#fcffde';g.fillText('54',24,29)
  for(let x of [15,53])circle(x,98,6,'#fffac5')
  g.restore()
  for(let i=0;i<1600;i++){const x=rand(w);if(x<290||x>1230||i%5===0)circle(x,246+rand(45),3+rand(15),['#295747','#46735a','#729044','#97a95e'][i%4])}
 }
 rect(0,245,w,45,dark);rect(0,240,w,5,'#0e2033')
 if(night){
  g.save();g.translate(1123,200);g.rotate(.37)
  path('M-7 -32L-5 -135L-12 -155L7 -168L11 -139L6 -118L6 -31Q38 -25 30 -3Q25 8 37 18Q58 62 0 69Q-58 62 -37 18Q-25 8 -30 -3Q-38 -25 -7 -32Z','#dd9856',dark,5)
  rect(-6,-129,12,127,'#533333');circle(0,7,15,'#f9bc69');circle(0,7,12,'#241c2d');rect(-15,35,30,6,'#4d262b')
  for(let i=0;i<5;i++)rect(i*2-4,-141,.65,179,'#ffecad')
  g.restore()
 }
 g.save();g.translate(night?1023:1235,156)
 path('M17 95Q70 112 76 92Q76 83 67 86Q69 92 33 84Z','#eecca5')
 path('M-16 90Q-30 56 -9 35Q-24 26 -15 -4L0 7L16 6L31 -6Q39 23 23 36Q43 65 32 90Z','#fff3d4',dark,2)
 path('M-15 2L-7 9L-14 15ZM28 1L22 9L29 13Z','#f8a59a')
 path('M-15 39Q6 49 28 37L28 45Q4 57 -15 47Z','#c74548')
 path('M-9 23q4 4 8 0m11 0q4 4 8 0M3 27l2 1 2-1',null,dark,2)
 if(night){path('M-16 19C-20 -24 37 -21 32 20',null,dark,5);for(let x of [-21,25]){rect(x,14,13,18,dark);rect(x+3,15,6,16,'#9a999f')}}
 g.restore()
 for(let i=0;i<130;i++){const x=rand(w);if(x<300||x>1300)circle(x,rand(280),rand(15),'#fff6bf24')}
 return c
}
export function samplePhoto(slug,n){
 const c=createCanvas(660,460),g=c.getContext('2d'),lin=slug==='lin'
 const src=draw((lin?['night','pink','night']:['green','pink','sea'])[n],n)
 g.drawImage(src,(lin?[1200,120,1300]:[1170,1300,930])[n],0,625,435,0,0,660,460)
 if(lin&&n!==1){
  g.fillStyle='#45383a';g.fillRect(0,0,660,460)
  for(let i=0;i<55;i++){g.fillStyle='rgba(236,173,94,.10)';g.fillRect(0,i*10,660,2+i%6)}
  g.translate(70,116);g.rotate(-.11);g.fillStyle='#15151a';g.fillRect(0,0,480,280);g.fillStyle='#f2e6cb';g.fillRect(18,12,444,209)
  g.fillStyle=n?'#4b92a2':'#d45837';g.fillRect(18,88,444,50);g.fillStyle='#201e21';g.font='bold 34px Arial';g.fillText(n?'B    PLAYBACK':'A    DEMO   01',40,65)
  g.fillRect(60,108,360,80)
  for(const x of [110,370]){g.beginPath();g.arc(x,148,28,0,7);g.strokeStyle='#f7f6ea';g.lineWidth=12;g.stroke()}
 }
 return {mime:'image/jpeg',bytes:c.toBuffer('image/jpeg',88)}
}
