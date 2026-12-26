import {DatabaseSync} from 'node:sqlite'
import {randomBytes,randomUUID,createHash} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {initial} from './initial.mjs'
import {conversations} from './conversations.mjs'
import {schoolYears} from './school-years.mjs'
import {moreMoments,revisedMoments} from './moments.mjs'
import {readSubmission} from './uploads.mjs'
import {chinaTime} from './management.mjs'
import {samplePhoto} from './pictures.mjs'

const token=()=>randomBytes(24).toString('hex')
const hash=(salt,v)=>createHash('sha256').update(salt+String(v).normalize('NFKC').trim().toLowerCase()).digest('hex')
const serialize=JSON.stringify
const fail=(res,error,status=400)=>res.code(status).send({error})
const clean=(value,n)=>typeof value==='string'?value.trim().slice(0,n):''
const dated=t=>chinaTime(t)?(t.length===16?t+':00':t):''
export function registerSpaces(app,{admin,actors,test}){
 const dir=fileURLToPath(new URL('./.data/',import.meta.url))
 mkdirSync(dir,{recursive:true})
 const db=new DatabaseSync(dir+(test?'local-spaces.db':'spaces.db'))
 db.exec(`CREATE TABLE IF NOT EXISTS spaces(slug TEXT PRIMARY KEY,uid INTEGER UNIQUE,settings TEXT,salt TEXT,answers TEXT);
 CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY,slug TEXT,kind TEXT,stamp TEXT,title TEXT,body TEXT,author INTEGER);
 CREATE TABLE IF NOT EXISTS space_updates(name TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS say_replies(entry TEXT REFERENCES entries(id) ON DELETE CASCADE,stamp TEXT,author INTEGER,body TEXT,PRIMARY KEY(entry,stamp));
 CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,slug TEXT,owner TEXT,kind TEXT,stamp TEXT,title TEXT,mime TEXT,bytes BLOB);`)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const one=(sql,...args)=>db.prepare(sql).get(...args)
 const all=(sql,...args)=>db.prepare(sql).all(...args)
 const transaction=fn=>{db.exec('BEGIN');try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
 const room=slug=>one('SELECT * FROM spaces WHERE slug=?',slug)
 const saveMedia=(slug,owner,kind,stamp,title,file)=>run('INSERT INTO media VALUES(?,?,?,?,?,?,?,?)',randomUUID(),slug,owner,kind,stamp,title,file.mime,file.bytes)
 const defaults={mode:'question',accent:'',opacity:92,layout:'left',banner:false}
 for(const {slug,uid,entries,answers,...style} of initial){
  if(room(slug))continue
  transaction(()=>{
   const salt=token()
   run('INSERT INTO spaces VALUES(?,?,?,?,?)',slug,uid,serialize({...defaults,...style}),salt,serialize(answers.map(a=>hash(salt,a))))
   for(const [kind,stamp,title,body,author] of entries){
    const id=randomUUID()
    run('INSERT INTO entries VALUES(?,?,?,?,?,?,?)',id,slug,kind,stamp,title,body,author||uid)
    if(kind==='album')for(let n=0;n<3;n++)saveMedia(slug,id,'photo',stamp,(slug==='lin'?['旧磁带','窗边','试听带']:['弯道','黄昏','雪天'])[n],samplePhoto(slug,n))
   }
  })
 }
 // Apply once to fresh and existing spaces. Never recreate deleted sample posts.
 const importConversations=(update,records,revisions={})=>transaction(()=>{
  if(!run('INSERT OR IGNORE INTO space_updates VALUES(?)',update).changes)return
  for(const {slug,uid,entries} of initial){
   for(const [stamp,original,body] of revisions[slug]||[]){
    run("UPDATE entries SET body=? WHERE slug=? AND kind='say' AND stamp=? AND author=? AND body=?",body,slug,stamp,uid,original)
   }
   for(const [stamp,body,replies] of records[slug]||[]){
    let id
    if(body===null){
     const original=entries.find(e=>e[0]==='say'&&e[1]===stamp)
     if(!original)throw Error('Missing sample at '+stamp)
     id=one("SELECT id FROM entries WHERE slug=? AND kind='say' AND stamp=? AND author=? AND body=?",slug,stamp,uid,original[3])?.id
     if(!id)continue
    }else{
     if(one("SELECT id FROM entries WHERE slug=? AND kind='say' AND (stamp=? OR body=?)",slug,stamp,body))continue
     id=randomUUID()
     run("INSERT INTO entries VALUES(?,?,'say',?,'',?,?)",id,slug,stamp,body,uid)
    }
    for(const [time,author,text] of replies){
     run('INSERT INTO say_replies VALUES(?,?,?,?)',id,stamp.slice(0,11)+time+':00',author,text)
    }
   }
  }
 })
 importConversations('autumn-2011',conversations)
 importConversations('school-years-2008-2014',schoolYears)
 importConversations('moments-2008-2014-v2',moreMoments,revisedMoments)
 const access=new Map(),attempts=new Map()
 const allowed=(req,r)=>{
  const mode=JSON.parse(r.settings).mode
  if(mode==='open'||(req.query.preview==='1'&&admin(req)))return true
  const key=req.headers.cookie?.split(/; */).find(x=>x.startsWith('space_'+r.slug+'='))?.split('=')[1]
  const a=access.get(key)
  return mode==='question'&&a?.slug===r.slug&&a.salt===r.salt&&a.exp>Date.now()
 }
 const roles=()=>actors().map(({uid,name,avatar,portrait})=>({uid,name,avatar,portrait}))
 function content(r,managing=false){
  const config=JSON.parse(r.settings)
  const entries=all('SELECT * FROM entries WHERE slug=? ORDER BY stamp DESC,rowid DESC',r.slug)
  const files=all('SELECT id,owner,kind,title,stamp FROM media WHERE slug=? ORDER BY stamp DESC,rowid',r.slug)
  const shown=new Set([r.uid,...entries.map(x=>x.author)])
  const byId=new Map(entries.map(e=>[e.id,e]))
  const replies=all(`SELECT c.* FROM say_replies c JOIN entries e ON c.entry=e.id
    WHERE e.slug=? ORDER BY c.stamp`,r.slug)
  for(const {entry,stamp,author,body} of replies){
   const post=byId.get(entry)
   post.replies??=[]
   post.replies.push({stamp,author,body})
   shown.add(author)
  }
  const other=all('SELECT slug,uid FROM spaces WHERE slug<>?',r.slug)
  for(const p of other)shown.add(p.uid)
  return {slug:r.slug,uid:r.uid,config,entries,files,other,people:roles().filter(p=>managing||shown.has(p.uid))}
 }
 app.get('/api/space/:slug',async(req,res)=>{
  const r=room(req.params.slug)
  if(!r)return fail(res,'空间不存在',404)
  if(allowed(req,r))return content(r)
  const {mode,question}=JSON.parse(r.settings)
  return {locked:true,mode,question:mode==='question'?question:'',owner:roles().find(p=>p.uid===r.uid)}
 })
 app.post('/api/space/:slug/answer',async(req,res)=>{
  const r=room(req.params.slug)
  if(!r||JSON.parse(r.settings).mode!=='question')return fail(res,'空间不允许答题访问',403)
  const time=Date.now(),address=req.ip+':'+r.slug,recent=(attempts.get(address)||[]).filter(t=>time-t<60000)
  if(recent.length>=15)return fail(res,'请稍后再试',429)
  const answer=clean(req.body?.answer,120)
  if(!answer||!JSON.parse(r.answers).includes(hash(r.salt,answer))){
   attempts.set(address,[...recent,time]);return fail(res,'答案不正确，请再试一次。',403)
  }
  attempts.delete(address)
  for(const [key,v] of access)if(v.exp<=time)access.delete(key)
  const key=token()
  access.set(key,{slug:r.slug,salt:r.salt,exp:time+86400000})
  res.header('Set-Cookie','space_'+r.slug+'='+key+'; Path=/api/space/; Max-Age=86400; HttpOnly; SameSite=Strict')
  return {ok:true}
 })
 app.get('/api/space/:slug/file/:id',async(req,res)=>{
  const r=room(req.params.slug)
  if(!r||!allowed(req,r))return fail(res,'文件不可用',404)
  const f=one('SELECT mime,bytes FROM media WHERE slug=? AND id=?',r.slug,req.params.id)
  if(!f)return fail(res,'文件不可用',404)
  res.header('X-Content-Type-Options','nosniff').header('Cross-Origin-Resource-Policy','same-origin').type(f.mime)
  if(f.mime.startsWith('audio/')){
   res.header('Accept-Ranges','bytes')
   if(req.headers.range){
    const size=f.bytes.length
    const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
    const start=m?.[1]?Number(m[1]):Math.max(0,size-Number(m?.[2]))
    const end=m?.[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1
    if(!m||start>end)return res.code(416).header('Content-Range','bytes */'+size).send()
    res.code(206).header('Content-Range','bytes '+start+'-'+end+'/'+size)
    return res.send(Buffer.from(f.bytes.subarray(start,end+1)))
   }
  }
  return res.send(Buffer.from(f.bytes))
 })
 app.get('/api/admin/spaces',async(req,res)=>{
  if(!admin(req))return fail(res,'请先验证管理密钥',403)
  return {rooms:all('SELECT * FROM spaces ORDER BY rowid').map(r=>content(r,true)),people:roles()}
 })
 app.post('/api/admin/spaces',async(req,res)=>{
  if(!admin(req))return fail(res,'请先验证管理密钥',403)
  const {data:d,uploads}=await readSubmission(req)
  const {slug,action,id}=d
  const person=uid=>roles().find(p=>p.uid===uid)
  if(action==='create'){
   const p=person(d.uid)
   if(!p||one('SELECT uid FROM spaces WHERE uid=?',p.uid))return fail(res,'请选择未开通空间的角色')
   const key='u'+p.uid
   run('INSERT INTO spaces VALUES(?,?,?,?,?)',key,p.uid,serialize({...defaults,title:p.name+'的空间',motto:'',intro:'',question:'',mode:'private',theme:'night',track:''}),token(),'[]')
   return {slug:key}
  }
  const r=room(slug)
  if(!r)return fail(res,'空间不存在',404)
  if(action==='settings'){
   const old=JSON.parse(r.settings)
   const cfg={title:clean(d.title,40),intro:clean(d.intro,160),motto:clean(d.motto,90),theme:d.theme,period:d.period!==false,layout:d.layout,mode:d.mode,question:clean(d.question,90),track:clean(d.track,60),accent:/^#[0-9a-f]{6}$/i.test(d.accent)?d.accent:'',opacity:Number(d.opacity)}
   if(!cfg.title||!['night','green','pink','sea'].includes(cfg.theme)||!['left','right'].includes(cfg.layout)||!['open','question','private'].includes(cfg.mode)||!(cfg.opacity>=65&&cfg.opacity<=100))return fail(res,'请检查空间名称和装扮')
   const answers=clean(d.answers,360).split('|').map(x=>x.trim()).filter(Boolean)
   const reset=answers.length||old.question!==cfg.question||old.mode!==cfg.mode
   if(cfg.mode==='question'&&(!cfg.question||(reset&&!answers.length)))return fail(res,'设置或更改访问问题时，请填写答案')
   if(answers.some(x=>x.length>120))return fail(res,'每个答案最多 120 字')
   const salt=reset?token():r.salt
   const images=uploads.filter(f=>f.mime.startsWith('image/')),songs=uploads.filter(f=>f.mime.startsWith('audio/'))
   if(images.length>1||songs.length>1||uploads.length!==images.length+songs.length)return fail(res,'装扮仅支持一张横幅和一首音乐')
   if(songs.length&&!cfg.track)cfg.track=songs[0].name.slice(0,60)
   transaction(()=>{
    if(d.removeBanner||images.length)run("DELETE FROM media WHERE slug=? AND kind='banner'",slug)
    if(images.length)saveMedia(slug,'','banner','','',images[0])
    if(d.removeTrack||songs.length)run("DELETE FROM media WHERE slug=? AND kind='song'",slug)
    if(songs.length)saveMedia(slug,'','song','',songs[0].name,songs[0])
    run('UPDATE spaces SET settings=?,salt=?,answers=? WHERE slug=?',serialize(cfg),salt,reset?serialize(answers.map(a=>hash(salt,a))):r.answers,slug)
   })
  }else if(action==='entry'){
   const stamp=dated(d.stamp),title=clean(d.title,100),body=clean(d.body,20000),kind=d.kind
   const author=kind==='note'?d.author:r.uid
   if(!['blog','say','album','note'].includes(kind)||!stamp||!person(author)||(!body&&kind!=='album')||(['album','blog'].includes(kind)&&!title))return fail(res,'请检查标题、正文、作者和时间（不能晚于现在）')
   if(id&&!one('SELECT id FROM entries WHERE slug=? AND id=? AND kind=?',slug,id,kind))return fail(res,'内容不存在')
   if(uploads.some(f=>!f.mime.startsWith('image/'))||uploads.length&&kind!=='album')return fail(res,'相册只支持图片')
   const key=id||randomUUID()
   transaction(()=>{
    if(id)run('UPDATE entries SET stamp=?,title=?,body=?,author=? WHERE id=?',stamp,title,body,author,id)
    else run('INSERT INTO entries VALUES(?,?,?,?,?,?,?)',key,slug,kind,stamp,title,body,author)
    for(const f of uploads)saveMedia(slug,key,'photo',stamp,f.name,f)
   })
   return {id:key}
  }else if(action==='photo'){
   if(!dated(d.stamp))return fail(res,'请选择有效的照片时间')
   run("UPDATE media SET title=?,stamp=? WHERE slug=? AND id=? AND kind='photo'",clean(d.title,100),dated(d.stamp),slug,id)
  }else if(action==='remove'){
   transaction(()=>{
    run('DELETE FROM media WHERE slug=? AND (owner=? OR id=?)',slug,id,id)
    run('DELETE FROM entries WHERE slug=? AND id=?',slug,id)
   })
  }else return fail(res,'操作无效')
  return {ok:true}
 })
}
