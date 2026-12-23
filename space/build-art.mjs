import {draw} from './pictures.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for(const theme of ['night','green','pink','sea'])writeFileSync('public/'+theme+'.jpg',draw(theme).toBuffer('image/jpeg',93))
