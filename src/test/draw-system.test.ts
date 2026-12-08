import { describe, expect, it } from "vitest";
import data from "@/lib/pokemon/pokemon-index.json";
import { ITEMS, ITEM_EVOLUTIONS, getRandomDraw, getRandomItemByRarity, isItemEntry, isBallEntry, drawWithInventory, emptyInventory, type PokemonIndex } from "@/lib/pokemon";

const idx = data as unknown as PokemonIndex;
const byId = new Map(idx.entries.map((e) => [e.id, e]));
const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const itemShare = (t: string) => ITEMS.filter((i) => i.rarityTier === t).reduce((s, i) => s + i.dropRatePercent, 0);

describe("items", () => {
  it("drop rates sum to 100%", () => {
    expect(ITEMS.reduce((s, i) => s + i.dropRatePercent, 0)).toBeCloseTo(100, 5);
  });
  it("tier shares keep the Pokémon proportions", () => {
    expect(itemShare("common") / itemShare("uncommon")).toBeCloseTo(3.5, 1);
    expect(itemShare("rare") / itemShare("ultra-rare")).toBeCloseTo(6, 1);
  });
  it("every evolution references existing Pokémon and items", () => {
    for (const ev of ITEM_EVOLUTIONS) {
      expect(byId.has(ev.from), ev.from).toBe(true);
      expect(byId.has(ev.to), ev.to).toBe(true);
      expect(ITEMS.some((i) => i.id === ev.item), ev.item).toBe(true);
    }
  });
  it("item draw follows weights", () => {
    const rng = seeded(1);
    const n = 20000;
    let common = 0;
    for (let i = 0; i < n; i++) if (getRandomItemByRarity(ITEMS, {}, rng)?.rarityTier === "common") common++;
    expect(common / n).toBeGreaterThan(0.68);
    expect(common / n).toBeLessThan(0.76);
  });
});

describe("draw modes", () => {
  const rng = seeded(7);
  it("pure modes return a single kind", () => {
    expect(getRandomDraw(idx.entries, ITEMS, { mode: "pokemon", count: 50 }, rng).some(isItemEntry)).toBe(false);
    expect(getRandomDraw(idx.entries, ITEMS, { mode: "items", count: 50 }, rng).every(isItemEntry)).toBe(true);
  });
  it("mixed draw is ~80% Pokémon / 20% items", () => {
    const res = getRandomDraw(idx.entries, ITEMS, { mode: "mixed", count: 10000 }, rng);
    const items = res.filter(isItemEntry).length / res.length;
    expect(items).toBeGreaterThan(0.17);
    expect(items).toBeLessThan(0.23);
  });
});

describe("kinship of branched evolutions", () => {
  const stage = (id: string) => byId.get(id)?.kinship?.stage;
  it.each([["bellossom", "fase2"], ["vileplume", "fase2"], ["politoed", "fase2"], ["poliwrath", "fase2"], ["gallade", "fase2"], ["gardevoir", "fase2"],
    ["slowking", "fase1"], ["slowbro", "fase1"], ["froslass", "fase1"], ["glalie", "fase1"], ["hydrapple", "fase2"], ["dipplin", "fase1"], ["flapple", "fase1"],
    ["pichu", "baby"], ["pikachu", "base"], ["raichu", "fase1"], ["budew", "baby"], ["roserade", "fase1"], ["azurill", "baby"], ["azumarill", "fase1"],
    ["leafeon", "fase1"], ["sylveon", "fase1"], ["ceruledge", "fase1"]])("%s is %s", (id, s) => {
    expect(stage(id)).toBe(s);
  });
  it("applin line reaches fase2", () => {
    expect(byId.get("applin")?.kinship?.maxLineStage).toBe("fase2");
  });
});

describe("single draw quotas", () => {
  it("count 1 in mixed mode keeps the 80/10/10 split", () => {
    const rng = seeded(7), n = 3000, kinds = { pokemon: 0, items: 0, balls: 0 };
    for (let i = 0; i < n; i++) {
      const r = drawWithInventory(idx.entries, { ...emptyInventory(), activeCartridge: "cartridge-kanto", items: { "cartridge-kanto": 1 } }, { mode: "mixed", count: 1 }, rng).receipts[0]!.result;
      kinds[isItemEntry(r) ? "items" : isBallEntry(r) ? "balls" : "pokemon"]++;
    }
    expect(kinds.pokemon / n).toBeCloseTo(0.8, 1);
    expect(kinds.items / n).toBeCloseTo(0.1, 1);
    expect(kinds.balls / n).toBeCloseTo(0.1, 1);
  }, 20_000);
  it("getRandomDraw honours count 1", () => {
    expect(getRandomDraw(idx.entries, ITEMS, { mode: "pokemon", count: 1 }, seeded(3))).toHaveLength(1);
  });
});
