import Fastify from 'fastify'
import multipart from '@fastify/multipart'
import serve from '@fastify/static'
import {mkdirSync,existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {management} from './management.mjs'
import {registerSpaces} from './api.mjs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
if(existsSync('.env')&&!process.env.LOCAL_ONLY)process.loadEnvFile()
const test=!!process.env.LOCAL_ONLY
mkdirSync('.data',{recursive:true})
const app=Fastify({bodyLimit:24000})
app.setErrorHandler((err,req,res)=>{
 console.error(err.code)
 res.code(err.statusCode||500).send({error:err.publicMessage||(err.statusCode===413?'最多 6 个文件，单个不超过 20 MB':'请求失败，请稍后重试')})
})

await app.register(multipart,{limits:{files:6,fields:1,fileSize:20*1024*1024,fieldSize:24000,parts:8}})
const historic=['宽街站长','小北','追车的阿航','冬天不冷','北纬43度','夏至','阿布','老汽水','二道小马','小霸王','小斌','风筝线','快门一响','半杯可乐','木头琴','航拍不是航拍']
const people=new Map(historic.map((name,i)=>[100+i*67,{uid:100+i*67,name,avatar:i%12,portrait:''}]))
if(!test&&existsSync('.data/actors.json')){
 for(const actor of JSON.parse(readFileSync('.data/actors.json','utf8')))people.set(actor.uid,actor)
}
registerSpaces(app,{admin:management(app,test),actors:()=>Array.from(people.values()),test})
app.get('/',async(req,res)=>res.redirect('/space/'))
if(existsSync('dist'))await app.register(serve,{root:resolve('dist'),prefix:'/space/'})
console.log('Space',await app.listen({host:'127.0.0.1',port:Number(process.env.PORT||(test?3201:3200))}))
