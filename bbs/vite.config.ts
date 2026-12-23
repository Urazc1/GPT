import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({plugins:[vue()],server:{port:5173,strictPort:true,
 fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.data/**','**/*.db*']},
 proxy:{'/api':'http://127.0.0.1:3100'}
}})
