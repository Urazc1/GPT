import { defineConfig, loadEnv } from "vite";
import { routes } from "./src/story/routes";
import vue from "@vitejs/plugin-vue";
import { loadPack } from "./tools/validate-content.mjs";
export default defineConfig(({ mode }) => {
  const legacy = mode === "legacy",
    online = mode === "online";
  const target = online
    ? loadEnv(mode, process.cwd(), "STORY_").STORY_API_TARGET ||
      "http://127.0.0.1:3100"
    : undefined;
  const paths = Object.values(routes).map(({ path }) =>
    path.replaceAll(".", "\\."),
  );
  return {
    base: "./",
    assetsInclude: ["**/*.cur", "**/*.bmp"],
    build: {
      outDir: legacy ? "dist" : online ? "dist-online" : "dist-b2",
      assetsInlineLimit: 32 * 1024 * 1024,
    },
    define: { __ONLINE__: online },
    plugins: [
      vue(),
      {
        name: "selected-desktop",
        enforce: "pre",
        resolveId(id) {
          if (id === "virtual:desktop") return "\0virtual:desktop";
          if (legacy && id === "./Mission.vue") return "\0empty-legacy";
          if (
            !legacy &&
            /^\.\/(?:QQ|QQLogin|Archive|LegacyWeb|LegacyOutside|Photo)\.vue$/.test(
              id,
            )
          )
            return "\0empty-legacy";
        },
        load(id) {
          if (id === "\0empty-legacy")
            return "export default {render(){ return null }}";
          if (id !== "\0virtual:desktop") return;
          if (legacy) return 'export {default} from "/src/catalog/legacy.ts"';
          return (
            "export default " +
            JSON.stringify(loadPack("content", (p) => this.addWatchFile(p)))
          );
        },
        transformIndexHtml(html) {
          return legacy ? html.replace("调查清单", "许航的旧电脑") : html;
        },
        generateBundle(_, bundle) {
          for (const file of Object.values(bundle)) {
            const text = file.type === "chunk" ? file.code : file.source;
            if (typeof text === "string" && /third[\s._-]*options/i.test(text))
              this.error(file.fileName + " 包含不应公开的剧情名称");
          }
        },
      },
    ],
    server: {
      fs: { strict: true },
      proxy: target
        ? {
            ["^(?:" + paths.join("|") + ")$"]: {
              target,
              bypass(req) {
                const allowed = Object.values(routes).some(
                  (r) => r.method === req.method && r.path === req.url,
                );
                return allowed ? undefined : false;
              },
            },
          }
        : undefined,
    },
  };
});
