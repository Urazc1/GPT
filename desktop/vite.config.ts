import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
export default defineConfig({
  base: "./",
  assetsInclude: ["**/*.cur", "**/*.bmp"],
  build: { assetsInlineLimit: 32 * 1024 * 1024 },
  plugins: [vue()],
  server: { fs: { strict: true } },
});
