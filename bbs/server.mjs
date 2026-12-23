import {chinaTime} from './management.mjs'
import {uploads,readSubmission} from './uploads.mjs'
import Fastify from 'fastify'
import serve from '@fastify/static'
import pg from 'pg'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
import {boards,seed} from './seed.mjs'
import {members} from './members.mjs'
if(existsSync('.env') && !process.env.LOCAL_ONLY)process.loadEnvFile()
const app=Fastify({bodyLimit:24000})
const remote=process.env.PGHOST && !process.env.LOCAL_ONLY
let query
if(remote){
 const pool=new pg.Pool({connectionTimeoutMillis:8000,max:4,ssl:process.env.PGSSLMODE==='disable'?false:{rejectUnauthorized:true}})
 pool.on('error',e=>console.error(e.code))
 query=async(sql,args=[])=>(await pool.query(sql,args)).rows
 app.addHook('onClose',()=>pool.end())
}else{
 const {DatabaseSync}=await import('node:sqlite')
 mkdirSync('.data',{recursive:true})
 const db=new DatabaseSync('.data/kuanjie.db')
 query=async(sql,args=[])=>db.prepare(sql.replace(/\$\d+/g,'?')).all(...args)
}
await query(`CREATE TABLE IF NOT EXISTS kuanjie_bbs_posts_v1(
 id TEXT PRIMARY KEY, parent TEXT REFERENCES kuanjie_bbs_posts_v1(id),
 board INTEGER NOT NULL, title TEXT NOT NULL, author TEXT NOT NULL,
 body TEXT NOT NULL, stamp TEXT NOT NULL, pic INTEGER, views INTEGER DEFAULT 0)`)
const fields=['replyto TEXT','quoted INTEGER DEFAULT 0','digest INTEGER DEFAULT 0','removed INTEGER DEFAULT 0',"audience TEXT DEFAULT '[]'","files TEXT DEFAULT '[]'"]
const cols=remote?[]:await query('PRAGMA table_info(kuanjie_bbs_posts_v1)')
for(const field of fields){
 if(!remote&&cols.some(c=>c.name===field.split(' ')[0]))continue
 await query('ALTER TABLE kuanjie_bbs_posts_v1 ADD COLUMN '+(remote?'IF NOT EXISTS ':'')+field)
}
const insert='INSERT INTO kuanjie_bbs_posts_v1(id,parent,board,title,author,body,stamp,pic,views) VALUES '
const keys=new Set((await query("SELECT id FROM kuanjie_bbs_posts_v1 WHERE id LIKE 'old-%'")).map(r=>r.id))
const rows=[]
seed.forEach(([board,title,author,body,reply,pic],i)=>{
 const id='old-'+i,t=Date.UTC(2011,10,11,2,10)+i*3405000
 rows.push([id,null,board,title,author,body,new Date(t).toISOString(),pic??null,123+(i*287)%1124])
 if(reply)rows.push([id+'-r',id,board,'',['小斌','夏至','阿布','老汽水'][i%4],reply,new Date(t+1230000).toISOString(),null,0])
})
const missing=rows.filter(r=>!keys.has(r[0]))
if(missing.length)await query(insert+missing.map((r,i)=>'('+r.map((_,j)=>'$'+(i*r.length+j+1)).join(',')+')').join(',')+' ON CONFLICT(id) DO NOTHING',missing.flat())
app.setErrorHandler((err,req,res)=>{
 console.error(err.code)
 res.code(err.statusCode||500).send({error:err.publicMessage||(err.statusCode===413?'最多 6 个文件，单个不超过 20 MB':'请求失败，请稍后重试')})
})
const {refreshState,incoming,comments,current,profiles,admin,actors,actor,groups,permissions}=members(app,query,remote,boards)
const table='kuanjie_bbs_posts_v1'
const decode=p=>({...p,audience:JSON.parse(p.audience||'[]'),files:JSON.parse(p.files||'[]')})
async function snapshot(req){
 const all=(await query('SELECT * FROM '+table+' ORDER BY stamp DESC,id')).map(decode)
 const byId=new Map(all.map(p=>[p.id,p]))
 const me=current(req),manager=admin(req),ids=permissions(me)
 const allows=p=>p&&!p.removed&&(manager||!p.audience.length||me===p.author||p.audience.some(id=>ids.includes(id)))
 const visible=p=>!!allows(p)&&(!p.parent||!!allows(byId.get(p.parent)))
 return {all,byId,me,manager,ids,visible}
}
const media=uploads(app,remote,async(req,id,file)=>{
 const {byId,visible}=await snapshot(req)
 const p=byId.get(id)
 return visible(p)&&p.files.includes(file)
})
app.get('/api/forum',async(req,res)=>{
 const {all,me,manager,ids,visible}=await snapshot(req)
 const users=[...profiles(),...actors()].map(({virtual,...p})=>manager?{...p,virtual,groups:permissions(p.name)}:p)
 const posts=all.filter(visible).map(p=>({...p,comments:p.parent?comments.forPost.all(p.id):[],files:media.metadata(p)}))
 const trash=manager?all.filter(p=>p.removed).map(p=>({...p,files:[]})):[]
 return {boards,me,...refreshState(req,res,me),requests:incoming(me).length,admin:manager,profiles:users,groups:groups(),myGroups:ids,posts,trash}
})
app.post('/api/comment',async(req,res)=>{
 const {post,body}=req.body||{}
 if(!current(req))return res.code(401).send({error:'请先登录再点评'})
 if(typeof post!=='string'||typeof body!=='string'||!body.trim()||body.length>200)return res.code(400).send({error:'点评为 1 到 200 字'})
 const {byId,visible,me}=await snapshot(req)
 const target=byId.get(post)
 if(!me||!target?.parent||!visible(target))return res.code(404).send({error:'楼层不可见或已被删除'})
 comments.add.run(post,me,new Date().toISOString(),body.trim())
 return {ok:true}
})
app.post('/api/read/:id',async(req,res)=>{
 const {byId,visible}=await snapshot(req)
 const post=byId.get(req.params.id)
 if(!visible(post)||post.parent)return res.code(404).send({})
 const rows=await query('UPDATE '+table+' SET views=views+1 WHERE id=$1 RETURNING views',[post.id])
 return rows[0]||{}
})
app.post('/api/admin/trash',async(req,res)=>{
 if(!admin(req))return res.code(403).send({error:'请先进入管理中心'})
 const {id,restore}=req.body||{}
 const {byId}=await snapshot(req)
 const p=byId.get(id)
 if(!p||typeof restore!=='boolean')return res.code(400).send({error:'帖子不存在'})
 if(restore&&p.parent&&byId.get(p.parent)?.removed)return res.code(400).send({error:'请先恢复所属主题'})
 await query('UPDATE '+table+' SET removed=$1 WHERE id=$2',[restore?0:1,id])
 return {ok:true}
})
async function submit(req,res){
 const fail=(error,status=400)=>res.code(status).send({error})
 const editing=req.url.split('?')[0]==='/api/admin/edit'
 if(!admin(req)&&editing)return fail('管理会话已过期',403)
 if(!admin(req)&&!current(req))return fail('请先登录再发帖',401)
 const {data,uploads:incoming}=await readSubmission(req)
 const {byId,all,visible,me,manager}=await snapshot(req)
 const previous=editing?byId.get(data.id):null
 const acting=editing||data.asActor!==undefined
 if(acting&&!manager)return fail('管理会话已过期',403)
 if(editing&&!visible(previous))return fail('原帖不存在或已删除')
 const id=previous?.id||randomUUID(),parent=editing?previous.parent:data.parent??null
 const board=editing?previous.board:data.board
 const author=acting?data.asActor:me
 const role=typeof author==='string'?actor(author):null
 if(!author||acting&&role?.name!==author&&previous?.author!==author)return fail('请选择有效虚拟会员或保留原作者')
 const clean=k=>typeof data[k]==='string'?data[k].trim():''
 const title=parent?(acting?(previous?.title||''):clean('title')):clean('title'),body=clean('body')
 if(!Number.isInteger(board)||!boards[board]||body.length>3000||(!parent&&!title)||title.length>60)return fail('请检查版块、标题和正文')
 const audience=data.audience??previous?.audience??[]
 const valid=groups()
 if(!Array.isArray(audience)||!audience.every(id=>valid.some(g=>g.id===id)))return fail('请选择有效身份组')
 let stamp=acting?chinaTime(data.stamp):new Date().toISOString()
 if(previous&&previous.author===author&&previous.stamp.slice(0,19)===stamp?.slice(0,19))stamp=previous.stamp
 const joined=role?chinaTime(role.joined):profiles().find(p=>p.name===author)?.joined
 if(!stamp||joined&&stamp<joined)return fail('发帖时间必须在注册后且不晚于当前时间')
 const target=editing?previous.replyto:data.replyto||null
 if(parent!==null){
  const root=byId.get(parent)
  if(!visible(root)||root.parent||root.board!==board||root.stamp>=stamp)return fail('主题不可用或回复时间不晚于主题')
 }
 if(target){
  const source=byId.get(target)
  if(!source||(!editing&&!visible(source))||!parent||(source.parent||source.id)!==parent||source.stamp>=stamp)return fail('目标须为同一主题的更早可见楼层')
 }
 if(editing&&all.some(p=>(p.parent===id||p.replyto===id)&&p.stamp<=stamp))return fail('时间必须早于已有跟帖和引用此楼的回复（含回收站）')
 const keep=data.keep??previous?.files??[]
 if(!Array.isArray(keep)||!keep.every(k=>previous?.files.includes(k))||keep.length+incoming.length>6)return fail('每帖最多 6 个附件')
 const files=[...new Set(keep),...incoming.map(f=>f.id)]
 if(!files.length&&!body)return fail('请填写正文或添加附件')
 const digest=Number(!parent&&acting&&data.digest===true)
 const values=[title,author,body,stamp,digest,JSON.stringify([...new Set(audience)]),JSON.stringify(files),id]
 await media.save(id,incoming,(previous?.files||[]).filter(f=>!keep.includes(f)),()=>editing?
  query('UPDATE '+table+' SET title=$1,author=$2,body=$3,stamp=$4,digest=$5,audience=$6,files=$7 WHERE id=$8',values):
  query('INSERT INTO '+table+'(title,author,body,stamp,digest,audience,files,id,parent,board,replyto,quoted) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',[...values,parent,board,target,Number(!!target&&data.quoted===true)]))
 return {id}
}
app.post('/api/post',submit)
app.post('/api/admin/edit',submit)
if(existsSync('dist'))await app.register(serve,{root:resolve('dist')})
console.log(remote?'PostgreSQL':'SQLite',await app.listen({host:'127.0.0.1',port:Number(process.env.PORT||3100)}))
