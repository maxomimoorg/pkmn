/**
 * PKMN ⇄ Mood n Task — Host contract v1.
 * Single source of truth: docs/HOST_INTEGRATION.md embeds this file verbatim (a test enforces it).
 * Type-only module except for the constants at the bottom; it must never import React or app code.
 */
import type * as ReactNS from "react";
import type * as ReactDOMNS from "react-dom";

export const HOST_API_VERSION = 1 as const;

/** "YYYY-MM-DD" in the user's local calendar, as decided by the host. */
export type DayKey = string;

export interface ActivityEventPayload {
  activityId: string;
  day: DayKey;
  /** ISO 8601 timestamp of the (un)completion. */
  completedAt: string;
  /**
   * Origin of the change. Only "user" (the default when omitted) can earn rewards:
   * "import" (bulk import / restore) and "sync" (another device) never do.
   */
  source?: "user" | "import" | "sync";
}

export interface HostEventMap {
  "activity.completed": ActivityEventPayload;
  "activity.uncompleted": ActivityEventPayload;
}
export type HostEventName = keyof HostEventMap;
export type HostEventHandler<E extends HostEventName> = (payload: HostEventMap[E]) => void;

/** Async key/value storage isolated per plugin (e.g. Dexie table, encrypted). Values are strings. */
export interface HostStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface DayActionBarProps {
  day: DayKey;
}
export interface ActivityRowBadgeProps {
  activityId: string;
  day: DayKey;
}
export interface RewardNotifyProps {
  /** Host-provided close callback for its toast region (optional). */
  onDismiss?: () => void;
}
export type SettingsSectionProps = Record<string, never>;

export interface SlotPropsMap {
  /** Inside the day view's action row, next to "+ Nuova attività"; the host gives it 1/4 of the row. */
  "day.actionBar": DayActionBarProps;
  /** Rendered at the end of every activity row. */
  "activity.rowBadge": ActivityRowBadgeProps;
  /** Mounted once in the host's toast/notification region. */
  "reward.notify": RewardNotifyProps;
  /** Mounted inside the host's settings page as its own section. */
  "settings.section": SettingsSectionProps;
}
export type SlotName = keyof SlotPropsMap;
export type SlotComponent<S extends SlotName> = ReactNS.ComponentType<SlotPropsMap[S]>;

export interface ScreenProps {
  close: () => void;
}

export interface PluginResources {
  /** Installed plugin version (from manifest.plugin.version). */
  version: string;
  /** Returns a URL the browser can load for a file of the plugin package (e.g. "theme.css"). */
  resolve(file: "plugin.js" | "plugin.css" | "theme.css"): string;
  /** Base URL of the extracted asset package, e.g. "/plugins/pkmn/assets" ("" = site root). */
  assetsBaseUrl: string;
}

export interface HostApiV1 {
  apiVersion: typeof HOST_API_VERSION;
  /** Host React instances: the plugin bundle contains no React copy of its own. */
  React: typeof ReactNS;
  ReactDOM: typeof ReactDOMNS;
  events: {
    on<E extends HostEventName>(event: E, handler: HostEventHandler<E>): void;
    off<E extends HostEventName>(event: E, handler: HostEventHandler<E>): void;
  };
  storage: HostStorage;
  slots: {
    /** Registers (or replaces) the plugin's component for a slot; returns an unregister function. */
    register<S extends SlotName>(name: S, component: SlotComponent<S>): () => void;
  };
  screens: {
    /** Shows a full-screen overlay owned by the host (focus trap, Esc, back button). */
    open(id: string, component: ReactNS.ComponentType<ScreenProps>): void;
    close(id: string): void;
  };
  theme: {
    /** Injects a <link rel="stylesheet"> for the plugin theme; one theme at a time. */
    apply(cssUrl: string): void;
    remove(): void;
  };
  /** Current day in the user's calendar. */
  today(): DayKey;
  plugin: PluginResources;
}

/** Shape of plugin.js default export. */
export interface PluginModule {
  id: "pkmn";
  apiVersion: typeof HOST_API_VERSION;
  activate(host: HostApiV1): void | Promise<void>;
  /** Removes slots, screens, theme and listeners. Data stays in host.storage. */
  deactivate(): void | Promise<void>;
  /** Called on uninstall after deactivate: deletes every key the plugin wrote. */
  uninstall?(host: HostApiV1): Promise<void>;
}

/** The host sets this global before `import()`-ing plugin.js (the bundle resolves react/react-dom from it). */
export const HOST_GLOBAL = "__MNT_HOST__" as const;

/** Stable host attributes the GBA theme may target. Never Tailwind classes. */
export const MNT_ATTRIBUTES = [
  "app", "header", "nav", "day-view", "day-actions", "new-activity", "activity-list",
  "activity-row", "activity-check", "activity-title", "card", "button", "input",
  "settings", "toast-region", "screen-overlay",
] as const;
export type MntAttribute = (typeof MNT_ATTRIBUTES)[number];

/** Storage keys written by the plugin (all removed on uninstall). */
export const PKMN_STORAGE_KEYS = { inventory: "pkmn.inventory", ledger: "pkmn.ledger", preset: "pkmn.preset" } as const;

/** manifest.json published next to the packages. */
export interface PkmnManifest {
  name: "pkmn";
  plugin: { version: string; url: string; sha256: string; signature: string; apiVersion: typeof HOST_API_VERSION };
  assets: { version: string; url: string; sha256: string };
  /** "prod" = signed with PKMN_SIGNING_SECRET; "dev" = public dev key, hosts must reject it in production. */
  keyId: "prod" | "dev";
}

/** Exact bytes signed with Ed25519 (UTF-8): binds plugin and asset hashes together. */
export function signedMessage(m: Pick<PkmnManifest, "plugin" | "assets">): string {
  return `pkmn|api${m.plugin.apiVersion}|plugin:${m.plugin.version}:${m.plugin.sha256}|assets:${m.assets.version}:${m.assets.sha256}`;
}
