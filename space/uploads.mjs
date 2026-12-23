import {randomUUID} from 'node:crypto'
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
 if(!data)invalid('缺少表单内容')
 return {data,uploads}
}
