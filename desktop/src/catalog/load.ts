import type { Entry } from "../core.ts";
export type Action = { id: string } & (
  | { type: "offlineLink"; endpoint: string }
  | {
      type: "saveText";
      targetFolder: string;
      fileKey: string;
      name: string;
      body: string;
    }
  | { type: "openPage"; pageId: string }
  | { type: "openFile"; fileId: string }
);
export type Page = {
  id: string;
  title: string;
  summary: string;
  date: string;
  url: string;
  keywords: string[];
  channels: string[];
  template: "article" | "snapshot";
  blocks: (
    | { kind: "paragraph"; text: string }
    | { kind: "action"; actionId: string; label: string }
  )[];
};
export type Story = {
  opening: string;
  task: string;
  date: string;
  issues: { title: string; prompt: string; fileId: string; pageId: string }[];
};
export interface Pack {
  manifest: {
    profile: string;
    contentVersion: string;
    endpoints: Record<string, string>;
    shell: {
      note?: string;
      desktop: string[];
      recent: string[];
      favorites: string[];
      home: string;
      downloads: string;
      navigation?: Record<string, string>;
    };
    story?: Story;
  };
  entries: (Omit<Entry, "body" | "date"> & {
    nameFrom?: string;
    body?: string;
    date?: string;
  })[];
  pages: Page[];
  actions: Action[];
  bin: string[];
}
export function materialize(pack: Pack, displayName: string): Entry[] {
  return pack.entries.map(({ nameFrom, ...e }) => ({
    ...e,
    name:
      nameFrom === "player.displayName" && displayName ? displayName : e.name,
    date: e.date ?? "",
    body: e.body ?? "",
  }));
}
