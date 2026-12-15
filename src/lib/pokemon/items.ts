import { DEFAULT_ASSETS, assetUrl } from "./assets";
import type { ItemCategory, ItemEntry, ItemEvolution, RarityTier } from "./types";

/** Public folder where item sprites are served (synced by scripts/sync-item-icons.sh). */
export const ITEM_ICON_BASE_URL = DEFAULT_ASSETS.items;

export function itemIconUrl(entry: Pick<ItemEntry, "file">, base = ITEM_ICON_BASE_URL): string {
  return assetUrl(base, entry.file);
}

type Raw = [id: string, name: string, it: string, category: ItemCategory, tier: RarityTier, score: number];

const RAW: Raw[] = [
  ["fire-stone", "Fire Stone", "Pietrafocaia", "stone", "common", 12],
  ["water-stone", "Water Stone", "Pietraidrica", "stone", "common", 12],
  ["thunder-stone", "Thunder Stone", "Pietratuono", "stone", "common", 13],
  ["leaf-stone", "Leaf Stone", "Pietrafoglia", "stone", "common", 13],
  ["moon-stone", "Moon Stone", "Pietralunare", "stone", "uncommon", 28],
  ["ice-stone", "Ice Stone", "Pietragelo", "stone", "uncommon", 32],
  ["sun-stone", "Sun Stone", "Pietrasolare", "stone", "rare", 50],
  ["shiny-stone", "Shiny Stone", "Pietrabrillo", "stone", "rare", 54],
  ["dusk-stone", "Dusk Stone", "Pietranotte", "stone", "rare", 54],
  ["dawn-stone", "Dawn Stone", "Pietralbore", "stone", "rare", 56],
  ["oval-stone", "Oval Stone", "Pietrovale", "special-use", "rare", 48],
  ["kings-rock", "King's Rock", "Roccia di Re", "held-trade", "ultra-rare", 72],
  ["metal-coat", "Metal Coat", "Metalcoperta", "held-trade", "ultra-rare", 72],
  ["upgrade", "Up-Grade", "Upgrade", "held-trade", "ultra-rare", 75],
  ["dubious-disc", "Dubious Disc", "Disco Strano", "held-trade", "ultra-rare", 80],
  ["dragon-scale", "Dragon Scale", "Squama Drago", "held-trade", "ultra-rare", 78],
  ["protector", "Protector", "Copertura", "held-trade", "ultra-rare", 78],
  ["electirizer", "Electirizer", "Elettritore", "held-trade", "ultra-rare", 78],
  ["magmarizer", "Magmarizer", "Magmatore", "held-trade", "ultra-rare", 78],
  ["reaper-cloth", "Reaper Cloth", "Terrorpanno", "held-trade", "ultra-rare", 78],
  ["prism-scale", "Prism Scale", "Squama Bella", "held-trade", "ultra-rare", 76],
  ["deep-sea-tooth", "Deep Sea Tooth", "Dente Abissi", "held-trade", "ultra-rare", 74],
  ["deep-sea-scale", "Deep Sea Scale", "Squama Abissi", "held-trade", "ultra-rare", 74],
  ["whipped-dream", "Whipped Dream", "Dolcespuma", "held-trade", "ultra-rare", 72],
  ["sachet", "Sachet", "Bustina Aromi", "held-trade", "ultra-rare", 72],
  ["razor-claw", "Razor Claw", "Affilartigli", "special-use", "ultra-rare", 74],
  ["razor-fang", "Razor Fang", "Affilodente", "special-use", "ultra-rare", 74],
  ["tart-apple", "Tart Apple", "Aspropomo", "special-use", "ultra-rare", 76],
  ["sweet-apple", "Sweet Apple", "Dolcepomo", "special-use", "ultra-rare", 76],
  ["syrupy-apple", "Syrupy Apple", "Sciroppomo", "special-use", "ultra-rare", 82],
  ["auspicious-armor", "Auspicious Armor", "Armatura Fausta", "armor", "ultra-rare", 85],
  ["malicious-armor", "Malicious Armor", "Armatura Infausta", "armor", "ultra-rare", 85],
  ["profs-letter", "Professor's Letter", "Lettera del Professore", "key", "rare", 52],
  ["ash-cap", "Ash's Cap", "Cappello di Ash", "key", "legendary", 95],
  ["medal-box", "Medal Box", "Portamedaglie", "key", "uncommon", 30],
  ["seal-bag", "Seal Bag", "Sacchetto", "key", "rare", 52],
  ["cartridge-kanto", "Kanto Cartridge", "Cartuccia Kanto", "cartridge", "uncommon", 30],
  ["cartridge-johto", "Johto Cartridge", "Cartuccia Johto", "cartridge", "uncommon", 30],
  ["cartridge-hoenn", "Hoenn Cartridge", "Cartuccia Hoenn", "cartridge", "uncommon", 30],
  ["cartridge-sinnoh", "Sinnoh Cartridge", "Cartuccia Sinnoh", "cartridge", "uncommon", 30],
  ["cartridge-unova", "Unova Cartridge", "Cartuccia Unima", "cartridge", "uncommon", 30],
  ["cartridge-kalos", "Kalos Cartridge", "Cartuccia Kalos", "cartridge", "uncommon", 30],
  ["cartridge-alola", "Alola Cartridge", "Cartuccia Alola", "cartridge", "uncommon", 30],
  ["cartridge-galar", "Galar Cartridge", "Cartuccia Galar", "cartridge", "uncommon", 30],
  ["cartridge-paldea", "Paldea Cartridge", "Cartuccia Paldea", "cartridge", "uncommon", 30],
];

export const PROFS_LETTER_ID = "profs-letter";

/** Regions in generation order (index + 1 = generation). */
export const REGIONS = [
  { id: "kanto", nameIt: "Kanto", generation: 1, starters: ["bulbasaur", "charmander", "squirtle", "pikachu", "eevee"] },
  { id: "johto", nameIt: "Johto", generation: 2, starters: ["chikorita", "cyndaquil", "totodile"] },
  { id: "hoenn", nameIt: "Hoenn", generation: 3, starters: ["treecko", "torchic", "mudkip"] },
  { id: "sinnoh", nameIt: "Sinnoh", generation: 4, starters: ["turtwig", "chimchar", "piplup"] },
  { id: "unova", nameIt: "Unima", generation: 5, starters: ["snivy", "tepig", "oshawott"] },
  { id: "kalos", nameIt: "Kalos", generation: 6, starters: ["chespin", "fennekin", "froakie"] },
  { id: "alola", nameIt: "Alola", generation: 7, starters: ["rowlet", "litten", "popplio"] },
  { id: "galar", nameIt: "Galar", generation: 8, starters: ["grookey", "scorbunny", "sobble"] },
  { id: "paldea", nameIt: "Paldea", generation: 9, starters: ["sprigatito", "fuecoco", "quaxly"] },
] as const;
export type RegionId = (typeof REGIONS)[number]["id"];
export const cartridgeIdFor = (region: RegionId): string => `cartridge-${region}`;

/**
 * Pokémon pool tier shares (72.08 / 20.60 / 6.18 / 1.03 / 0.10) that collectibles mirror.
 * Mythical is left out on purpose: no item or ball uses it.
 */
const BASE_TIER_SHARES: Partial<Record<RarityTier, number>> = {
  common: 72.0832,
  uncommon: 20.5952,
  rare: 6.1786,
  "ultra-rare": 1.0298,
  legendary: 0.103,
};

/** Renormalize used tiers, preserving the confirmed 0.103% legendary share when present. */
export function tierSharesFor(tiers: Iterable<RarityTier>): Partial<Record<RarityTier, number>> {
  const used = [...new Set(tiers)];
  const legendaryShare = used.includes("legendary") ? 0.103 : 0;
  const otherTiers = used.filter((tier) => tier !== "legendary");
  const sum = otherTiers.reduce((s, tier) => s + (BASE_TIER_SHARES[tier] ?? 0), 0);
  return Object.fromEntries(used.map((tier) => [
    tier,
    tier === "legendary" ? legendaryShare : sum > 0 ? ((BASE_TIER_SHARES[tier] ?? 0) / sum) * (100 - legendaryShare) : 0,
  ]));
}

/** Item shares: includes the legendary tier (Ash's Cap), otherwise it could never be drawn. */
export const ITEM_TIER_SHARES_PERCENT: Partial<Record<RarityTier, number>> = tierSharesFor(RAW.map((r) => r[4]));

function extraFor(id: string): Pick<ItemEntry, "descriptionIt" | "generation" | "regionIt"> {
  if (id === "profs-letter") {
    return { descriptionIt: "Un invito formale che consente di scegliere o estrarre un Pokémon iniziale" };
  }
  if (id === "ash-cap") {
    return { descriptionIt: "Il berretto di un Allenatore leggendario" };
  }
  if (id === "medal-box") {
    return { descriptionIt: "Una custodia che raccoglie le medaglie di palestra" };
  }
  if (id === "seal-bag") {
    return { descriptionIt: "Un sacchetto che contiene più estrazioni in una volta sola" };
  }
  const region = REGIONS.find((r) => `cartridge-${r.id}` === id);
  if (region === undefined) {
    return {};
  }
  return {
    generation: region.generation,
    regionIt: region.nameIt,
    descriptionIt: `Cartuccia permanente: quando è inserita si possono estrarre solo i Pokémon di ${region.nameIt} (Gen ${region.generation}).`,
  };
}

export const CARTRIDGE_IDS: string[] = RAW.filter((r) => r[3] === "cartridge").map((r) => r[0]);

export const ITEMS: ItemEntry[] = RAW.map(([id, name, displayNameIt, category, rarityTier, rarityScore]) => {
  const inTier = RAW.filter((r) => r[4] === rarityTier).length;
  return {
    kind: "item", id, name, displayNameIt, category, file: `${id}.png`, rarityTier, rarityScore,
    dropRatePercent: (ITEM_TIER_SHARES_PERCENT[rarityTier] ?? 0) / inTier,
    ...extraFor(id),
  };
});

/** Item-driven evolutions: `from` + item ➔ `to` (Pokémon ids from pokemon-index.json). */
export const ITEM_EVOLUTIONS: ItemEvolution[] = (
  [
    ["vulpix", "fire-stone", "ninetales"], ["growlithe", "fire-stone", "arcanine"], ["eevee", "fire-stone", "flareon"], ["pansear", "fire-stone", "simisear"],
    ["poliwhirl", "water-stone", "poliwrath"], ["shellder", "water-stone", "cloyster"], ["staryu", "water-stone", "starmie"], ["eevee", "water-stone", "vaporeon"], ["lombre", "water-stone", "ludicolo"], ["panpour", "water-stone", "simipour"],
    ["pikachu", "thunder-stone", "raichu"], ["eevee", "thunder-stone", "jolteon"], ["eelektrik", "thunder-stone", "eelektross"], ["charjabug", "thunder-stone", "vikavolt"],
    ["gloom", "leaf-stone", "vileplume"], ["weepinbell", "leaf-stone", "victreebel"], ["exeggcute", "leaf-stone", "exeggutor"], ["nuzleaf", "leaf-stone", "shiftry"], ["pansage", "leaf-stone", "simisage"], ["eevee", "leaf-stone", "leafeon"],
    ["nidorina", "moon-stone", "nidoqueen"], ["nidorino", "moon-stone", "nidoking"], ["clefairy", "moon-stone", "clefable"], ["jigglypuff", "moon-stone", "wigglytuff"], ["skitty", "moon-stone", "delcatty"], ["munna", "moon-stone", "musharna"],
    ["eevee", "ice-stone", "glaceon"], ["crabrawler", "ice-stone", "crabominable"], ["cetoddle", "ice-stone", "cetitan"],
    ["gloom", "sun-stone", "bellossom"], ["sunkern", "sun-stone", "sunflora"], ["cottonee", "sun-stone", "whimsicott"], ["petilil", "sun-stone", "lilligant"], ["helioptile", "sun-stone", "heliolisk"],
    ["togetic", "shiny-stone", "togekiss"], ["roselia", "shiny-stone", "roserade"], ["minccino", "shiny-stone", "cinccino"], ["floette", "shiny-stone", "florges"],
    ["murkrow", "dusk-stone", "honchkrow"], ["misdreavus", "dusk-stone", "mismagius"], ["lampent", "dusk-stone", "chandelure"], ["doublade", "dusk-stone", "aegislash"],
    ["kirlia", "dawn-stone", "gallade"], ["snorunt", "dawn-stone", "froslass"],
    ["happiny", "oval-stone", "chansey"],
    ["poliwhirl", "kings-rock", "politoed"], ["slowpoke", "kings-rock", "slowking"],
    ["onix", "metal-coat", "steelix"], ["scyther", "metal-coat", "scizor"],
    ["porygon", "upgrade", "porygon2"], ["porygon2", "dubious-disc", "porygon_z"],
    ["seadra", "dragon-scale", "kingdra"], ["rhydon", "protector", "rhyperior"], ["electabuzz", "electirizer", "electivire"], ["magmar", "magmarizer", "magmortar"], ["dusclops", "reaper-cloth", "dusknoir"],
    ["feebas", "prism-scale", "milotic"], ["clamperl", "deep-sea-tooth", "huntail"], ["clamperl", "deep-sea-scale", "gorebyss"],
    ["swirlix", "whipped-dream", "slurpuff"], ["spritzee", "sachet", "aromatisse"],
    ["sneasel", "razor-claw", "weavile"], ["gligar", "razor-fang", "gliscor"],
    ["applin", "tart-apple", "flapple"], ["applin", "sweet-apple", "appletun"], ["applin", "syrupy-apple", "dipplin"],
    ["charcadet", "auspicious-armor", "armarouge"], ["charcadet", "malicious-armor", "ceruledge"],
  ] as const
).map(([from, item, to]) => ({ from, item, to }));

export function findItem(key: string): ItemEntry | undefined {
  const k = key.toLowerCase();
  return ITEMS.find((i) => i.id === k || i.name.toLowerCase() === k || i.displayNameIt.toLowerCase() === k);
}

export function evolutionsByItem(itemId: string): ItemEvolution[] {
  return ITEM_EVOLUTIONS.filter((e) => e.item === itemId);
}

/** Item required to evolve into `pokemonId`, if it evolves via an item. */
export function requiredItemFor(pokemonId: string): ItemEvolution | undefined {
  return ITEM_EVOLUTIONS.find((e) => e.to === pokemonId);
}
