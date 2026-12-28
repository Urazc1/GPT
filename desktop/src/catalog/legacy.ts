import { files, bin, desktop, pages } from "../content";
import { routes, scope } from "./legacyNavigation";
import type { Pack } from "./load";
const legacy: Pack = {
  manifest: {
    profile: "legacy",
    contentVersion: "legacy",
    endpoints: {},
    shell: {
      home: "home",
      note: "周五交物理卷子\n买两节电池\n第四期再找找原帖\n照片还没整理",
      desktop,
      recent: ["index", "walk", "print", "list", "friend"],
      favorites: ["cache", "photo", "space", "a", "soft"],
      downloads: "dl",
      navigation: routes,
    },
  },
  entries: files,
  bin,
  pages: pages.map(([id, title, summary, date]) => ({
    id,
    title,
    summary,
    date,
    url: "http://local.test/" + id,
    keywords: [],
    channels: [
      "网页",
      ...Object.keys(scope).filter((k) => scope[k].includes(id)),
    ],
    template: "article",
    blocks: [
      { kind: "paragraph", text: summary },
      ...(["a", "b", "c"].includes(id)
        ? [
            {
              kind: "action" as const,
              actionId: "legacy.cache",
              label: "原帖地址",
            },
          ]
        : id === "photo"
          ? [
              {
                kind: "action" as const,
                actionId: "legacy.photo",
                label: "湖西路.jpg",
              },
            ]
          : []),
    ],
  })),
  actions: [
    { id: "legacy.cache", type: "openPage", pageId: "cache" },
    { id: "legacy.photo", type: "openFile", fileId: "print" },
  ],
};
export default legacy;
