export const faces=['微笑','大笑','害羞','惊讶','汗','酷','调皮','爱心','难过','生气','偷笑','大哭']
export const tags:Record<string,string>={b:'strong',i:'em',u:'u',color:'span',quote:'blockquote'}
export function parse(source:string,depth=0):any[]{
 if(depth>5)return [source]
 const re=/\[(b|i|u|color|quote)\]([\s\S]*?)\[\/\1\]|\[([\u4e00-\u9fff]{1,4})\]/g
 let pos=0,parts:any[]=[]
 for(const m of source.matchAll(re)){
   if(m.index!>pos)parts.push(source.slice(pos,m.index))
   const n=faces.indexOf(m[3])
   parts.push(m[1]?{tag:tags[m[1]],content:m[2]}:n>=0?{n}:m[0])
   pos=m.index!+m[0].length
 }
 parts.push(source.slice(pos))
 return parts
}
