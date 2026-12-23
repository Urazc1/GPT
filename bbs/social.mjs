// Public forum profiles share the local member store, never the separate personal-space DB.
export function registerSocial(app,db,current,management){
 db.exec(`CREATE TABLE IF NOT EXISTS friendships (
  lo TEXT NOT NULL, hi TEXT NOT NULL, sender TEXT NOT NULL, accepted INTEGER NOT NULL,
  stamp TEXT NOT NULL, PRIMARY KEY(lo,hi), CHECK(lo<>hi));
 CREATE TABLE IF NOT EXISTS profile_visits (
  owner TEXT NOT NULL, visitor TEXT NOT NULL, stamp TEXT NOT NULL, PRIMARY KEY(owner,visitor));
 CREATE TABLE IF NOT EXISTS profile_notes (
  id INTEGER PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, stamp TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS profile_notes_owner ON profile_notes(owner,id);`)
 const person=name=>typeof name==='string'&&(db.prepare('SELECT name FROM members WHERE name=?').get(name)?.name===name||management.actor(name)?.name===name)
 const pair=(a,b)=>a<b?[a,b]:[b,a]
 const edge=(a,b)=>db.prepare('SELECT * FROM friendships WHERE lo=? AND hi=?').get(...pair(a,b))
 const state=(a,b)=>{
  const row=a&&edge(a,b)
  return !row?'none':row.accepted?'friends':row.sender===a?'sent':'received'
 }
 const incoming=me=>me?db.prepare('SELECT sender FROM friendships WHERE accepted=0 AND (lo=? OR hi=?) AND sender<>? ORDER BY stamp DESC').all(me,me,me).map(r=>r.sender):[]
 app.post('/api/member',async(req,res)=>{
  const {owner,action,other,kind,body,id}=req.body||{}
  const me=current(req),now=new Date().toISOString()
  const fail=(error,code=400)=>res.code(code).send({error})
  if(!person(owner))return fail('该会员不存在',404)
  if(action==='visit'){
   if(me&&me!==owner)db.prepare('INSERT INTO profile_visits VALUES(?,?,?) ON CONFLICT(owner,visitor) DO UPDATE SET stamp=excluded.stamp').run(owner,me,now)
  }else{
   if(!me)return fail('请先登录',401)
   if(action==='unvisit'){
    if(typeof other!=='string'||(me!==owner&&me!==other))return fail('无权移除该记录',403)
    db.prepare('DELETE FROM profile_visits WHERE owner=? AND visitor=?').run(owner,other)
   }else if(action==='publish'){
    if(!['wall','blog','record','share'].includes(kind)||(kind!=='wall'&&me!==owner))return fail('只能在自己的主页发表此类内容',403)
    if(typeof body!=='string'||!body.trim()||body.length>(kind==='blog'?3000:300))return fail('请检查内容与字数')
    db.prepare('INSERT INTO profile_notes(owner,kind,author,body,stamp) VALUES(?,?,?,?,?)').run(owner,kind,me,body.trim(),now)
   }else if(action==='delete'){
    if(!Number.isSafeInteger(id))return fail('内容不存在')
    if(!db.prepare('DELETE FROM profile_notes WHERE id=? AND owner=? AND (owner=? OR author=?)').run(id,owner,me,me).changes)return fail('无法删除该内容',403)
   }else{
    if(!person(other)||me===other||(me!==owner&&other!==owner))return fail('请选择正确的会员')
    const keys=pair(me,other),relation=state(me,other)
    if(action==='add'&&relation==='none'){
     db.prepare('INSERT INTO friendships VALUES(?,?,?,?,?)').run(...keys,me,management.actor(other)?1:0,now)
    }else if(action==='accept'&&relation==='received'){
     db.prepare('UPDATE friendships SET accepted=1,stamp=? WHERE lo=? AND hi=?').run(now,...keys)
    }else if((action==='decline'&&relation==='received')||(action==='cancel'&&relation==='sent')||(action==='remove'&&relation==='friends')){
     db.prepare('DELETE FROM friendships WHERE lo=? AND hi=?').run(...keys)
    }else return fail('好友状态已改变，请刷新主页',409)
   }
  }
  const friends=db.prepare('SELECT CASE WHEN lo=? THEN hi ELSE lo END AS name FROM friendships WHERE accepted=1 AND (lo=? OR hi=?) ORDER BY stamp DESC').all(owner,owner,owner).map(r=>r.name)
  const visits=db.prepare('SELECT visitor AS name,stamp FROM profile_visits WHERE owner=? ORDER BY stamp DESC LIMIT 18').all(owner)
  const count=db.prepare('SELECT COUNT(*) AS n FROM profile_visits WHERE owner=?').get(owner).n
  const notes=db.prepare('SELECT id,kind,author,body,stamp FROM profile_notes WHERE owner=? ORDER BY id DESC').all(owner)
  const pending=incoming(me)
  return {friends,visits,count,notes,relation:state(me,owner),requests:pending.length,incoming:me===owner?pending:[]}
 })
 return incoming
}
