import type { PlayerInventory } from "./types";

/**
 * Persistence contract for the inventory. Values are the serialized save (versioned JSON string),
 * so the engine keeps validating every load regardless of where it comes from.
 * Methods may be sync or async (local DB, remote API...).
 */
export interface InventoryStorageAdapter {
  load(): string | null | Promise<string | null>;
  save(serialized: string, inventory: PlayerInventory): void | Promise<void>;
}

export const INVENTORY_STORAGE_KEY = "pokemon-player-v1";
export const INVENTORY_SAVE_VERSION = 3;

/** Serializes an inventory into the versioned save format read by decodeInventory. */
export function encodeInventory(inventory: PlayerInventory): string {
  return JSON.stringify({ version: INVENTORY_SAVE_VERSION, inventory });
}

/** Default adapter: browser localStorage (no-op when unavailable, e.g. during SSR). */
export function createLocalStorageAdapter(key: string = INVENTORY_STORAGE_KEY): InventoryStorageAdapter {
  return {
    load: () => (typeof localStorage === "undefined" ? null : localStorage.getItem(key)),
    save: (serialized) => {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, serialized);
    },
  };
}

/** In-memory adapter, handy for tests and hosts without persistence. */
export function createMemoryStorageAdapter(initial: string | null = null): InventoryStorageAdapter & { readonly value: string | null } {
  let value = initial;
  return {
    get value() { return value; },
    load: () => value,
    save: (serialized) => { value = serialized; },
  };
}

export const localStorageAdapter: InventoryStorageAdapter = createLocalStorageAdapter();
