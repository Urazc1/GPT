import pack from "virtual:desktop";
import { siteIndex } from "./sites";
export { pack };
export const { shell, story, contentVersion, endpoints } = pack.manifest;
export const legacy = pack.manifest.profile === "legacy";
export const sites = siteIndex(pack.pages);
export const actions = new Map(pack.actions.map((a) => [a.id, a]));
