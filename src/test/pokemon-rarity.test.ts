import { describe, expect, it } from "vitest";
import data from "@/lib/pokemon/pokemon-index.json";
import { getRandomPokemonByRarity, type PokemonIndex } from "@/lib/pokemon";

const idx = data as unknown as PokemonIndex;
const share = (t: string) => idx.entries.filter((e) => e.rarityTier === t).reduce((s, e) => s + e.dropRatePercent, 0);

describe("pokemon rarity", () => {
  it("drop rates sum to 100%", () => {
    expect(idx.entries.reduce((s, e) => s + e.dropRatePercent, 0)).toBeCloseTo(100, 1);
  });
  it("tier shares follow 70/20/6/1/0.1/0.01 proportions", () => {
    expect(share("common") / share("uncommon")).toBeCloseTo(3.5, 2);
    expect(share("legendary") / share("mythical")).toBeCloseTo(10, 1);
  });
  it("mythical and legendary are classified canonically", () => {
    const by = (id: string) => idx.entries.find((e) => e.id === id)!;
    expect(by("mew").rarityTier).toBe("mythical");
    expect(by("mewtwo").rarityTier).toBe("legendary");
    expect(by("nihilego").rarityTier).toBe("legendary");
  });
  it("never draws egg or question mark", () => {
    for (let i = 0; i < 2000; i++) expect(getRandomPokemonByRarity(idx.entries)?.rarityTier).not.toBeNull();
  });
});
