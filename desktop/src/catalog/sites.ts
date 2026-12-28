import { match, normalize } from "../core.ts";
import type { Page } from "./load.ts";
export function parseSearch(s: string) {
  if (s.startsWith("s:")) return { term: s.slice(2), channel: "网页" };
  if (s.startsWith("scope:")) {
    const split = s.indexOf(":", 6);
    if (split > 6)
      return { term: s.slice(split + 1), channel: s.slice(6, split) };
  }
}
const home = "http://www.hao123.test/";
export function siteIndex(pages: Page[]) {
  const pageById = new Map(pages.map((p) => [p.id, p]));
  const urlToPage = new Map(pages.map((p) => [p.url, p.id]));
  const channels = new Map<string, Page[]>();
  for (const page of pages)
    for (const channel of page.channels) {
      const a = channels.get(channel) ?? [];
      a.push(page);
      channels.set(channel, a);
    }
  function resolve(input: string) {
    const s = input.trim();
    if (!s) return "history";
    if (parseSearch(s)) return s;
    if (/^(?:https?:\/\/)?(?:www\.)?hao123\.(?:test|com)\/?$/i.test(s))
      return "home";
    const internal = s.replace(/^http:\/\/local\.test\//, "");
    if (["home", "history", "downloads", "star"].includes(internal))
      return internal;
    if (
      /^(?:[a-z][\w+.-]*:\/\/|https?:|www\.|[^\s/]+\.[a-z]{2,}(?:[/?#:]|$))/i.test(
        s,
      )
    ) {
      try {
        const url = new URL(s.includes("://") ? s : "https://" + s);
        return urlToPage.get(url.href) ?? "offline:" + s;
      } catch {
        return "offline:" + s;
      }
    }
    return "s:" + s;
  }
  function address(s: string) {
    return (
      parseSearch(s)?.term ??
      (s.startsWith("offline:")
        ? s.slice(8)
        : s === "home"
          ? home
          : (pageById.get(s)?.url ?? "http://local.test/" + s))
    );
  }
  function search(term: string, channel: string) {
    if (!normalize(term)) return [];
    const rank = (p: Page) =>
      normalize(p.title) === normalize(term)
        ? 3
        : match(term, p.title, ...p.keywords)
          ? 2
          : 1;
    return (channels.get(channel) ?? [])
      .filter((p) => match(term, p.title, p.summary, ...p.keywords))
      .sort((a, b) => rank(b) - rank(a) || (a.id < b.id ? -1 : 1));
  }
  return { pageById, urlToPage, channels, resolve, address, search };
}
