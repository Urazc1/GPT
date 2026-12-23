export type Post={comments?:{id:number,author:string,stamp:string,body:string}[],audience:number[],files:Attachment[],removed:number,id:string,parent:string|null,board:number,title:string,author:string,body:string,stamp:string,pic:number|null,views:number,quoted:number,replyto:string|null,digest:number}
export type Profile={groups?:number[],name:string,uid:number,joined:string,signature:string,avatar:number,virtual?:boolean,portrait?:string,medals?:number[],rank?:string}
export const localTime=(stamp=Date.now())=>new Date(stamp+28800000).toISOString().slice(0,19)
export const date=(x:{stamp:string})=>localTime(Date.parse(x.stamp)).replace('T',' ').slice(0,16)
export const link=(x:Post)=>'#t/'+(x.parent||x.id)
export const excerpt=(x:Post)=>{const text=x.body.replace(/\[quote\][\s\S]*?\[\/quote\]/gi,'').trim()||'（引用内容）';return text.length>240?text.slice(0,240)+'…':text}

export type Attachment={id:string,name:string,size:number,mime:string,downloads:number}
export type Group={id:number,name:string}
export const options=()=>({files:[] as File[],audience:[] as number[],keep:[] as Attachment[]})
export type Options=ReturnType<typeof options>
export function request(action:string,payload:object,o?:Options){
 if(!o)return fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 const form=new FormData()
 form.append('payload',JSON.stringify({...payload,audience:o.audience,keep:o.keep.map(f=>f.id)}))
 for(const file of o.files)form.append('file',file,file.name)
 return fetch('/api/'+action,{method:'POST',body:form})
}
export const size=(n:number)=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB'
