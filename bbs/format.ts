export const faces=['微笑','大笑','害羞','惊讶','汗','酷','调皮','爱心','难过','生气','偷笑','大哭']
// PCBeta 兔斯基，按回复选单 {:7_423:} 至 {:7_507:} 的顺序排列。
export const tuzki=[
 32,14,29,22,42,56,63,66,4,19,69,57,36,7,60,53,72,64,52,23,62,65,31,38,8,79,28,16,27,50,61,10,76,37,5,55,67,1,74,35,
 45,41,24,49,25,43,12,59,47,33,30,48,83,80,46,85,9,44,81,75,40,26,11,6,58,73,34,3,18,51,71,78,77,17,54,70,82,13,39,15,
 68,2,21,84,20
]
export const stickerUrl=(id:number)=>'/smiley/tusij/icon'+id+'.gif'
export const tags:Record<string,string>={b:'strong',i:'em',u:'u',color:'span',quote:'blockquote',code:'code'}
export function parse(source:string,depth=0):any[]{
 if(depth>5)return [source]
 const re=/\[(b|i|u|color|quote|code|url)\]([\s\S]*?)\[\/\1\]|\[([\u4e00-\u9fff]{1,4})\]|\{:7_(\d{3}):\}/g
 let pos=0,parts:any[]=[]
 for(const m of source.matchAll(re)){
   if(m.index!>pos)parts.push(source.slice(pos,m.index))
   const n=faces.indexOf(m[3])
   if(m[4]){
     const icon=tuzki[Number(m[4])-423]
     parts.push(icon?{icon,code:m[0]}:m[0])
   }else if(m[1]==='url'){
     parts.push(/^https?:\/\/[^\s<>]+$/i.test(m[2])?{href:m[2]}:m[0])
   }else parts.push(m[1]?{tag:tags[m[1]],content:m[2]}:n>=0?{n}:m[0])
   pos=m.index!+m[0].length
 }
 parts.push(source.slice(pos))
 return parts
}
