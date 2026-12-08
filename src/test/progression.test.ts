import { describe, expect, it } from "vitest";
import data from "@/lib/pokemon/pokemon-index.json";
import { BALLS, ITEMS, assignXp, decodeInventory, drawWithInventory, emptyInventory, getAffinityMultiplier, getDynamicPool, missingRequirements, refundXp, xpForResult, xpRollChance, getEffectiveProbability, xpForGuarantee, xpKey, XP_TIER_MULTIPLIER, RARITY_TIERS, isItemEntry, type PlayerInventory, type PokemonIndex } from "@/lib/pokemon";

const idx = data as unknown as PokemonIndex;
const byId = new Map(idx.entries.map((e) => [e.id, e]));
const get = (id: string) => byId.get(id)!;
// Existing gates are exercised with the Kanto cartridge inserted and a Professor's Letter in the bag.
const inv = (o: Partial<PlayerInventory> = {}): PlayerInventory => ({ ...emptyInventory(), activeCartridge: "cartridge-kanto", ...o, items: { "cartridge-kanto": 1, "profs-letter": 1, ...o.items } });
const ball = (id: string) => BALLS.find((b) => b.id === id)!;
const item = (id: string) => ITEMS.find((i) => i.id === id)!;
const inPool = (v: PlayerInventory, id: string) => getDynamicPool(idx.entries, v).some((c) => c.entry.id === id);

describe("evolution gates", () => {
  it("fase1 needs the base, fase2 needs fase1", () => {
    expect(inPool(inv(), "ivysaur")).toBe(false);
    expect(inPool(inv({ collection: ["bulbasaur"] }), "ivysaur")).toBe(true);
    expect(inPool(inv({ collection: ["bulbasaur"] }), "venusaur")).toBe(false);
    expect(inPool(inv({ collection: ["bulbasaur", "ivysaur"] }), "venusaur")).toBe(true);
  });
  it("baby needs the base", () => {
    // Pichu is Gen 2, so the Johto cartridge must be inserted.
    const johto = { activeCartridge: "cartridge-johto", items: { "cartridge-johto": 1 } };
    expect(inPool(inv(johto), "pichu")).toBe(false);
    expect(inPool(inv({ ...johto, collection: ["pikachu"] }), "pichu")).toBe(true);
  });
  it("stone evolutions are locked until a stone is owned, then consume it", () => {
    expect(missingRequirements(get("vaporeon"), inv({ collection: ["eevee"] }))).toContain("water-stone");
    const v = inv({ collection: ["eevee"], items: { "water-stone": 1 } });
    expect(inPool(v, "vaporeon")).toBe(true);
    const r = drawWithInventory(idx.entries, assignXp({ ...v, xp: { available: 100, assigned: {}, totalEarned: 100 } }, get("vaporeon"), 100), { mode: "pokemon", count: 1 }, () => 0);
    expect(r.receipts[0]!.result.id).toBe("vaporeon");
    expect(r.inventory.items["water-stone"]).toBe(0);
  });
});

describe("no duplicates", () => {
  it("owned Pokémon have a 0% rate", () => {
    expect(inPool(inv({ collection: ["bulbasaur"] }), "bulbasaur")).toBe(false);
    const r = drawWithInventory(idx.entries, inv(), { mode: "pokemon", count: 200 }, Math.random);
    expect(new Set(r.inventory.collection).size).toBe(r.inventory.collection.length);
  });
});

describe("balls", () => {
  it("Poké Ball favours base, not baby; Nest Ball baby, not base", () => {
    expect(getAffinityMultiplier("poke-ball", get("pidgey"), inv())).toBe(1.5);
    expect(getAffinityMultiplier("poke-ball", get("pichu"), inv())).toBe(1);
    expect(getAffinityMultiplier("nest-ball", get("pichu"), inv())).toBe(3);
    expect(getAffinityMultiplier("nest-ball", get("pidgey"), inv())).toBe(1);
  });
  it("Level Ball uses the collection mean rank gap", () => {
    expect(getAffinityMultiplier("level-ball", get("bulbasaur"), inv(), 3)).toBe(4);
    expect(getAffinityMultiplier("level-ball", get("bulbasaur"), inv(), 2)).toBe(2.5);
    expect(getAffinityMultiplier("level-ball", get("bulbasaur"), inv(), 1.5)).toBe(1.5);
    expect(getAffinityMultiplier("level-ball", get("bulbasaur"), inv(), 1)).toBe(1);
  });
  it("Moon Ball scales with Moon Stones", () => {
    expect(getAffinityMultiplier("moon-ball", get("clefairy"), inv({ items: { "moon-stone": 2 } }))).toBe(2.5);
  });
  it("Repeat Ball boosts Pokémon sharing an elemental type with the collection", () => {
    const v = inv({ collection: ["squirtle"] });
    expect(getAffinityMultiplier("repeat-ball", get("psyduck"), v, 0, byId)).toBe(3);
    expect(getAffinityMultiplier("repeat-ball", get("charmander"), v, 0, byId)).toBe(1);
  });
  it("only active, effective balls are consumed", () => {
    const v = inv({ balls: { "dive-ball": { qty: 1, isActive: true }, "fast-ball": { qty: 2, isActive: true } }, xp: { available: 100, assigned: {}, totalEarned: 100 } });
    const r = drawWithInventory(idx.entries, assignXp(v, get("squirtle"), 100), { mode: "pokemon", count: 1 }, () => 0);
    expect(r.receipts[0]!.result.id).toBe("squirtle");
    expect(r.inventory.balls["dive-ball"]).toEqual({ qty: 0, isActive: false });
    expect(r.inventory.balls["fast-ball"]?.qty).toBe(2);
  });
});

describe("XP", () => {
  it("1 XP for common, +1 per tier", () => {
    expect(xpForResult(ball("poke-ball"))).toBe(1);
    expect(xpForResult(item("moon-stone"))).toBe(2);
    expect(xpForResult(ball("ultra-ball"))).toBe(3);
    expect(xpForResult(ball("master-ball"))).toBe(4);
    const legend = idx.entries.find((e) => e.rarityTier === "legendary")!;
    const myth = idx.entries.find((e) => e.rarityTier === "mythical")!;
    expect(xpForResult(legend)).toBe(5);
    expect(xpForResult(myth)).toBe(6);
  });
  it("draws earn XP", () => {
    const r = drawWithInventory(idx.entries, inv(), { mode: "balls", count: 10 });
    expect(r.inventory.xp.available).toBe(r.receipts.reduce((s, x) => s + x.earnedXp, 0));
  });
  it("assign is capped by available points and the target's rarity requirement; refund restores", () => {
    const v = inv({ xp: { available: 150, assigned: {}, totalEarned: 150 } });
    const a = assignXp(v, ball("net-ball"), 10);
    expect(a.xp.available).toBe(140);
    expect(a.xp.assigned["ball:net-ball"]).toBe(10);
    expect(refundXp(a, ball("net-ball")).xp.available).toBe(150);
    expect(assignXp(v, ball("net-ball"), 500).xp.assigned["ball:net-ball"]).toBe(150);
    expect(assignXp(inv({ xp: { available: 1000, assigned: {}, totalEarned: 1000 } }), ball("net-ball"), 500).xp.assigned["ball:net-ball"]).toBe(200);
    expect(assignXp(inv({ xp: { available: 1000, assigned: {}, totalEarned: 1000 } }), ball("poke-ball"), 500).xp.assigned["ball:poke-ball"]).toBe(100);
    expect(assignXp(inv({ xp: { available: 5, assigned: {}, totalEarned: 5 } }), ball("net-ball"), 10).xp.assigned["ball:net-ball"]).toBe(5);
  });
  it("cannot assign to owned or locked Pokémon", () => {
    const v = inv({ collection: ["bulbasaur"], xp: { available: 10, assigned: {}, totalEarned: 10 } });
    expect(assignXp(v, get("bulbasaur"), 5).xp.available).toBe(10);
    expect(assignXp(v, get("venusaur"), 5).xp.available).toBe(10);
  });
  it("100 points guarantee a common target and are spent", () => {
    const commonItem = ITEMS.find((i) => i.rarityTier === "common")!;
    const v = assignXp(inv({ xp: { available: 100, assigned: {}, totalEarned: 100 } }), commonItem, 100);
    const r = drawWithInventory(idx.entries, v, { mode: "items", count: 1 }, () => 0.999);
    expect(r.receipts[0]!.result.id).toBe(commonItem.id);
    expect(r.receipts[0]!.xpTargetHit).toBe(true);
    expect(r.inventory.xp.assigned[`item:${commonItem.id}`]).toBeUndefined();
  });
  it("v1 saves load with zero XP and invalid XP keys are dropped", () => {
    expect(decodeInventory(JSON.stringify({ version: 1, inventory: { collection: ["bulbasaur"] } }), idx.entries).xp.available).toBe(0);
    const d = decodeInventory(JSON.stringify({ version: 2, inventory: { xp: { available: 3, totalEarned: 3, assigned: { "ball:net-ball": 4, "x:hack": 9 } } } }), idx.entries);
    expect(d.xp.assigned).toEqual({ "ball:net-ball": 4 });
  });
});

describe("XP efficacy by rarity tier", () => {
  const xpInv = (target: Parameters<typeof assignXp>[1], extra: Partial<PlayerInventory> = {}) => {
    const required = xpForGuarantee(target.rarityTier);
    return assignXp(inv({ ...extra, xp: { available: required, assigned: {}, totalEarned: required } }), target, required);
  };
  it("100 XP on a common is a guaranteed hit", () => {
    expect(xpForGuarantee("common")).toBe(100);
    expect(xpRollChance(100, "common")).toBe(1);
    expect(getEffectiveProbability(0.3, 100, "common")).toBe(100);
    const common = idx.entries.find((e) => e.rarityTier === "common" && inPool(inv(), e.id))!;
    const r = drawWithInventory(idx.entries, xpInv(common), { mode: "pokemon", count: 1 }, () => 0.9999);
    expect(r.receipts[0]!.result.id).toBe(common.id);
    expect(r.receipts[0]!.xpTargetHit).toBe(true);
  });
  it("each higher rarity needs exactly 100 more XP for a guaranteed hit", () => {
    expect(RARITY_TIERS.map(tier => xpForGuarantee(tier))).toEqual([100, 200, 300, 400, 500, 600]);
    for (const tier of RARITY_TIERS) expect(xpRollChance(xpForGuarantee(tier), tier)).toBe(1);
  });
  it("100 XP is worth 50% on uncommon and one sixth on mythical, unrounded", () => {
    expect(XP_TIER_MULTIPLIER.uncommon).toBe(1 / 2);
    expect(XP_TIER_MULTIPLIER.mythical).toBe(1 / 6);
    expect(getEffectiveProbability(0, 100, "uncommon")).toBe(50);
    const k = 150 / 300;
    expect(getEffectiveProbability(2.5, 150, "rare")).toBe((k + (1 - k) * 0.025) * 100);
    const sorted = RARITY_TIERS.map((t) => xpRollChance(100, t));
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]!).toBeLessThan(sorted[i - 1]!);
  });
  it("a Pokémon accepts all the XP required by its rarity and spends them on a guaranteed hit", () => {
    const unc = idx.entries.find((e) => e.rarityTier === "uncommon" && inPool(inv(), e.id))!;
    const assigned = xpInv(unc);
    expect(assigned.xp.assigned[xpKey(unc)]).toBe(200);
    const r = drawWithInventory(idx.entries, assigned, { mode: "pokemon", count: 1 }, () => 0.9999);
    expect(r.receipts[0]!.result.id).toBe(unc.id);
    expect(r.receipts[0]!.consumedXp).toBe(200);
  });
  it("an uncommon XP target misses when the roll exceeds its scaled chance", () => {
    const unc = idx.entries.find((e) => e.rarityTier === "uncommon" && inPool(inv(), e.id))!;
    const v = assignXp(inv({ xp: { available: 100, assigned: {}, totalEarned: 100 } }), unc, 100);
    const rolls = [0.6, 0.5];
    const r = drawWithInventory(idx.entries, v, { mode: "pokemon", count: 1 }, () => rolls.shift() ?? 0.5);
    expect(r.receipts[0]!.xpTargetHit).toBeUndefined();
  });
  it("saved XP is clamped to the new per-tier cap instead of 100", () => {
    const d = decodeInventory(JSON.stringify({ version: 2, inventory: { xp: { available: 0, totalEarned: 900, assigned: { "ball:net-ball": 250, "ball:master-ball": 900 } } } }), idx.entries);
    expect(d.xp.assigned).toEqual({ "ball:net-ball": 200, "ball:master-ball": 400 });
  });
});

describe("single draw", () => {
  it("yields one receipt, consumes the matching ball and grants XP", () => {
    const v = inv({ balls: { "great-ball": { qty: 2, isActive: true } } });
    const target = getDynamicPool(idx.entries, v).find((c) => c.effectiveBalls.includes("great-ball"));
    const start = target ? assignXp({ ...v, xp: { available: 100, assigned: {}, totalEarned: 100 } }, target.entry, 100) : v;
    const r = drawWithInventory(idx.entries, start, { mode: "pokemon", count: 1 }, () => 0);
    expect(r.receipts).toHaveLength(1);
    expect(r.inventory.collection).toHaveLength(1);
    expect(r.inventory.xp.totalEarned).toBe(start.xp.totalEarned + r.receipts[0]!.earnedXp);
    if (target) expect(r.inventory.balls["great-ball"]!.qty).toBe(1);
  });
  it("respects each mode with count 1", () => {
    for (const mode of ["pokemon", "items", "balls", "mixed"] as const) {
      const r = drawWithInventory(idx.entries, inv(), { mode, count: 1 }, () => 0.5);
      expect(r.receipts, mode).toHaveLength(1);
    }
    expect(isItemEntry(drawWithInventory(idx.entries, inv(), { mode: "mixed", count: 1 }, () => 0.85).receipts[0]!.result)).toBe(true);
  });
});
