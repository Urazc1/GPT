// Exercise only a disposable SQLite forum, including a synthetic signed-in member.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import {readFileSync,mkdtempSync,cpSync,mkdirSync,rmSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {once} from 'node:events'
const root=resolve('.data')
mkdirSync(root,{recursive:true})
const dir=mkdtempSync(join(root,'refresh-test-'))
cpSync('dist',join(dir,'dist'),{recursive:true})
mkdirSync(join(dir,'.data'))
const previousDb=new DatabaseSync(join(dir,'.data/local-members.db'))
previousDb.exec(`CREATE TABLE members(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,salt TEXT,hash BLOB,avatar INTEGER,signature TEXT DEFAULT '',joined TEXT);
 INSERT INTO members(name,avatar,joined) VALUES('老会员',0,'2010-01-01');
 CREATE TABLE refresh_progress(name TEXT PRIMARY KEY,step INTEGER);
 INSERT INTO refresh_progress VALUES('老会员',7)`)
previousDb.close()
const proc=spawn(process.execPath,[resolve('server.mjs')],{cwd:dir,env:{...process.env,LOCAL_ONLY:'1',PORT:'0'},stdio:['ignore','pipe','inherit']})
let browser
try{
 const [log]=await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('test server failed')})])
 const url=String(log).match(/http:\/\/127\.0\.0\.1:\d+/)[0]
 const db=new DatabaseSync(join(dir,'.data/local-members.db'))
 const tokens=new Map()
 for(const [i,name] of ['白桦林','秋日'].entries()){
  const token=randomBytes(32).toString('hex')
  tokens.set(name,token)
  const uid=db.prepare("INSERT INTO members(name,avatar,joined) VALUES(?,?,'2010-01-01T00:00:00.000Z')").run(name,i).lastInsertRowid
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(createHash('sha256').update(token).digest('hex'),uid,Date.now()+600000)
 }
 db.close()
 browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 const open=async(name='')=>{
  const context=await browser.newContext({viewport:{width:1200,height:780}})
  const page=await context.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  if(name)await page.context().addCookies([{name:'kj_sid',value:tokens.get(name),url}])
  await page.goto(url)
  await page.locator('.board').first().waitFor()
  return page
 }
 const click=p=>p.getByRole('button',{name:'刷新',exact:true}).click()
 const reset=async p=>{
  await p.locator('.board').first().waitFor()
  assert.equal(await p.locator('.kjRefresh,.kjTakeover,.kjDamage,.kjInterference,.kjLocked').count(),0)
 }
 const guest=await open()
 let previous=0,damage=0
 for(let n=0;n<=6;n++){
  if(n)await click(guest)
  if(n===2){
   await guest.locator('a.board').first().click()
   await guest.locator('.crumb').waitFor()
   assert.equal(await guest.locator('.kjDamage,.kjRefresh,.kjInterference').count(),0)
   await guest.locator('nav a').first().click()
  }
  await guest.reload()
  await guest.locator('.board').first().waitFor()
  if(n<6){
   const font=await guest.getByRole('button',{name:'刷新',exact:true}).evaluate(b=>parseFloat(getComputedStyle(b).fontSize))
   assert.ok(font>previous)
   previous=font
  }
  if(n>0&&n<=5){
   const count=await guest.locator('.kjDamage i').count()
   assert.ok(count>damage)
   damage=count
   assert.ok(await guest.locator('#app').evaluate(node=>getComputedStyle(node).filter!=='none'))
  }
  if(n>=5){
   await guest.keyboard.press('Escape')
   const r=await guest.locator('.kjTakeover[open]').boundingBox()
   assert.deepEqual(r,{x:0,y:0,width:1200,height:780})
  }
  if([0,2,4,5,6].includes(n))await guest.screenshot({path:join(root,'refresh-'+n+'.png')})
 }
 assert.deepEqual(await guest.locator('.kjAnswers button').allTextContents(),['确认','亼卌','取消'])
 const guestRecorded=guest.waitForResponse(r=>r.url().endsWith('/api/refresh-progress')&&r.request().postDataJSON().step===7)
 await guest.getByRole('button',{name:'亼卌'}).click()
 assert.equal((await guestRecorded).status(),200)
 await reset(guest)
 await guest.reload()
 await reset(guest)
 for(const [name,choice] of [['白桦林','确认'],['秋日','取消']]){
  const page=await open(name)
  const seen=page.waitForResponse(r=>r.url().endsWith('/api/refresh-progress')&&r.request().postDataJSON().step===4)
  for(let i=0;i<4;i++)await click(page)
  assert.equal((await seen).status(),200)
  const elsewhere=await open(name)
  await elsewhere.locator('.kjStep4').waitFor()
  await click(elsewhere)
  await click(elsewhere)
  const saved=elsewhere.waitForResponse(r=>r.url().endsWith('/api/refresh-progress')&&r.request().postDataJSON().step===7)
  await elsewhere.getByRole('button',{name:choice,exact:true}).click()
  assert.equal((await saved).status(),200)
  await reset(elsewhere)
  const late=await page.request.post(url+'/api/refresh-progress',{data:{member:name,step:2}})
  assert.equal((await late.json()).step,7)
  assert.equal((await page.request.post(url+'/api/refresh-progress',{data:{member:'其他人',step:7}})).status(),401)
  await page.reload()
  await reset(page)
  await reset(await open(name))
 }
 assert.equal((await guest.request.get(url+'/api/admin/refresh')).status(),403)
 assert.equal((await guest.request.post(url+'/api/admin/refresh/reset',{data:{id:1,version:0}})).status(),403)
 const admin=await guest.context().newPage()
 admin.setDefaultTimeout(15000)
 admin.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 await admin.goto(url+'/#admin')
 await admin.locator('.gate input').fill(readFileSync(join(dir,'.data/local-admin-key.txt'),'utf8').trim())
 await admin.locator('.gate button').click()
 await admin.getByRole('button',{name:'刷新事件'}).click()
 const row=label=>admin.locator('.eventAdmin tbody tr').filter({hasText:label})
 const entries=async()=>await (await admin.request.get(url+'/api/admin/refresh')).json()
 const record=async name=>(await entries()).find(r=>r.name===name)
 await row('老会员').filter({hasText:'旧版未记录'}).waitFor()
 await row('本机游客').filter({hasText:'亼卌'}).waitFor()
 await row('白桦林').filter({hasText:'确认'}).waitFor()
 await row('秋日').filter({hasText:'取消'}).waitFor()
 await admin.screenshot({path:join(root,'refresh-admin.png')})
 const resetRow=async label=>{
  await row(label).getByRole('button',{name:'重置进度'}).click()
  await row(label).filter({hasText:'未开始'}).waitFor()
 }
 await resetRow('本机游客')
 await guest.locator('.kjStep0').waitFor()
 await guest.reload()
 await guest.locator('.kjStep0').waitFor()
 await click(guest)
 await guest.locator('.kjStep1').waitFor()
 const old=await open('白桦林')
 await reset(old)
 const before=await record('白桦林')
 await resetRow('白桦林')
 const after=await record('白桦林')
 assert.equal(after.choice,'确认')
 assert.equal(after.chosenAt,before.chosenAt)
 assert.equal(after.step,0)
 assert.equal(after.version,before.version+1)
 assert.equal((await record('秋日')).step,7)
 const progress=data=>old.request.post(url+'/api/refresh-progress',{data:{member:'白桦林',...data}})
 assert.equal((await progress({version:0,step:7,choice:'取消'})).status(),409)
 assert.equal((await progress({version:1,step:7,choice:'不存在'})).status(),400)
 assert.equal((await progress({version:1,step:7})).status(),400)
 assert.equal((await progress({version:1,step:6,choice:'确认'})).status(),400)
 await old.reload()
 await old.locator('.kjStep0').waitFor()
 for(let i=0;i<6;i++)await click(old)
 const savedAgain=old.waitForResponse(r=>r.url().endsWith('/api/refresh-progress')&&r.request().postDataJSON().step===7)
 await old.getByRole('button',{name:'亼卌'}).click()
 assert.equal((await savedAgain).status(),200)
 await reset(old)
 await admin.getByRole('button',{name:'更新列表'}).click()
 await row('白桦林').filter({hasText:'亼卌'}).waitFor()
 assert.equal((await record('白桦林')).step,7)
 await progress({version:1,step:7,choice:'确认'})
 assert.equal((await record('白桦林')).choice,'亼卌')
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{
 await browser?.close()
 if(proc.exitCode===null){const exit=once(proc,'exit');proc.kill();await exit}
 if(dirname(dir)===root&&dir.startsWith(join(root,'refresh-test-')))rmSync(dir,{recursive:true,force:true,maxRetries:3})
}
