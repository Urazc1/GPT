import { readFileSync, writeFileSync } from "node:fs";
const dir = (process.argv[2] || "dist") + "/";
const index = readFileSync(dir + "index.html", "utf8");
const source = (path) => readFileSync(dir + path, "utf8");
const html = index
  .replace(
    /<link [^>]*href="([^"]+\.css)"[^>]*>/,
    (_, css) => "<style>" + source(css) + "</style>",
  )
  .replace(
    /<script [^>]*src="([^"]+\.js)"[^>]*><\/script>/,
    (_, js) =>
      '<script type="module">' +
      source(js).replace(/<\/script/gi, (t) => "<\\/" + t.slice(2)) +
      "</script>",
  );
if (
  /<(?:script|link|img)\b[^>]*\b(?:src|href)=["']\.\/assets\//i.test(html) ||
  /url\(["']?\.\/assets\//i.test(html) ||
  !html.includes("<style>") ||
  !html.includes('<script type="module">')
)
  throw new Error("Failed to inline demo resources");
writeFileSync(dir + "试玩版.html", html);
