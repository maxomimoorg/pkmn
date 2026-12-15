export const RARITY_TIERS = ["common", "uncommon", "rare", "ultra-rare", "legendary", "mythical"] as const;
export type RarityTier = (typeof RARITY_TIERS)[number];

export type PokemonStatus =
  | "common" | "uncommon" | "rare" | "fossil" | "pseudo-legendary"
  | "special-form" | "ultra-beast" | "legendary" | "mythical" | "special";

export const KINSHIP_STAGES = ["baby", "base", "fase1", "fase2"] as const;
export type KinshipStage = (typeof KINSHIP_STAGES)[number];

export interface PokemonKinship {
  /**
   * Real evolutionary stage of the species (baby/base/fase1/fase2). Independent from `entry.form`:
   * a Mega Charizard has form "mega" but stage "fase2"; Bellossom has form "base" but stage "fase2".
   */
  stage: KinshipStage;
  /** Sort key: baby 0, base 1, fase1 2, fase2 3; Gigamax = max line stage + 0.4; Mega/Primal = max line stage + 0.5. */
  rank: number;
  isMega: boolean;
  isGigamax: boolean;
  /** Any non-base form (regional, cosmetic, Mega, Gigamax…). */
  isAlternativeForm: boolean;
  /** id of the base-form entry this one sits in parallel with. */
  parallelTo: string;
  /**
   * Highest stage reached by the whole evolutionary line below this species' root, across every branch
   * (e.g. Applin → "fase2" via Dipplin → Hydrapple, even though Flapple itself ends at "fase1").
   * It does NOT tell whether this single Pokémon can still evolve.
   */
  maxLineStage: KinshipStage;
}

export interface PokemonEntry {
  /** Unique slug, equal to the icon file name without extension (e.g. "abomasnow__mega"). */
  id: string;
  name: string;
  /** Official Italian display name (e.g. "Archeo Kyogre", "Deoxys Forma Attacco"). Show this in the UI. */
  displayNameIt: string;
  /** Official English display name. */
  displayName: string;
  /**
   * Cosmetic/ordinary variant: "base" is the default appearance, opposed to "mega", "gmax", regional
   * forms ("alola", "hisui", "galar", "paldea") and others. NOT the evolutionary stage: use `kinship.stage`.
   */
  form: string;
  dexNumber: number | null;
  generation: number | null;
  file: string;
  catchRate: number | null;
  baseStatTotal: number | null;
  types: string[];
  weightKg: number | null;
  baseSpeed: number | null;
  evolvesFromId: string | null;
  baseLineId: string;
  statSource: "pokeapi-form" | "canonical-fallback" | "non-pokemon";
  status: PokemonStatus;
  /** null only for non-Pokémon icons (egg, question mark), which are never drawn. */
  rarityTier: RarityTier | null;
  /** 1–100 (0 for non-drawable icons). */
  rarityScore: number;
  /** Probability of this single entry in a weighted draw over the whole pool; all entries sum to ~100. */
  dropRatePercent: number;
  /** null only for non-Pokémon icons. */
  kinship: PokemonKinship | null;
  /** True only for the 29 canonical base starters (Gen 1–9, incl. Pikachu and Eevee). */
  isStarter: boolean;
}

export interface PokemonIndex {
  source: string;
  tierSharesPercent: Record<RarityTier, number>;
  entries: PokemonEntry[];
}

export interface PokemonFilterOptions {
  generations?: number[];
  tiers?: RarityTier[];
  /** Include Mega/Gigamax/regional and other non-base forms. Default true. */
  includeForms?: boolean;
  search?: string;
  /** Filter by stage; "mega" and "gmax" match the special steps. */
  stages?: (KinshipStage | "mega" | "gmax")[];
}

export const ITEM_CATEGORIES = ["stone", "held-trade", "special-use", "armor", "key", "cartridge"] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export interface ItemEntry {
  /** Discriminator for mixed draws. */
  kind: "item";
  /** Slug, equal to the sprite file name without extension (e.g. "sun-stone"). */
  id: string;
  name: string;
  displayNameIt: string;
  category: ItemCategory;
  file: string;
  /** Items use common…ultra-rare, plus legendary for Ash's Cap. */
  rarityTier: RarityTier;
  /** 1–100. */
  rarityScore: number;
  /** Probability of this item in a draw over the whole item catalog; all items sum to 100. */
  dropRatePercent: number;
  /** Short Italian description (key items and cartridges). */
  descriptionIt?: string;
  /** Regional cartridges only: the generation (1–9) it unlocks. */
  generation?: number;
  /** Regional cartridges only: Italian region name. */
  regionIt?: string;
}

export interface ItemEvolution {
  from: string;
  item: string;
  to: string;
}

export type DrawMode = "pokemon" | "items" | "balls" | "mixed";
export interface BallEntry {
  kind: "ball";
  id: string;
  name: string;
  displayNameIt: string;
  category: "standard" | "specialized" | "tactical" | "exclusive" | "hisui";
  rarityTier: RarityTier;
  rarityScore: number;
  dropRatePercent: number;
  file: string;
  affinity: string;
}
export interface PlayerInventory {
  balls: Record<string, { qty: number; isActive: boolean }>;
  items: Record<string, number>;
  collection: string[];
  pokemonDraws: number;
  /** id of the single inserted regional cartridge, or null when none is inserted. */
  activeCartridge: string | null;
  /** XP points: assigned keys are `pokemon:<id>`, `item:<id>` or `ball:<id>`; each target's cap is 100 × its rarity rank. */
  xp: { available: number; assigned: Record<string, number>; totalEarned: number };
}
export type DrawResult = PokemonEntry | ItemEntry | BallEntry;

export interface GameRulesConfig {
  /** Ripartizione estrazioni in modalità mista (default: 80% pkmn, 10% items, 10% balls) */
  mixedSplit: { pokemon: number; items: number; balls: number };
  /** Comportamento quando activeCartridge === null */
  cartridgeRequirement: {
    enabled: boolean;
    fallbackDrawMode: "farm_resources" | "block";
  };
  /** Requisiti per gli starter base e forme alternative */
  starterRules: {
    requireProfsLetter: boolean;
    alternativeFormsNeedBase: boolean;
  };
  /** Moltiplicatori e progressione XP */
  progression: {
    xpGainMultiplier: number;
    guaranteeThresholds?: Partial<Record<RarityTier, number>>;
  };
}

export type GameRulesOverride = {
  mixedSplit?: Partial<GameRulesConfig["mixedSplit"]>;
  cartridgeRequirement?: Partial<GameRulesConfig["cartridgeRequirement"]>;
  starterRules?: Partial<GameRulesConfig["starterRules"]>;
  progression?: Partial<GameRulesConfig["progression"]>;
};
