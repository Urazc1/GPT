// The browser and Vite share this allowlist. Internal story events stay server-side.
const base = "/api/story/v1/";
export const routes = {
  create: { method: "POST", path: base + "players" },
  state: { method: "GET", path: base + "state" },
  observe: { method: "POST", path: base + "observations" },
  submit: { method: "POST", path: base + "submissions" },
  device: { method: "GET", path: base + "devices/usb.xu" },
} as const;
