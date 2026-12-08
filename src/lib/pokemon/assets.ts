/** Base URLs for every image family the module renders. Hosts override any subset. */
export interface PokemonAssetConfig {
  pokemon: string;
  balls: string;
  items: string;
  /** Folder holding pokedex-frame-1.png / pokedex-frame-2.png ("" = site root). */
  pokedex: string;
}
export type PokemonAssetOverride = Partial<PokemonAssetConfig>;

/** Classic layout: icons served from the host's public root. */
export const DEFAULT_ASSETS: PokemonAssetConfig = {
  pokemon: "/pokemon-icons",
  balls: "/ball-icons",
  items: "/item-icons",
  pokedex: "",
};

const trimSlash = (s: string) => s.replace(/\/+$/, "");

/** Merges an override with DEFAULT_ASSETS; trailing slashes are dropped so `${base}/${file}` stays valid. */
export function resolveAssets(override?: PokemonAssetOverride): PokemonAssetConfig {
  if (!override) return DEFAULT_ASSETS;
  const out = { ...DEFAULT_ASSETS };
  for (const k of Object.keys(out) as (keyof PokemonAssetConfig)[]) {
    const v = override[k];
    if (typeof v === "string") out[k] = trimSlash(v);
  }
  return out;
}

/** Joins a base URL and a file name (works with absolute CDN URLs too). */
export function assetUrl(base: string, file: string): string {
  return `${trimSlash(base)}/${file.replace(/^\/+/, "")}`;
}
