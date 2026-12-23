import {refreshEvent} from './refresh-event.mjs'
import {registerSocial} from './social.mjs'
import {management} from './management.mjs'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {createCanvas,loadImage} from '@napi-rs/canvas'

async function decodePortrait(value){
 if(typeof value!=='string'||!value.startsWith('data:image/png;base64,'))return
 const bytes=Buffer.from(value.slice(22),'base64')
 if(bytes.length<33||bytes.subarray(0,16).toString('hex')!=='89504e470d0a1a0a0000000d49484452'||bytes.readUInt32BE(16)!==240||bytes.readUInt32BE(20)!==240)return
 try{
  const image=await loadImage(bytes)
  if(image.width!==240||image.height!==240)return
  const canvas=createCanvas(240,240)
  canvas.getContext('2d').drawImage(image,0,0)
  return canvas.toBuffer('image/png')
 }catch{return}
}
const derive=promisify(scrypt)
const digest=s=>createHash('sha256').update(s).digest('hex')
const age=7*86400
export function members(app,query,remote,boards){
 mkdirSync('.data',{recursive:true})
 const db=new DatabaseSync(remote?'.data/members.db':'.data/local-members.db')
 db.exec(`CREATE TABLE IF NOT EXISTS members(
 id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,salt TEXT,hash BLOB,
 avatar INTEGER,signature TEXT DEFAULT '',joined TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expires INTEGER)`)
 db.exec('CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,post TEXT NOT NULL,author TEXT NOT NULL,stamp TEXT NOT NULL,body TEXT NOT NULL); CREATE INDEX IF NOT EXISTS comments_post ON comments(post)')
 const comments={
  forPost:db.prepare('SELECT id,author,stamp,body FROM comments WHERE post=? ORDER BY id'),
  add:db.prepare('INSERT INTO comments(post,author,stamp,body) VALUES(?,?,?,?)')
 }
 const managementApi=management(app,db,remote,boards,query)
 const find=db.prepare('SELECT name FROM members JOIN sessions ON members.id=sessions.uid WHERE token=? AND expires>?')
 const token=req=>digest(req.headers.cookie?.match(/(?:^|; *)kj_sid=([a-f0-9]{64})(?:;|$)/)?.[1]||'')
 const current=req=>find.get(token(req),Date.now())?.name
 const revoke=req=>db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(token(req),Date.now())
 db.exec('CREATE TABLE IF NOT EXISTS member_portraits(uid INTEGER PRIMARY KEY REFERENCES members(id),key TEXT UNIQUE NOT NULL,png BLOB NOT NULL)')
 const profiles=()=>db.prepare(`SELECT id+10000 AS uid,name,avatar,signature,joined,'/api/avatar/'||p.key AS portrait
  FROM members m LEFT JOIN member_portraits p ON m.id=p.uid`).all()
 const cookie=(value,ttl)=>'kj_sid='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+ttl
 app.addHook('onRequest',async(req,res)=>{
   if(!req.url.startsWith('/api/'))return
   res.header('Cache-Control','no-store')
   const allowed=['http://'+req.headers.host,'http://localhost:5173','http://localhost:5174']
   if(req.method==='POST' && (req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&!allowed.includes(req.headers.origin))))return res.code(403).send({error:'来源无效'})
 })
 const refreshState=refreshEvent(app,db,current,managementApi.admin)
 const attempts=new Map()
 for(const action of ['login','register'])app.post('/api/'+action,async(req,res)=>{
   const fail=error=>res.code(400).send({error})
   const now=Date.now(),recent=(attempts.get(req.ip)||[]).filter(x=>now-x<60000)
   if(recent.length>=15)return res.code(429).send({error:'尝试过于频繁，请稍后再试'})
   attempts.set(req.ip,[...recent,now])
   if(!managementApi.captcha(req.body||{}))return fail('验证码错误或已失效，请重新输入')
   const {name,password}=req.body||{}
   if(typeof name!=='string'||!(/^[\u4e00-\u9fffA-Za-z0-9_-]{2,14}$/u.test(name))||typeof password!=='string'||password.length<8||password.length>128)return fail('昵称用 2 至 14 个汉字、字母、数字、下划线或短横线，密码为 8 至 128 位')
   const existing=db.prepare('SELECT * FROM members WHERE name=?').get(name)
   const salt=existing?.salt||randomBytes(16).toString('hex')
   const hash=await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
   let uid=existing?.id
   if(action==='register'){
     if(existing||managementApi.actor(name)||boards.some(b=>b[2]===name)||name==='游客'||(await query('SELECT 1 FROM kuanjie_bbs_posts_v1 WHERE lower(author)=lower($1) LIMIT 1',[name])).length)return fail('该用户名已经被使用')
     if(managementApi.actor(name))return fail('用户名已被使用')
     const result=db.prepare('INSERT OR IGNORE INTO members(name,salt,hash,avatar,joined) VALUES(?,?,?,?,?)').run(name,salt,hash,0,new Date().toISOString().slice(0,10))
     if(!result.changes)return fail('该用户名已经被使用')
     uid=result.lastInsertRowid
   }else if(!existing||!timingSafeEqual(hash,existing.hash))return fail('用户名或密码错误')
   revoke(req)
   const secret=randomBytes(32).toString('hex')
   db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(secret),uid,Date.now()+age*1000)
   return res.header('Set-Cookie',req.body.remember===true?cookie(secret,age):cookie(secret,age).split('; Max-Age')[0]).send({ok:true})
 })
 app.post('/api/logout',async(req,res)=>{revoke(req);return res.header('Set-Cookie',cookie('',0)).send({ok:true})})
 app.get('/api/avatar/:key',async(req,res)=>{
   const row=db.prepare('SELECT png FROM member_portraits WHERE key=?').get(req.params.key)
   if(!row)return res.code(404).send({error:'头像不存在'})
   return res.header('X-Content-Type-Options','nosniff').type('image/png').send(Buffer.from(row.png))
 })
 app.post('/api/profile',{bodyLimit:380000},async(req,res)=>{
   const name=current(req),{avatar,signature,portrait}=req.body||{}
   if(!name)return res.code(401).send({error:'请重新登录'})
   if(!Number.isInteger(avatar)||avatar<0||avatar>11||typeof signature!=='string'||signature.length>100)return res.code(400).send({error:'资料格式错误'})
   // Omitted keeps the current upload. Null switches back to a built-in avatar.
   const replace=portrait!==undefined&&portrait!==null
   const png=replace?await decodePortrait(portrait):null
   if(replace&&!png)return res.code(400).send({error:'头像无效，请重新选择图片'})
   if(current(req)!==name)return res.code(401).send({error:'请重新登录'})
   db.exec('BEGIN')
   try{
    const {id}=db.prepare('UPDATE members SET avatar=?,signature=? WHERE name=? RETURNING id').get(avatar,signature.trim(),name)
    if(png)db.prepare('INSERT OR REPLACE INTO member_portraits(uid,key,png) VALUES(?,?,?)').run(id,randomBytes(16).toString('hex'),png)
    else if(portrait===null)db.prepare('DELETE FROM member_portraits WHERE uid=?').run(id)
    db.exec('COMMIT')
   }catch(error){db.exec('ROLLBACK');throw error}
   return {ok:true}
 })
 db.exec("CREATE TABLE IF NOT EXISTS forum_groups(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE);CREATE TABLE IF NOT EXISTS assignments(name TEXT PRIMARY KEY,groups_json TEXT);INSERT OR IGNORE INTO forum_groups VALUES (1,'注册会员'),(2,'核心会员'),(3,'版主')")
 const groups=()=>db.prepare('SELECT * FROM forum_groups ORDER BY id').all()
 const permissions=name=>name?[1,...JSON.parse(db.prepare('SELECT groups_json FROM assignments WHERE name=?').get(name)?.groups_json||'[]')]:[]
 app.post('/api/admin/groups',async(req,res)=>{
  if(!managementApi.admin(req))return res.code(403).send({error:'请先进入管理中心'})
  const {name,ids}=req.body||{}
  const fail=error=>res.code(400).send({error})
  if(typeof name!=='string'||!name.trim())return fail('名称不能为空')
  if(ids===undefined){
   if(name.trim().length>16||!db.prepare('INSERT OR IGNORE INTO forum_groups(name) VALUES(?)').run(name.trim()).changes)return fail('组名已存在或超过 16 个字符')
  }else{
   if(!profiles().some(p=>p.name===name)&&!managementApi.actor(name))return fail('用户不存在')
   if(!Array.isArray(ids)||!ids.every(id=>id!==1&&groups().some(g=>g.id===id)))return fail('身份组无效')
   db.prepare('INSERT OR REPLACE INTO assignments VALUES(?,?)').run(name,JSON.stringify([...new Set(ids)]))
  }
  return {ok:true}
 })
 const incoming=registerSocial(app,db,current,managementApi)
 return {refreshState,incoming,comments,current,profiles,...managementApi,groups,permissions}
}
