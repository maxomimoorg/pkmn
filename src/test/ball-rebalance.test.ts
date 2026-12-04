import { describe, expect, it } from "vitest";
import data from "@/lib/pokemon/pokemon-index.json";
import {
  BALLS, assignXp, drawWithInventory, emptyInventory, getAffinityMultiplier, getDynamicPool,
  getEffectiveProbability, refundAllXp, xpForResult, type PlayerInventory, type PokemonIndex,
} from "@/lib/pokemon";

const idx = data as unknown as PokemonIndex;
const byId = new Map(idx.entries.map((e) => [e.id, e]));
const get = (id: string) => byId.get(id)!;
// Existing gates are exercised with the Kanto cartridge inserted and a Professor's Letter in the bag.
const inv = (o: Partial<PlayerInventory> = {}): PlayerInventory => ({ ...emptyInventory(), activeCartridge: "cartridge-kanto", ...o, items: { "cartridge-kanto": 1, "profs-letter": 1, ...o.items } });
const ball = (id: string) => BALLS.find((b) => b.id === id)!;
const tier = (t: string) => idx.entries.find((e) => e.rarityTier === t && e.kinship)!;

describe("Park Ball", () => {
  it("×3 for species in the line of an owned Pokémon, ×1 otherwise", () => {
    const v = inv({ collection: ["bulbasaur"] });
    expect(getAffinityMultiplier(ball("park-ball"), get("ivysaur"), v, 0, byId)).toBe(3);
    expect(getAffinityMultiplier(ball("park-ball"), get("charmander"), v, 0, byId)).toBe(1);
  });
  it("doubles the XP of a capture when consumed", () => {
    let v = inv({ collection: ["bulbasaur"], balls: { "park-ball": { qty: 1, isActive: true } }, xp: { available: 100, assigned: {}, totalEarned: 100 } });
    v = assignXp(v, get("ivysaur"), 100);
    const r = drawWithInventory(idx.entries, v, { mode: "pokemon", count: 1 }, () => 0);
    expect(r.receipts[0]!.result.id).toBe("ivysaur");
    expect(r.receipts[0]!.consumedBalls).toContain("park-ball");
    expect(r.receipts[0]!.earnedXp).toBe(xpForResult(get("ivysaur")) * 2);
  });
});

describe("Quick Ball", () => {
  it("rewards only base speed ≥100", () => {
    const fast = idx.entries.find((e) => (e.baseSpeed ?? 0) >= 100)!;
    const slow = idx.entries.find((e) => e.baseSpeed !== null && e.baseSpeed < 100)!;
    expect(getAffinityMultiplier(ball("quick-ball"), fast, inv())).toBe(3.5);
    expect(getAffinityMultiplier(ball("quick-ball"), slow, inv())).toBe(1);
  });
});

describe("Timer Ball", () => {
  it("boosts rare and ultra-rare with draws, leaves common untouched", () => {
    const v = inv({ pokemonDraws: 30 });
    expect(getAffinityMultiplier(ball("timer-ball"), tier("common"), v)).toBe(1);
    expect(getAffinityMultiplier(ball("timer-ball"), tier("uncommon"), v)).toBe(1);
    expect(getAffinityMultiplier(ball("timer-ball"), tier("rare"), v)).toBe(2.5);
    expect(getAffinityMultiplier(ball("timer-ball"), tier("ultra-rare"), v)).toBe(3);
    expect(getAffinityMultiplier(ball("timer-ball"), tier("rare"), inv({ pokemonDraws: 400 }))).toBe(3);
    expect(getAffinityMultiplier(ball("timer-ball"), tier("ultra-rare"), inv({ pokemonDraws: 400 }))).toBe(4);
  });
  it("raises the relative share of rare species in the pool", () => {
    const share = (v: PlayerInventory) => getDynamicPool(idx.entries, v).filter((c) => c.entry.rarityTier === "rare").reduce((s, c) => s + c.probabilityPercent, 0);
    const base = share(inv({ pokemonDraws: 40 }));
    const timed = share(inv({ pokemonDraws: 40, balls: { "timer-ball": { qty: 1, isActive: true } } }));
    expect(timed).toBeGreaterThan(base);
  });
});

describe("XP helpers", () => {
  it("refundAllXp clears every target and restores the points", () => {
    let v = inv({ xp: { available: 50, assigned: {}, totalEarned: 50 } });
    v = assignXp(assignXp(v, get("bulbasaur"), 20), get("charmander"), 10);
    expect(v.xp.available).toBe(20);
    const r = refundAllXp(v);
    expect(r.xp.available).toBe(50);
    expect(r.xp.assigned).toEqual({});
  });
  it("getEffectiveProbability = XP + (1 − XP) × pool", () => {
    expect(getEffectiveProbability(2.4, 25)).toBeCloseTo(26.8, 5);
    expect(getEffectiveProbability(10, 0)).toBeCloseTo(10, 5);
    expect(getEffectiveProbability(10, 100)).toBeCloseTo(100, 5);
  });
});
