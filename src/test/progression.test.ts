import { describe, expect, it } from "vitest";
import data from "@/lib/pokemon/pokemon-index.json";
import { BALLS, ITEMS, assignXp, decodeInventory, drawWithInventory, emptyInventory, getAffinityMultiplier, getDynamicPool, missingRequirements, refundXp, xpForResult, type PlayerInventory, type PokemonIndex } from "@/lib/pokemon";

const idx = data as unknown as PokemonIndex;
const byId = new Map(idx.entries.map((e) => [e.id, e]));
const get = (id: string) => byId.get(id)!;
const inv = (o: Partial<PlayerInventory> = {}): PlayerInventory => ({ ...emptyInventory(), ...o });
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
    expect(inPool(inv(), "pichu")).toBe(false);
    expect(inPool(inv({ collection: ["pikachu"] }), "pichu")).toBe(true);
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
  it("assign is capped by available points and 100 per target, refund restores", () => {
    const v = inv({ xp: { available: 150, assigned: {}, totalEarned: 150 } });
    const a = assignXp(v, ball("net-ball"), 10);
    expect(a.xp.available).toBe(140);
    expect(a.xp.assigned["ball:net-ball"]).toBe(10);
    expect(refundXp(a, ball("net-ball")).xp.available).toBe(150);
    expect(assignXp(v, ball("net-ball"), 500).xp.assigned["ball:net-ball"]).toBe(100);
    expect(assignXp(inv({ xp: { available: 5, assigned: {}, totalEarned: 5 } }), ball("net-ball"), 10).xp.assigned["ball:net-ball"]).toBe(5);
  });
  it("cannot assign to owned or locked Pokémon", () => {
    const v = inv({ collection: ["bulbasaur"], xp: { available: 10, assigned: {}, totalEarned: 10 } });
    expect(assignXp(v, get("bulbasaur"), 5).xp.available).toBe(10);
    expect(assignXp(v, get("venusaur"), 5).xp.available).toBe(10);
  });
  it("100 points guarantee the target and are spent", () => {
    const v = assignXp(inv({ xp: { available: 100, assigned: {}, totalEarned: 100 } }), item("dawn-stone"), 100);
    const r = drawWithInventory(idx.entries, v, { mode: "items", count: 1 }, () => 0.999);
    expect(r.receipts[0]!.result.id).toBe("dawn-stone");
    expect(r.receipts[0]!.xpTargetHit).toBe(true);
    expect(r.inventory.xp.assigned["item:dawn-stone"]).toBeUndefined();
  });
  it("v1 saves load with zero XP and invalid XP keys are dropped", () => {
    expect(decodeInventory(JSON.stringify({ version: 1, inventory: { collection: ["bulbasaur"] } }), idx.entries).xp.available).toBe(0);
    const d = decodeInventory(JSON.stringify({ version: 2, inventory: { xp: { available: 3, totalEarned: 3, assigned: { "ball:net-ball": 4, "x:hack": 9 } } } }), idx.entries);
    expect(d.xp.assigned).toEqual({ "ball:net-ball": 4 });
  });
});
