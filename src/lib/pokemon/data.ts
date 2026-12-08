import { DEFAULT_ASSETS, assetUrl } from "./assets";
import type { PokemonEntry, PokemonIndex } from "./types";

let cache: Promise<PokemonIndex> | null = null;

/** Lazily loads the index (separate chunk, cached after first call). Works on server and client. */
export function loadPokemonIndex(): Promise<PokemonIndex> {
  cache ??= import("./pokemon-index.json").then((m) => m.default as unknown as PokemonIndex);
  return cache;
}

/** Public folder where icons are served. Change if you copy them elsewhere. */
export const POKEMON_ICON_BASE_URL = DEFAULT_ASSETS.pokemon;

export function iconUrl(entry: Pick<PokemonEntry, "file">, base = POKEMON_ICON_BASE_URL): string {
  return assetUrl(base, entry.file);
}
