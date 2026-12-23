import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({base:'/space/',plugins:[vue()],server:{proxy:{'/api':'http://127.0.0.1:3200'},fs:{deny:['.env','.env.*','**/.data/**','**/*.db*','**/.git/**','**/*.mjs']}}})
