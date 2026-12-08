/** In-browser mock of the Mood n Task host used by /dev-host. Implements HostApiV1 exactly. */
import * as React from "react";
import * as ReactDOM from "react-dom";
import { unzipSync } from "fflate";
import {
  HOST_API_VERSION, HOST_GLOBAL, type HostApiV1, type HostEventMap, type HostEventName, type PkmnManifest,
  type PluginModule, type ScreenProps, type SlotName, type SlotPropsMap,
} from "./host-api";
import { verifyPackage } from "./verify";
import { DEV_PUBLIC_KEY, PROD_PUBLIC_KEY } from "./keys";

type AnyHandler = (p: HostEventMap[HostEventName]) => void;

export function createLabHost(opts: { today: () => string; onChange: () => void }) {
  const handlers = new Map<HostEventName, Set<AnyHandler>>();
  const slots = new Map<SlotName, React.ComponentType<never>>();
  const screens = new Map<string, React.ComponentType<ScreenProps>>();
  let themeLink: HTMLLinkElement | null = null;
  const resources: Record<string, string> = {};
  const prefix = "mnt-lab:pkmn:";

  const host: HostApiV1 = {
    apiVersion: HOST_API_VERSION,
    React,
    ReactDOM,
    events: {
      on: (e, h) => { if (!handlers.has(e)) handlers.set(e, new Set()); handlers.get(e)!.add(h as AnyHandler); },
      off: (e, h) => { handlers.get(e)?.delete(h as AnyHandler); },
    },
    storage: {
      get: async (k) => localStorage.getItem(prefix + k),
      set: async (k, v) => { localStorage.setItem(prefix + k, v); },
      remove: async (k) => { localStorage.removeItem(prefix + k); },
    },
    slots: {
      register: (name, component) => {
        slots.set(name, component as React.ComponentType<never>); opts.onChange();
        return () => { if (slots.get(name) === (component as unknown)) { slots.delete(name); opts.onChange(); } };
      },
    },
    screens: {
      open: (id, c) => { screens.set(id, c); opts.onChange(); },
      close: (id) => { if (screens.delete(id)) opts.onChange(); },
    },
    theme: {
      apply: (url) => {
        themeLink?.remove();
        themeLink = Object.assign(document.createElement("link"), { rel: "stylesheet", href: url });
        themeLink.dataset["mntPluginTheme"] = "pkmn";
        document.head.appendChild(themeLink);
      },
      remove: () => { themeLink?.remove(); themeLink = null; },
    },
    today: opts.today,
    plugin: { version: "source", resolve: (f) => resources[f] ?? "", assetsBaseUrl: "" },
  };

  return {
    host,
    emit<E extends HostEventName>(e: E, payload: HostEventMap[E]) { handlers.get(e)?.forEach((h) => h(payload)); },
    slot<S extends SlotName>(name: S) { return slots.get(name) as React.ComponentType<SlotPropsMap[S]> | undefined; },
    screens: () => [...screens.entries()],
    setResources(version: string, files: Record<string, string>) {
      Object.keys(resources).forEach((k) => delete resources[k]);
      Object.assign(resources, files);
      host.plugin = { ...host.plugin, version };
    },
  };
}
export type LabHost = ReturnType<typeof createLabHost>;

const ASSET_CACHE_KEY = "mnt-lab:assets-version";

/** Two-phase install exactly as documented for Mood n Task (minus the service worker). */
export async function installFromManifest(lab: LabHost, manifestUrl: string, log: (s: string) => void): Promise<PluginModule> {
  const res = await fetch(manifestUrl, { cache: "no-store" });
  if (!res.ok) throw new Error(`manifest ${res.status}`);
  const manifest = (await res.json()) as PkmnManifest;
  const key = manifest.keyId === "dev" ? DEV_PUBLIC_KEY : PROD_PUBLIC_KEY;
  if (!key) throw new Error("chiave pubblica di produzione non configurata (docs/PUBLIC_KEY.txt)");
  log(`Manifest: plugin ${manifest.plugin.version}, asset ${manifest.assets.version}, chiave ${manifest.keyId}`);
  // Phase 1: plugin code.
  const pluginZip = new Uint8Array(await (await fetch(new URL(manifest.plugin.url, new URL(manifestUrl, location.href)))).arrayBuffer());
  const v = await verifyPackage({ manifest, pluginZip, publicKey: key });
  if (!v.ok) throw new Error(`verifica fallita: ${v.error}`);
  log(`Fase 1: firma Ed25519 e SHA-256 del codice verificate (${(pluginZip.length / 1024).toFixed(0)} KB)`);
  const files = unzipSync(pluginZip);
  const blobUrl = (name: string, type: string) => URL.createObjectURL(new Blob([files[name] as BlobPart], { type }));
  lab.setResources(manifest.plugin.version, {
    "plugin.js": blobUrl("plugin.js", "text/javascript"),
    "plugin.css": blobUrl("plugin.css", "text/css"),
    "theme.css": blobUrl("theme.css", "text/css"),
  });
  // Phase 2: assets, only when missing or outdated.
  if (localStorage.getItem(ASSET_CACHE_KEY) === manifest.assets.version) {
    log(`Fase 2: asset ${manifest.assets.version} già in cache, download saltato`);
  } else {
    const assetsZip = new Uint8Array(await (await fetch(new URL(manifest.assets.url, new URL(manifestUrl, location.href)))).arrayBuffer());
    const va = await verifyPackage({ manifest, pluginZip, assetsZip, publicKey: key });
    if (!va.ok) throw new Error(`verifica asset fallita: ${va.error}`);
    const count = Object.keys(unzipSync(assetsZip)).length;
    localStorage.setItem(ASSET_CACHE_KEY, manifest.assets.version);
    log(`Fase 2: asset scaricati e verificati (${(assetsZip.length / 1024 / 1024).toFixed(1)} MB, ${count} file). Nel laboratorio sono serviti dalla radice del sito.`);
  }
  (globalThis as Record<string, unknown>)[HOST_GLOBAL] = lab.host;
  const mod = (await import(/* @vite-ignore */ lab.host.plugin.resolve("plugin.js"))) as { default: PluginModule };
  return mod.default;
}
export const clearAssetCache = () => localStorage.removeItem(ASSET_CACHE_KEY);
