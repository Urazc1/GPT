import { ref, computed, shallowRef } from "vue";
import { story, legacy, contentVersion, sites } from "../catalog/profile";
import {
  demo,
  online,
  keyFor,
  valid,
  type Snapshot,
  type Client,
} from "./client";
import { mountDevice } from "./device";
import type { Entry } from "../core";
declare const __ONLINE__: boolean;
export const network = __ONLINE__;
export const snapshot = ref<Snapshot | null>(null),
  device = shallowRef<Entry[]>([]),
  volatile = ref(false),
  syncError = ref(""),
  ready = ref(legacy),
  busy = ref(false);
export const identity = computed(() =>
  snapshot.value ? keyFor(snapshot.value) : "",
);
export const requestId = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
const demoKey = "xch:story:demo",
  pendingKey = "xch:story:create:" + (network ? "online" : "demo");
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    volatile.value = true;
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    volatile.value = true;
  }
}
let pending = legacy ? null : read(pendingKey);
let client: Client,
  epoch = 0,
  deviceRequest = 0;
let deviceRead: AbortController | undefined;
function cancelDevice() {
  deviceRequest++;
  deviceRead?.abort();
  deviceRead = undefined;
  if (device.value.length) device.value = [];
}
const observations = new Map<string, string>();
function setCurrent(s: Snapshot | null) {
  if (s && !valid(s, contentVersion)) throw Error("版本不匹配");
  if (
    s &&
    identity.value === keyFor(s) &&
    s.revision < snapshot.value!.revision
  )
    return;
  if (!s || identity.value !== keyFor(s)) {
    ++epoch;
    cancelDevice();
    observations.clear();
  }
  if (!s?.devices.includes("usb.xu")) cancelDevice();
  if (s && !s.displayName && identity.value === keyFor(s))
    s = { ...s, displayName: snapshot.value?.displayName };
  snapshot.value = s;
  ready.value = true;
  syncError.value = "";
  if (s?.devices.includes("usb.xu") && !device.value.length)
    void fetchDevice(s);
}
async function fetchDevice(s: Snapshot) {
  deviceRead?.abort();
  deviceRead = new AbortController();
  const seq = ++deviceRequest;
  try {
    const payload = await client.device(deviceRead.signal);
    if (seq !== deviceRequest || snapshot.value?.revision !== s.revision)
      return;
    device.value = mountDevice(s, payload);
  } catch {
    if (seq === deviceRequest) syncError.value = "设备读取失败，点击重试";
  }
}
let poll = 0;
export async function refresh() {
  if (legacy || busy.value) return;
  const n = ++poll,
    generation = epoch;
  try {
    if (!client)
      client = network
        ? online(contentVersion)
        : demo(
            contentVersion,
            story!.issues,
            () => read(demoKey),
            (v) => write(demoKey, v),
          );
    const s = await client.state();
    if (n !== poll || generation !== epoch) return;
    setCurrent(s);
    if (s && pending) {
      pending = "";
      write(pendingKey, "");
    }
    if (s && observations.size)
      for (const key of observations.keys()) void observe(key);
  } catch {
    if (n === poll && generation === epoch)
      syncError.value = "无法同步副本，点击重试";
  }
}
export async function register(name: string) {
  if (!name || busy.value) return;
  busy.value = true;
  poll++;
  try {
    if (!pending) {
      pending = requestId();
      write(pendingKey, pending);
    }
    const s = await client.create(name, pending);
    setCurrent({ ...s, displayName: s.displayName || name });
    pending = "";
    write(pendingKey, "");
  } catch {
    syncError.value = "建档未确认，请用原用户名重试";
  } finally {
    busy.value = false;
  }
}
export async function observe(key: string) {
  if (!snapshot.value || !story) return;
  if (
    !story.issues.some((i) => i.fileId === key || i.pageId === key) &&
    !key.startsWith("usb.xu.") &&
    !sites.pageById.has(key)
  )
    return;
  const gen = epoch,
    id = observations.get(key) || requestId();
  observations.set(key, id);
  try {
    const s = await client.observe(key, id);
    if (gen !== epoch || keyFor(s) !== identity.value) return;
    setCurrent(s);
    observations.delete(key);
  } catch {
    if (gen === epoch) syncError.value = "调查记录待同步，点击重试";
  }
}
export async function sendAnswers(answers: string[], id: string) {
  const gen = epoch;
  const reply = await client.submit(answers, id);
  if (gen !== epoch) return;
  if (reply.result === "HE" || reply.result === "CE") await refresh();
  if (gen === epoch) return reply;
}
if (!legacy) {
  void refresh();
  if (network) {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) void refresh();
    });
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    setInterval(() => {
      if (!document.hidden) void refresh();
    }, 20000);
  }
  window.addEventListener("storage", (e) => {
    if (e.key === demoKey && !network) {
      try {
        if (JSON.parse(e.newValue || "null")?.id !== snapshot.value?.playerId)
          location.reload();
      } catch {
        syncError.value = "存档不可读，点击重试";
      }
    }
  });
}
