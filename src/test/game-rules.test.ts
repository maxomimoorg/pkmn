import { describe, expect, it } from "vitest";
import data from "@/lib/pokemon/pokemon-index.json";
import {
  DEFAULT_RULES,
  HARDCORE_RULES,
  SANDBOX_RULES,
  assignXp,
  drawWithInventory,
  decodeInventory,
  emptyInventory,
  getDynamicPool,
  missingRequirements,
  resolveGameRules,
  xpForGuarantee,
  type PlayerInventory,
  type PokemonEntry,
  type PokemonIndex,
} from "@/lib/pokemon";

const idx: PokemonIndex = JSON.parse(JSON.stringify(data));
const byId = new Map(idx.entries.map((e) => [e.id, e]));
function get(id: string): PokemonEntry {
  const e = byId.get(id);
  if (!e) throw new Error(`missing ${id}`);
  return e;
}
const kanto = (o: Partial<PlayerInventory> = {}): PlayerInventory => ({
  ...emptyInventory(),
  activeCartridge: "cartridge-kanto",
  ...o,
  items: { "cartridge-kanto": 1, ...o.items },
});

describe("GameRulesConfig & presets", () => {
  it("resolves partial overrides onto DEFAULT_RULES", () => {
    const rules = resolveGameRules({ mixedSplit: { pokemon: 50 } });
    expect(rules.mixedSplit).toEqual({ pokemon: 50, items: 10, balls: 10 });
    expect(rules.cartridgeRequirement).toEqual(DEFAULT_RULES.cartridgeRequirement);
    expect(rules.starterRules).toEqual(DEFAULT_RULES.starterRules);
  });

  it("bypasses regional cartridges when cartridgeRequirement.enabled is false", () => {
    const pool = getDynamicPool(idx.entries, emptyInventory(), {
      cartridgeRequirement: { enabled: false },
    });
    expect(pool.length).toBeGreaterThan(0);
    const gens = new Set(pool.map((c) => c.entry.generation));
    expect(gens.size).toBeGreaterThan(1);
  });

  it("draws Pokémon without a cartridge when the requirement is disabled", () => {
    const res = drawWithInventory([get('rattata')], emptyInventory(), { mode: 'pokemon', count: 1 }, () => 0, { cartridgeRequirement: { enabled: false } });
    expect(res.receipts[0]?.result.id).toBe('rattata');
  });

  it("farms 50% items and 50% balls without a cartridge", () => {
    const item = drawWithInventory(idx.entries, emptyInventory(), { mode: 'mixed', count: 1 }, () => 0.499);
    const ball = drawWithInventory(idx.entries, emptyInventory(), { mode: 'mixed', count: 1 }, () => 0.5);
    expect(item.receipts[0]?.result).toHaveProperty('kind', 'item');
    expect(ball.receipts[0]?.result).toHaveProperty('kind', 'ball');
  });

  it("blocks mixed draws without cartridge when fallbackDrawMode is block (HARDCORE_RULES)", () => {
    const res = drawWithInventory(idx.entries, emptyInventory(), { mode: "mixed", count: 10 }, Math.random, HARDCORE_RULES);
    expect(res.receipts).toHaveLength(0);
  });

  it("respects custom mixedSplit ratios", () => {
    // 0% pokemon, 100% items, 0% balls
    const res = drawWithInventory(
      idx.entries,
      kanto(),
      { mode: "mixed", count: 20 },
      () => 0.25,
      { mixedSplit: { pokemon: 0, items: 100, balls: 0 } },
    );
    expect(res.receipts).toHaveLength(20);
    expect(res.receipts.every((r) => "kind" in r.result && r.result.kind === "item")).toBe(true);
  });

  it("allows base starters without Professor's Letter and does not consume it when requireProfsLetter is false", () => {
    const inv = kanto({
      items: { "profs-letter": 1 },
      xp: { available: 0, assigned: { "pokemon:bulbasaur": 100 }, totalEarned: 0 },
    });
    expect(missingRequirements(get("bulbasaur"), kanto(), { starterRules: { requireProfsLetter: false } })).toEqual([]);
    const res = drawWithInventory(
      idx.entries,
      inv,
      { mode: "pokemon", count: 1 },
      () => 0,
      { starterRules: { requireProfsLetter: false } },
    );
    expect(res.receipts[0]?.result.id).toBe("bulbasaur");
    expect(res.receipts[0]?.consumedItem).toBeUndefined();
    expect(res.inventory.items["profs-letter"]).toBe(1);
  });

  it("allows Mega and Gigamax alternative forms without base form when alternativeFormsNeedBase is false", () => {
    const megaCharizard = get("charizard__mega_x");
    expect(missingRequirements(megaCharizard, kanto())).toContain("charizard");
    expect(missingRequirements(megaCharizard, kanto(), SANDBOX_RULES)).toEqual([]);
  });

  it("draws Gigamax without its base under sandbox rules", () => {
    const res = drawWithInventory([get('charizard__gmax')], emptyInventory(), { mode: 'pokemon', count: 1 }, () => 0, SANDBOX_RULES);
    expect(res.inventory.collection).toEqual(['charizard__gmax']);
  });

  it("applies xpGainMultiplier and custom guaranteeThresholds", () => {
    expect(xpForGuarantee("common", SANDBOX_RULES)).toBe(50);
    expect(xpForGuarantee("common", HARDCORE_RULES)).toBe(150);

    const inv = assignXp(
      { ...emptyInventory(), xp: { available: 500, assigned: {}, totalEarned: 500 } },
      get("rattata"),
      200,
      SANDBOX_RULES,
    );
    // Clamped to SANDBOX_RULES common threshold (50)
    expect(inv.xp.assigned["pokemon:rattata"]).toBe(50);

    const draw = drawWithInventory(
      idx.entries,
      kanto({ xp: { available: 0, assigned: { "pokemon:rattata": 50 }, totalEarned: 0 } }),
      { mode: "pokemon", count: 1 },
      () => 0,
      SANDBOX_RULES,
    );
    expect(draw.receipts[0]?.result.id).toBe("rattata");
    // common = 1 XP * 2.0 multiplier = 2 XP
    expect(draw.receipts[0]?.earnedXp).toBe(2);
  });

  it("preserves fractional XP and higher custom thresholds on reload", () => {
    const draw = drawWithInventory(idx.entries, emptyInventory(), { mode: "balls", count: 1 }, () => 0, HARDCORE_RULES);
    expect(draw.receipts[0]?.earnedXp).toBe(0.5);
    const inventory = { ...draw.inventory, xp: { available: 0.5, totalEarned: 150.5, assigned: { 'ball:poke-ball': 150 } } };
    const restored = decodeInventory(JSON.stringify({ version: 3, inventory }), idx.entries, HARDCORE_RULES);
    expect(restored.xp.available).toBe(0.5);
    expect(restored.xp.totalEarned).toBe(150.5);
    expect(restored.xp.assigned['ball:poke-ball']).toBe(150);
  });
});