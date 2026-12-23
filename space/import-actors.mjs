import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,writeFileSync} from 'node:fs'
if(!process.argv[2])throw Error('请指定论坛虚拟会员数据库路径')
const db=new DatabaseSync(process.argv[2],{readOnly:true})
const roles=db.prepare('SELECT uid,name,avatar,portrait FROM actors').all()
db.close()
mkdirSync(new URL('./.data/',import.meta.url),{recursive:true})
writeFileSync(new URL('./.data/actors.json',import.meta.url),JSON.stringify(roles),{mode:0o600})
console.log('已同步虚拟角色',roles.length)
