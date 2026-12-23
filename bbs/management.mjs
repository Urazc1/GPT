import {randomBytes,randomInt,timingSafeEqual} from 'node:crypto'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'

const historic=['宽街站长','小北','追车的阿航','冬天不冷','北纬43度','夏至','阿布','老汽水','二道小马','小霸王','小斌','风筝线','快门一响','半杯可乐','木头琴','航拍不是航拍']
const sig=['宽街是我家，维护靠大家。','北方的冬天，连呼吸都看得见。','Canon EOS 450D │ 记录每一趟开往春天的电车。','耳机分你一半，音量别开太大。','我在北纬 43° 等一趟慢车。','﹏ 夏至未至，花开半夏。','CPU：E5200  /  内存：2G  /  显卡：9600GT','一瓶汽水，两根吸管。','我就来看看，不说话……','游戏可以重来，青春只有一次。','路过，留下我的脚印。','风筝有风，海豚有海。','光圈优先，快乐第一。','可乐要加冰，土豆粉不要辣。','每天多练十分钟。','有事请站内留言 ^_^']

const random=()=>randomBytes(24).toString('hex')
export function chinaTime(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(value))return null
 const local=value.length===16?value+':00':value
 const time=Date.parse(local+'+08:00')
 if(!Number.isFinite(time)||new Date(time+28800000).toISOString().slice(0,19)!==local||time>Date.now()||time<0)return null
 return new Date(time).toISOString()
}
export function management(app,db,remote,boards,query){
 const keyfile=remote?'.data/admin-key.txt':'.data/local-admin-key.txt'
 if(!existsSync(keyfile))writeFileSync(keyfile,random(),{flag:'wx',mode:0o600})
 const key=readFileSync(keyfile,'utf8').trim()
 if(key.length<24)throw Error('管理密钥过短')
 const sessions=new Map(),challenges=new Map()
 function prune(map,limit){
  for(const [id,x] of map)if(x.exp<Date.now())map.delete(id)
  while(map.size>=limit)map.delete(map.keys().next().value)
 }
 const sid=req=>req.headers.cookie?.match(/(?:^|; *)kj_admin=([a-f0-9]{48})(?:;|$)/)?.[1]
 const admin=req=>sessions.get(sid(req))?.exp>Date.now()
 const reject=res=>res.code(403).send({error:'请先验证管理密钥'})
 const cookie=(token,ttl)=>'kj_admin='+token+'; HttpOnly; SameSite=Strict; Max-Age='+ttl+'; Path=/api'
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
 app.get('/api/captcha',async()=>{
   const id=random(),c=createCanvas(118,38),g=c.getContext('2d')
   const alphabet='23456789ACDEFGHJKMNPQRTUVWXY'
   let code=''
   g.fillStyle='#edf6ff';g.fillRect(0,0,118,38)
   for(let i=0;i<140;i++){g.fillStyle=['#93aeca','#bbd2ac','#c8c1de'][i%3];g.fillRect(randomInt(118),randomInt(38),2,2)}
   for(let i=0;i<4;i++){
     const ch=alphabet[randomInt(alphabet.length)];code+=ch
     g.save();g.translate(11+i*26,randomInt(26,33));g.rotate(randomInt(-20,20)/80)
     g.font='bold 26px Arial';g.fillStyle=['#194996','#a13929','#126557','#513e83'][i]
     g.fillText(ch,0,0);g.restore()
   }
   g.strokeStyle='#6194ad';g.beginPath();g.moveTo(0,randomInt(38));g.bezierCurveTo(40,5,80,37,118,randomInt(38));g.stroke()
   prune(challenges,500);challenges.set(id,{code,exp:Date.now()+180000})
   return {id,image:c.toDataURL('image/png')}
 })
 const captcha=createVerifier(challenges)
 db.exec('CREATE TABLE IF NOT EXISTS actors(uid INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,avatar INTEGER,portrait TEXT,signature TEXT,rank TEXT,medals TEXT,joined TEXT)')
 historic.forEach((name,i)=>{
   const mod=boards.some(b=>b[2]===name)
   db.prepare('INSERT OR IGNORE INTO actors VALUES(?,?,?,?,?,?,?,?)').run(100+i*67,name,i%12,'',sig[i],i===0?'管理员':mod?'版主':i>=7?'金牌会员':'高级会员',JSON.stringify([0,...(mod?[1]:[]),[2,4,12].includes(i)?3:i===3?5:2]),'2009-'+String(i%12+1).padStart(2,'0')+'-16T10:00:00')
 })
 const actor=name=>db.prepare('SELECT * FROM actors WHERE name=?').get(name)
 const actors=()=>db.prepare('SELECT * FROM actors ORDER BY uid').all().map(p=>({...p,medals:JSON.parse(p.medals),virtual:true}))
 app.post('/api/admin/actor',{bodyLimit:150000},async(req,res)=>{
   if(!admin(req))return reject(res)
   const fail=error=>res.code(400).send({error})
   const {uid,name,avatar,signature,rank,medals,joined,portrait=''}=req.body||{}
   if(typeof name!=='string'||!(/^[\u4e00-\u9fffA-Za-z0-9_-]{2,14}$/u.test(name))||name==='游客')return fail('昵称限 2 至 14 个汉字、字母、数字、下划线或短横线')
   const stamp=chinaTime(joined)
   if(!stamp||typeof rank!=='string'||!rank.trim()||rank.length>12||typeof signature!=='string'||signature.length>100||!Number.isInteger(avatar)||avatar<0||avatar>11||!Array.isArray(medals)||!medals.every(i=>Number.isInteger(i)&&i>=0&&i<6))return fail('请检查注册时间和用户资料')
   let image=''
   if(portrait){
     if(typeof portrait!=='string'||!portrait.startsWith('data:image/png;base64,'))return fail('头像无效')
     const buf=Buffer.from(portrait.split(',')[1],'base64')
     if(buf.length<24||buf.readUInt32BE(16)!==96||buf.readUInt32BE(20)!==96)return fail('头像尺寸无效')
     try{const c=createCanvas(96,96);c.getContext('2d').drawImage(await loadImage(buf),0,0);image=c.toDataURL('image/png')}catch{return fail('无法读取头像')}
   }
   const [row]=await query('SELECT min(stamp) AS first FROM kuanjie_bbs_posts_v1 WHERE lower(author)=lower($1)',[name])
   const found=actor(name)
   if(db.prepare('SELECT 1 FROM members WHERE name=?').get(name)||(!uid&&(found||row.first)))return fail('用户名已存在')
   if(uid&&(found?.uid!==uid||found.name!==name))return fail('只能修改虚拟角色的资料')
   if(row.first&&stamp>row.first)return fail('注册时间不能晚于该角色的第一篇帖子')
   const args=[avatar,image,signature,rank.trim(),JSON.stringify([...new Set(medals)]),joined]
   if(uid)db.prepare('UPDATE actors SET avatar=?,portrait=?,signature=?,rank=?,medals=?,joined=? WHERE uid=?').run(...args,uid)
   else db.prepare('INSERT INTO actors(name,avatar,portrait,signature,rank,medals,joined) VALUES(?,?,?,?,?,?,?)').run(name,...args)
   return {ok:true}
 })
 app.post('/api/admin/digest',async(req,res)=>{
   if(!admin(req))return reject(res)
   const {id,digest}=req.body||{}
   if(typeof id!=='string'||typeof digest!=='boolean')return res.code(400).send({error:'参数无效'})
   const rows=await query('UPDATE kuanjie_bbs_posts_v1 SET digest=$1 WHERE id=$2 AND parent IS NULL RETURNING id',[Number(digest),id])
   return rows.length?{ok:true}:res.code(404).send({error:'找不到主题'})
 })
 return {admin,actor,actors,captcha}
}
export function createVerifier(challenges){
 return function captcha({challenge,answer}){
   const record=challenges.get(challenge)
   challenges.delete(challenge)
   return record?.exp>Date.now()&&typeof answer==='string'&&record.code===answer.trim().toUpperCase()
 }
}
