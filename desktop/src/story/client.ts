import { routes } from "./routes.ts";
export interface Snapshot {
  instanceId: string;
  worldId: string;
  playerId: string;
  displayName?: string;
  mode?: "coop" | "solo";
  revision: number;
  contentVersion: string;
  canSubmit: boolean;
  devices: string[];
  theme: "normal" | "red";
  lastEnding?: string;
}
export type Result =
  "NE" | "BE" | "HE" | "CE" | "pending" | "invalid" | "closed";
export interface Device {
  instanceId: string;
  worldId: string;
  playerId: string;
  revision: number;
  contentVersion: string;
  entries: {
    id: string;
    name: string;
    parent: string;
    kind: "text" | "folder" | "locked";
    body?: string;
    date?: string;
  }[];
}
export interface Client {
  state(): Promise<Snapshot | null>;
  create(displayName: string, requestId: string): Promise<Snapshot>;
  observe(contentKey: string, operationId: string): Promise<Snapshot>;
  submit(
    answers: string[],
    submissionId: string,
  ): Promise<{ result: Result; completion?: number }>;
  device(signal?: AbortSignal): Promise<Device>;
}
export const keyFor = (s: Snapshot) =>
  "xch:desktop:v2:" + s.instanceId + ":" + s.worldId + ":" + s.playerId;
export function valid(s: Snapshot, version: string) {
  return (
    !!s &&
    [s.playerId, s.worldId, s.instanceId].every(
      (k) => typeof k === "string" && /^[\w.-]+$/.test(k),
    ) &&
    s.contentVersion === version &&
    Number.isSafeInteger(s.revision) &&
    s.revision >= 0 &&
    (s.displayName === undefined || typeof s.displayName === "string") &&
    (s.mode === undefined || s.mode === "coop" || s.mode === "solo") &&
    typeof s.canSubmit === "boolean" &&
    Array.isArray(s.devices) &&
    s.devices.every((id) => typeof id === "string") &&
    ["normal", "red"].includes(s.theme)
  );
}
export function online(
  version: string,
  transport: typeof fetch = fetch,
): Client {
  let cached: { etag: string; value: Snapshot } | undefined;
  let sequence = 0;
  async function request(
    operation: keyof typeof routes,
    data?: unknown,
    signal?: AbortSignal,
  ) {
    const { path, method } = routes[operation];
    const headers = new Headers({ Accept: "application/json" });
    if (data) headers.set("Content-Type", "application/json");
    if (operation === "state" && cached)
      headers.set("If-None-Match", cached.etag);
    const r = await transport(path, {
      method,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
        : AbortSignal.timeout(8000),
      body: data ? JSON.stringify(data) : undefined,
    });
    if (operation === "state" && [401, 204, 304].includes(r.status)) return r;
    if (!r.ok) throw Error("同步失败");
    return r;
  }
  async function readSnapshot(r: Response): Promise<Snapshot> {
    const s = await r.json();
    if (!valid(s, version)) throw Error("副本快照格式或版本不匹配");
    return s;
  }
  function invalidate() {
    sequence++;
    cached = undefined;
  }
  return {
    async state() {
      const current = ++sequence,
        previous = cached;
      const r = await request("state");
      if (r.status === 304) {
        if (!previous || previous !== cached) throw Error("快照已过期");
        return previous.value;
      }
      if (r.status === 401 || r.status === 204) {
        if (current === sequence) invalidate();
        return null;
      }
      const value = await readSnapshot(r);
      const etag = r.headers.get("ETag");
      if (current === sequence) cached = etag ? { etag, value } : undefined;
      return value;
    },
    async create(displayName, requestId) {
      invalidate();
      return readSnapshot(await request("create", { displayName, requestId }));
    },
    async observe(contentKey, operationId) {
      const s = await readSnapshot(
        await request("observe", {
          contentKey,
          operationId,
          action: "read",
          contentVersion: version,
        }),
      );
      invalidate();
      return s;
    },
    async submit(answers, submissionId) {
      const r = await request("submit", {
        answers,
        submissionId,
        contentVersion: version,
      });
      invalidate();
      const reply = await r.json();
      if (
        !["NE", "BE", "HE", "CE", "pending", "invalid", "closed"].includes(
          reply?.result,
        ) ||
        (reply.completion !== undefined &&
          (!Number.isFinite(reply.completion) ||
            reply.completion < 0 ||
            reply.completion > 100))
      )
        throw Error("提交结果格式错误");
      return reply;
    },
    async device(signal) {
      return (await request("device", undefined, signal)).json();
    },
  };
}
export function demo(
  version: string,
  issues: { pageId: string; fileId: string }[],
  read: () => string | null,
  write: (s: string) => void,
  result: Result = "NE",
): Client {
  const data = JSON.parse(read() || "null") || {
    name: "",
    id: "",
    seen: [] as string[],
  };
  if (!Array.isArray(data.seen)) throw Error("存档不可读");
  const save = () => write(JSON.stringify(data));
  function snapshot(): Snapshot {
    const count = issues.filter(
      (x) => data.seen.includes(x.fileId) || data.seen.includes(x.pageId),
    ).length;
    return {
      instanceId: "next-time",
      worldId: "demo",
      playerId: data.id,
      displayName: data.name,
      revision: data.seen.length,
      contentVersion: version,
      canSubmit: count >= 3,
      devices: [],
      theme: "normal",
    };
  }
  return {
    async state() {
      return data.id ? snapshot() : null;
    },
    async create(name, id) {
      if (!data.id) {
        data.name = name;
        data.id = id;
        save();
      }
      return snapshot();
    },
    async observe(key) {
      if (!data.seen.includes(key)) {
        data.seen.push(key);
        save();
      }
      return snapshot();
    },
    async submit(answers) {
      if (!snapshot().canSubmit) return { result: "closed" };
      if (
        answers.length !== 4 ||
        answers.some((s) => !s.trim() || s.length > 500)
      )
        return { result: "invalid" };
      return { result, completion: result === "NE" ? 46 : undefined };
    },
    async device() {
      throw Error("不可用");
    },
  };
}
