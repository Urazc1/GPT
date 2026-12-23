import {randomBytes,timingSafeEqual} from 'node:crypto'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
const random=()=>randomBytes(24).toString('hex')
export function chinaTime(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(value))return null
 const local=value.length===16?value+':00':value
 const time=Date.parse(local+'+08:00')
 if(!Number.isFinite(time)||new Date(time+28800000).toISOString().slice(0,19)!==local||time>Date.now()||time<0)return null
 return new Date(time).toISOString()
}

export function management(app,test){
 const keyfile=test?'.data/local-admin-key.txt':'.data/admin-key.txt'
 if(!existsSync(keyfile))writeFileSync(keyfile,random(),{flag:'wx',mode:0o600})
 const key=readFileSync(keyfile,'utf8').trim()
 if(key.length<24)throw Error('管理密钥过短')
 const sessions=new Map()
 function prune(map,limit){
  for(const [id,x] of map)if(x.exp<Date.now())map.delete(id)
  while(map.size>=limit)map.delete(map.keys().next().value)
 }
 const sid=req=>req.headers.cookie?.match(/(?:^|; *)kj_space_admin=([a-f0-9]{48})(?:;|$)/)?.[1]
 const admin=req=>sessions.get(sid(req))?.exp>Date.now()
 const reject=res=>res.code(403).send({error:'请先验证管理密钥'})
 const cookie=(token,ttl)=>'kj_space_admin='+token+'; HttpOnly; SameSite=Strict; Max-Age='+ttl+'; Path=/api'
 app.post('/api/admin/login',async(req,res)=>{
   const value=req.body?.key
   if(typeof value!=='string'||Buffer.byteLength(value)!==Buffer.byteLength(key)||!timingSafeEqual(Buffer.from(value),Buffer.from(key)))return reject(res)
   const token=random()
   prune(sessions,16)
   sessions.set(token,{exp:Date.now()+8*3600000})
   return res.header('Set-Cookie',cookie(token,28800)).send({ok:true})
 })
 app.post('/api/admin/logout',async(req,res)=>{
   sessions.delete(sid(req))
   return res.header('Set-Cookie',cookie('',0)).send({ok:true})
 })

 return admin
}
