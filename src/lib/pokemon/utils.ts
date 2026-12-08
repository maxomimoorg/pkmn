import type { DrawMode, DrawResult, ItemCategory, ItemEntry, KinshipStage, PokemonEntry, PokemonFilterOptions, RarityTier } from "./types";
import { BALLS } from "./balls";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function findPokemon(entries: PokemonEntry[], key: string | number): PokemonEntry | undefined {
  if (typeof key === "number") return entries.find((e) => e.dexNumber === key && e.form === "base");
  const k = norm(key);
  return entries.find((e) => norm(e.id) === k) ?? entries.find((e) => norm(e.name) === k && e.form === "base");
}

export function filterPokemon(entries: PokemonEntry[], o: PokemonFilterOptions = {}): PokemonEntry[] {
  const q = o.search ? norm(o.search) : "";
  return entries.filter(
    (e) =>
      e.rarityTier !== null &&
      (!o.generations?.length || (e.generation !== null && o.generations.includes(e.generation))) &&
      (!o.tiers?.length || o.tiers.includes(e.rarityTier)) &&
      (o.includeForms !== false || e.form === "base") &&
      (!q || norm(e.id).includes(q) || norm(e.displayNameIt ?? "").includes(q) || norm(e.displayName ?? "").includes(q)) &&
      (!o.stages?.length || matchesStage(e, o.stages)),
  );
}

/**
 * Weighted random draw using each entry's dropRatePercent, so tier shares are respected
 * (e.g. common ~70%, mythical ~0.01%). Pass a filtered pool to restrict the draw; the
 * weights are renormalized over that pool. `rng` is injectable for tests/seeding.
 */
export function getRandomPokemonByRarity(
  entries: PokemonEntry[],
  options: PokemonFilterOptions & { tier?: RarityTier } = {},
  rng: () => number = Math.random,
): PokemonEntry | undefined {
  const pool = filterPokemon(entries, options.tier ? { ...options, tiers: [options.tier] } : options);
  const total = pool.reduce((s, e) => s + e.dropRatePercent, 0);
  if (!pool.length || total <= 0) return undefined;
  let r = rng() * total;
  for (const e of pool) {
    r -= e.dropRatePercent;
    if (r < 0) return e;
  }
  return pool[pool.length - 1];
}

export const RARITY_LABELS: Record<RarityTier, string> = {
  common: "Comune", uncommon: "Non comune", rare: "Raro",
  "ultra-rare": "Ultra raro", legendary: "Leggendario", mythical: "Misterioso",
};

function matchesStage(e: PokemonEntry, stages: NonNullable<PokemonFilterOptions["stages"]>): boolean {
  const k = e.kinship;
  if (!k) return false;
  if (k.isMega) return stages.includes("mega");
  if (k.isGigamax) return stages.includes("gmax");
  return stages.includes(k.stage);
}

/** Sort by dex number, then kinship rank (baby < base < fase1 < fase2 < Gigamax < Mega); forms stay next to their stage. */
export function sortByKinship(entries: PokemonEntry[]): PokemonEntry[] {
  return [...entries].sort(
    (a, b) => (a.dexNumber ?? 1e9) - (b.dexNumber ?? 1e9) || (a.kinship?.rank ?? 0) - (b.kinship?.rank ?? 0) || Number(a.kinship?.isAlternativeForm) - Number(b.kinship?.isAlternativeForm),
  );
}

export const KINSHIP_LABELS: Record<KinshipStage | "mega" | "gmax", string> = {
  baby: "Baby", base: "Base", fase1: "Fase 1", fase2: "Fase 2", gmax: "Gigamax", mega: "Mega",
};

export function kinshipLabel(e: PokemonEntry): string | null {
  const k = e.kinship;
  return k ? KINSHIP_LABELS[k.isMega ? "mega" : k.isGigamax ? "gmax" : k.stage] : null;
}

function weightedPick<T extends { dropRatePercent: number }>(pool: T[], rng: () => number): T | undefined {
  const total = pool.reduce((s, e) => s + e.dropRatePercent, 0);
  if (!pool.length || total <= 0) return undefined;
  let r = rng() * total;
  for (const e of pool) {
    r -= e.dropRatePercent;
    if (r < 0) return e;
  }
  return pool[pool.length - 1];
}

export interface ItemFilterOptions {
  tiers?: RarityTier[];
  categories?: ItemCategory[];
}

/** Weighted draw over items using their dropRatePercent (renormalized over the filtered pool). */
export function getRandomItemByRarity(items: ItemEntry[], o: ItemFilterOptions = {}, rng: () => number = Math.random): ItemEntry | undefined {
  const pool = items.filter((i) => (!o.tiers?.length || o.tiers.includes(i.rarityTier)) && (!o.categories?.length || o.categories.includes(i.category)));
  return weightedPick(pool, rng);
}

export function isItemEntry(e: DrawResult): e is ItemEntry {
  return (e as ItemEntry).kind === "item";
}

export interface DrawOptions {
  mode: DrawMode;
  count?: number;
  /** Mixed mode only: probability (0–1) that each slot is an item. Default 0.2 (80% Pokémon / 20% items). */
  itemShare?: number;
  pokemonFilter?: PokemonFilterOptions;
  itemFilter?: ItemFilterOptions;
}

/**
 * Draws `count` elements: only Pokémon, only items, or mixed. In mixed mode each slot first picks the
 * pool (itemShare), then does a weighted draw inside it, so rarity proportions hold within each pool.
 */
export function getRandomDraw(pokemon: PokemonEntry[], items: ItemEntry[], o: DrawOptions, rng: () => number = Math.random): DrawResult[] {
  const out: DrawResult[] = [];
  const share = o.mode === "items" ? 1 : o.mode === "pokemon" ? 0 : (o.itemShare ?? 0.2);
  for (let i = 0; i < (o.count ?? 10); i++) {
    const pick = o.mode === "balls" ? weightedPick(BALLS, rng) : rng() < share ? getRandomItemByRarity(items, o.itemFilter, rng) : getRandomPokemonByRarity(pokemon, o.pokemonFilter, rng);
    if (pick) out.push(pick);
  }
  return out;
}
