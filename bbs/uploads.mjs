import {randomUUID} from 'node:crypto'
import multipart from '@fastify/multipart'
import {DatabaseSync} from 'node:sqlite'
const MB=1024*1024
const types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',flac:'audio/flac',m4a:'audio/mp4'}
function invalid(message){throw Object.assign(new Error(message),{statusCode:400,publicMessage:message})}
function fileInfo(name,bytes){
 const ext=name.split('.').pop().toLowerCase()
 const mime=Object.hasOwn(types,ext)?types[ext]:'application/octet-stream'
 const hex=bytes.subarray(0,12).toString('hex')
 const magic={jpg:/^ffd8ff/,jpeg:/^ffd8ff/,png:/^89504e470d0a1a0a/,gif:/^47494638/,webp:/^52494646........57454250/,mp3:/^(494433|ff[ef])/,wav:/^52494646........57415645/,ogg:/^4f676753/,flac:/^664c6143/,m4a:/^........66747970/}
 if(!bytes.length||!name||name.length>128||/[\\/\x00-\x1f\u202a-\u202e]/.test(name))invalid('文件名不合规或文件为空')
 if(mime==='application/octet-stream'){
  if(!['zip','rar','7z','pdf','txt','doc','docx','xls','xlsx','ppt','pptx','mid','midi','lrc','srt'].includes(ext))invalid('不支持此格式，请先打包为 ZIP')
 }else if(!magic[ext].test(hex))invalid('文件内容与扩展名不符')
 return {id:randomUUID(),name,mime,bytes}
}
export async function readSubmission(req){
 if(!req.isMultipart())return {data:req.body||{},uploads:[]}
 const uploads=[]
 let data,size=0
 for await(const part of req.parts()){
  if(part.type==='file'){
   const bytes=await part.toBuffer()
   size+=bytes.length
   if(part.file.truncated||size>40*MB)invalid('单个文件上限 20 MB，合计上限 40 MB')
   uploads.push(fileInfo(part.filename,bytes))
  }else if(part.fieldname==='payload'){
   try{data=JSON.parse(part.value)}catch{invalid('表单格式错误')}
  }
 }
 if(!data)invalid('缺少帖子内容')
 return {data,uploads}
}
export function uploads(app,remote,canRead){
 app.register(multipart,{limits:{files:6,fields:1,fileSize:20*MB,fieldSize:24000,parts:8}})
 const db=new DatabaseSync(remote?'.data/attachments.db':'.data/local-attachments.db')
 db.exec('CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,post TEXT,name TEXT,mime TEXT,bytes BLOB,downloads INTEGER DEFAULT 0)')
 const info=db.prepare('SELECT id,name,mime,length(bytes) size,downloads,post FROM files WHERE id=?')
 const add=db.prepare('INSERT INTO files(id,post,name,mime,bytes) VALUES(?,?,?,?,?)')
 const remove=db.prepare('DELETE FROM files WHERE id=? AND post=?')
 app.get('/api/file/:id',async(req,res)=>{
  const f=info.get(req.params.id)
  if(!f||!await canRead(req,f.post,f.id))return res.code(404).send({error:'附件不存在或无权限'})
  const download=req.query.download==='1'||f.mime==='application/octet-stream'
  const disposition=download?'attachment':'inline'
  res.header('Content-Disposition',disposition+"; filename*=UTF-8''"+encodeURIComponent(f.name).replaceAll("'","%27"))
   .header('X-Content-Type-Options','nosniff').header('Content-Security-Policy',"default-src 'none'; sandbox")
   .header('Cross-Origin-Resource-Policy','same-origin').header('Accept-Ranges','bytes')
   .type(download?'application/octet-stream':f.mime)
  let start=0,end=f.size-1
  if(req.headers.range){
   const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
   if(m){
    start=m[1]?Number(m[1]):Math.max(0,f.size-Number(m[2]))
    if(m[1]&&m[2])end=Math.min(Number(m[2]),end)
   }
   if(!m||start>end)return res.code(416).header('Content-Range','bytes */'+f.size).send()
   res.code(206).header('Content-Range','bytes '+start+'-'+end+'/'+f.size)
  }
  if(download&&req.method==='GET'&&!start)db.prepare('UPDATE files SET downloads=downloads+1 WHERE id=?').run(f.id)
  const row=db.prepare('SELECT substr(bytes,?,?) AS chunk FROM files WHERE id=?').get(start+1,end-start+1,f.id)
  return res.send(Buffer.from(row.chunk))
 })
 return {
  metadata:p=>p.files.map(id=>info.get(id)).filter(x=>x?.post===p.id),
  async save(id,files,removed,write){
   try{
    for(const f of files)add.run(f.id,id,f.name,f.mime,f.bytes)
    await write()
   }catch(e){for(const f of files)remove.run(f.id,id);throw e}
   for(const old of removed)remove.run(old,id)
  }
 }
}
