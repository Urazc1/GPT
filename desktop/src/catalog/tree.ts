import type { Entry } from "../core.ts";
export function indexTree(entries: Entry[]) {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const childrenByParent = new Map<string, Entry[]>(),
    paths = new Map<string, Entry[]>();
  for (const e of entries) {
    const children = childrenByParent.get(e.parent) ?? [];
    children.push(e);
    childrenByParent.set(e.parent, children);
  }
  function chain(e: Entry) {
    const cached = paths.get(e.id);
    if (cached) return cached;
    const result: Entry[] = [],
      seen = new Set<string>();
    let p: Entry | undefined = e;
    while (p && !seen.has(p.id)) {
      seen.add(p.id);
      result.unshift(p);
      p = byId.get(p.parent);
    }
    if (p || result[0]?.parent) result.length = 0;
    paths.set(e.id, result);
    return result;
  }
  function visible(e: Entry | undefined, hidden: boolean) {
    if (!e) return false;
    const list = chain(e);
    return (
      !!list.length && list.every((x) => !x.trash && (hidden || !x.hidden))
    );
  }
  return { byId, childrenByParent, chain, visible };
}
