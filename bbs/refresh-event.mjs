import {randomBytes,createHash} from 'node:crypto'

const choices=['确认','亼卌','取消']
export function refreshEvent(app,db,current,admin){
 db.exec(`CREATE TABLE IF NOT EXISTS refresh_events(
  id INTEGER PRIMARY KEY,
  member TEXT UNIQUE REFERENCES members(name), guest TEXT UNIQUE,
  step INTEGER NOT NULL DEFAULT 0 CHECK(step BETWEEN 0 AND 7),
  version INTEGER NOT NULL DEFAULT 0,
  choice TEXT CHECK(choice IN ('确认','亼卌','取消')), chosenAt TEXT,
  CHECK((member IS NULL)<>(guest IS NULL)))`)
 // Old releases only saved the step. Never infer which answer a member chose.
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='refresh_progress'").get()){
  db.exec('INSERT OR IGNORE INTO refresh_events(member,step) SELECT name,step FROM refresh_progress')
 }
 function guestId(req,res){
  let token=req.headers.cookie?.match(/(?:^|; *)kj_event=([a-f0-9]{32})(?:;|$)/)?.[1]
  if(!token&&res){
   token=randomBytes(16).toString('hex')
   res.header('Set-Cookie','kj_event='+token+'; Path=/api; Max-Age=31536000; HttpOnly; SameSite=Strict')
  }
  return token?createHash('sha256').update(token).digest('hex'):null
 }
 const find=db.prepare('SELECT id,step,version FROM refresh_events WHERE member=? OR guest=?')
 function state(req,res,member){
  const row=find.get(member||null,member?null:guestId(req,res))
  return {refreshStep:row?.step||0,refreshVersion:row?.version||0}
 }
 const add=db.prepare('INSERT INTO refresh_events(member,guest,step,choice,chosenAt) VALUES(?,?,?,?,?)')
 const update=db.prepare(`UPDATE refresh_events SET step=?,choice=coalesce(?,choice),chosenAt=coalesce(?,chosenAt)
   WHERE id=? AND version=? AND step<?`)
 app.post('/api/refresh-progress',async(req,res)=>{
  const name=current(req)||'',guest=name?null:guestId(req)
  const {member,step,choice,version=0,legacy}=req.body||{}
  if(member!==name||(!name&&!guest))return res.code(401).send({error:'登录状态已变更'})
  const row=find.get(name||null,guest)
  if(version!==(row?.version||0))return res.code(409).send({error:'进度已重置'})
  const oldGuest=!name&&!row&&legacy===true&&step===7&&choice===undefined
  if(!Number.isInteger(step)||step<1||step>7||
     (step===7?!choices.includes(choice)&&!oldGuest:choice!==undefined)){
   return res.code(400).send({error:'进度或选项无效'})
  }
  // A completed round is immutable. Late clicks cannot replace its answer.
  if(row&&row.step>=step)return {step:row.step}
  const time=choice?new Date().toISOString():null
  if(row)update.run(step,choice??null,time,row.id,version,step)
  else add.run(name||null,guest,step,choice??null,time)
  return {step}
 })
 const list=db.prepare(`SELECT e.id,m.name,m.id+10000 AS uid,e.step,e.version,e.choice,e.chosenAt,
   m.name=? AS here FROM members m LEFT JOIN refresh_events e ON m.name=e.member
   UNION ALL SELECT id,NULL,NULL,step,version,choice,chosenAt,guest=? FROM refresh_events WHERE guest IS NOT NULL
   ORDER BY here DESC,chosenAt DESC,id DESC,uid`)
 app.get('/api/admin/refresh',async(req,res)=>{
  if(!admin(req))return res.code(403).send({error:'请先进入管理中心'})
  return list.all(current(req)||'',guestId(req)||'')
 })
 const reset=db.prepare('UPDATE refresh_events SET step=0,version=version+1 WHERE id=? AND version=? AND step>0')
 app.post('/api/admin/refresh/reset',async(req,res)=>{
  if(!admin(req))return res.code(403).send({error:'请先进入管理中心'})
  const {id,version}=req.body||{}
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(version))return res.code(400).send({error:'无效的记录'})
  if(!reset.run(id,version).changes)return res.code(409).send({error:'进度已变更，请更新列表'})
  return {ok:true}
 })
 return state
}
