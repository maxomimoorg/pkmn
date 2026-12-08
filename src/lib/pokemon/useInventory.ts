import { useEffect, useRef, useState } from "react";
import type { PokemonEntry, PlayerInventory } from "./types";
import { decodeInventory, emptyInventory } from "./progression";
import { usePokemonRules, usePokemonStorage } from "./PokemonProvider";
import { encodeInventory, localStorageAdapter, type InventoryStorageAdapter } from "./storage";
export { INVENTORY_STORAGE_KEY } from "./storage";

export interface UseInventoryOptions {
  /** Local override of the provider's adapter. */
  storage?: InventoryStorageAdapter;
}

export function useInventory(entries: PokemonEntry[] | null, options: UseInventoryOptions = {}) {
  const rules = usePokemonRules();
  const injected = usePokemonStorage();
  const adapter = options.storage ?? injected ?? localStorageAdapter;
  const [inventory, setInventory] = useState<PlayerInventory>(emptyInventory);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;

  useEffect(() => {
    if (!entries) return;
    let alive = true;
    const done = (raw: string | null) => {
      if (!alive) return;
      setInventory(decodeInventory(raw, entries, rules));
      setReady(true);
    };
    const fail = () => { if (!alive) return; setStorageError(true); setReady(true); };
    try {
      const raw = adapter.load();
      if (raw instanceof Promise) raw.then(done, fail);
      else done(raw);
    } catch { fail(); }
    return () => { alive = false; };
  }, [entries, rules, adapter]);

  useEffect(() => {
    if (!ready) return;
    try {
      const r = adapterRef.current.save(encodeInventory(inventory), inventory);
      if (r instanceof Promise) r.catch(() => setStorageError(true));
    } catch { setStorageError(true); }
  }, [inventory, ready]);

  return { inventory, setInventory, ready, storageError };
}
