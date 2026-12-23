import {createCanvas} from '@napi-rs/canvas'
import gifenc from 'gifenc'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('public/skin',{recursive:true})
const strips=[{"colors":["#d4ebfa","#f4f9fc"],"h":430},{"colors":["#53c9ff","#0758ac"],"h":47},{"colors":["#56aae9","#2383ce","#1676bb","#1267ad"],"h":38},{"colors":["#fff","#eaf6ff"],"h":36},{"colors":["white","#d5ebfb"],"h":26},{"colors":["#ffc95a","#f6800b"],"h":30},{"colors":["#f7fcff","#e5f1fa"],"h":42},{"colors":["#f2faff","#d3e9fa"],"h":33},{"colors":["#69b9ec","#3189cd","#1978be","#2b91d7"],"h":30},{"colors":["#88c35c","#43912b"],"h":30},{"colors":["white","#e4edf6"],"h":34}]
strips.forEach(({colors,h},i)=>{
 const c=createCanvas(2,h),g=c.getContext('2d'),fill=g.createLinearGradient(0,0,0,h)
 colors.forEach((color,j)=>fill.addColorStop(colors.length===2?j:[0,.48,.50,1][j],color))
 g.fillStyle=fill;g.fillRect(0,0,2,h)
 writeFileSync('public/skin/strip'+i+'.png',c.toBuffer('image/png'))
})
const gif=gifenc.GIFEncoder(),w=41,h=16
for(let i=0;i<10;i++){
 const g=createCanvas(w,h).getContext('2d')
 g.fillStyle='#bb2906';g.fillRect(0,0,w,h)
 g.fillStyle='#ff873a';g.fillRect(1,1,w-2,6)
 g.fillStyle='#e83a06';g.fillRect(1,7,w-2,8)
 g.font='bold 12px "Microsoft YaHei"';g.fillStyle='white';g.fillText('精华',14,12)
 g.fillStyle='#fff27d';g.font='12px Arial';g.fillText('★',1,12)
 g.fillStyle='#ffffff66';g.beginPath();g.moveTo(i*6-9,1);g.lineTo(i*6-4,1);g.lineTo(i*6-11,15);g.lineTo(i*6-16,15);g.fill()
 const pixels=g.getImageData(0,0,w,h).data
 const palette=gifenc.quantize(pixels,64)
 gif.writeFrame(gifenc.applyPalette(pixels,palette),w,h,{palette,delay:i===9?1550:90,repeat:0})
}
gif.finish()
writeFileSync('public/skin/digest.gif',gif.bytes())
