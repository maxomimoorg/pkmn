import { createContext, useContext, useMemo, type ReactElement, type ReactNode } from "react";
import { DEFAULT_RULES, resolveGameRules } from "./config";
import { DEFAULT_ASSETS, resolveAssets, type PokemonAssetConfig, type PokemonAssetOverride } from "./assets";
import type { InventoryStorageAdapter } from "./storage";
import type { GameRulesConfig, GameRulesOverride } from "./types";

const PokemonRulesContext = createContext<GameRulesConfig>(DEFAULT_RULES);
const PokemonAssetsContext = createContext<PokemonAssetConfig>(DEFAULT_ASSETS);
const PokemonStorageContext = createContext<InventoryStorageAdapter | undefined>(undefined);

export interface PokemonProviderProps {
  rules?: Partial<GameRulesConfig> | GameRulesOverride;
  /** Base URLs for icons; omitted keys keep the public-root defaults. */
  assets?: PokemonAssetOverride;
  /** Inventory persistence; localStorage when omitted. Keep the reference stable (useMemo / module constant). */
  storage?: InventoryStorageAdapter;
  children: ReactNode;
}

/** Propagates rules, asset URLs and persistence to every component and hook of the module. */
export function PokemonProvider({ rules, assets, storage, children }: PokemonProviderProps): ReactElement {
  const resolved = useMemo(() => resolveGameRules(rules), [rules]);
  const assetKey = assets ? JSON.stringify(assets) : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const resolvedAssets = useMemo(() => resolveAssets(assets), [assetKey]);
  return (
    <PokemonRulesContext.Provider value={resolved}>
      <PokemonAssetsContext.Provider value={resolvedAssets}>
        <PokemonStorageContext.Provider value={storage}>{children}</PokemonStorageContext.Provider>
      </PokemonAssetsContext.Provider>
    </PokemonRulesContext.Provider>
  );
}

/** Active rules from the nearest PokemonProvider (fallback: DEFAULT_RULES). */
export function usePokemonRules(): GameRulesConfig {
  return useContext(PokemonRulesContext);
}
/** Active asset base URLs (fallback: DEFAULT_ASSETS). */
export function usePokemonAssets(): PokemonAssetConfig {
  return useContext(PokemonAssetsContext);
}
/** Storage adapter injected by the host, or undefined (localStorage fallback). */
export function usePokemonStorage(): InventoryStorageAdapter | undefined {
  return useContext(PokemonStorageContext);
}
