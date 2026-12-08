import { describe, expect, it } from "vitest";
import data from "@/lib/pokemon/pokemon-index.json";
import {
  ITEMS, decodeInventory, drawWithInventory, emptyInventory, getDynamicPool, missingRequirements, startAdventure, toggleCartridge,
  type PlayerInventory, type PokemonEntry, type PokemonIndex,
} from "@/lib/pokemon";

const idx: PokemonIndex = JSON.parse(JSON.stringify(data));
const byId = new Map(idx.entries.map((e) => [e.id, e]));
function get(id: string): PokemonEntry {
  const e = byId.get(id);
  if (e === undefined) {
    throw new Error(`missing ${id}`);
  }
  return e;
}
const kanto = (o: Partial<PlayerInventory> = {}): PlayerInventory => ({
  ...emptyInventory(), activeCartridge: "cartridge-kanto", ...o, items: { "cartridge-kanto": 1, ...o.items },
});
const inPool = (v: PlayerInventory, id: string): boolean => getDynamicPool(idx.entries, v).some((c) => c.entry.id === id);

describe("starters", () => {
  it("marks exactly the 29 canonical base starters", () => {
    const starters = idx.entries.filter((e) => e.isStarter).map((e) => e.id);
    expect(starters).toHaveLength(29);
    expect(starters).toContain("pikachu");
    expect(starters).toContain("eevee");
    expect(starters).not.toContain("charizard__mega_x");
    expect(starters).not.toContain("ivysaur");
  });
  it("a base starter needs the Professor's Letter", () => {
    expect(missingRequirements(get("bulbasaur"), kanto())).toContain("profs-letter");
    expect(inPool(kanto({ items: { "profs-letter": 1 } }), "bulbasaur")).toBe(true);
  });
  it("drawing a base starter consumes 1 Letter", () => {
    const v = kanto({ items: { "profs-letter": 1 }, xp: { available: 0, assigned: { "pokemon:bulbasaur": 100 }, totalEarned: 0 } });
    const r = drawWithInventory(idx.entries, v, { mode: "pokemon", count: 1 }, () => 0);
    expect(r.receipts[0]?.result.id).toBe("bulbasaur");
    expect(r.receipts[0]?.consumedItem).toBe("profs-letter");
    expect(r.inventory.items["profs-letter"]).toBe(0);
  });
  it("alternative starter forms need no Letter once the base is owned", () => {
    const v = kanto({ collection: ["pikachu"] });
    expect(missingRequirements(get("pikachu__alola"), v)).not.toContain("profs-letter");
    expect(inPool(v, "pikachu__alola")).toBe(true);
  });
});

describe("regional cartridges", () => {
  it("no inserted cartridge means an empty Pokémon pool", () => {
    expect(getDynamicPool(idx.entries, { ...emptyInventory(), items: { "cartridge-kanto": 1 } })).toHaveLength(0);
  });
  it("only Pokémon of the inserted cartridge's generation enter the pool", () => {
    const pool = getDynamicPool(idx.entries, kanto());
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.every((c) => c.entry.generation === 1)).toBe(true);
  });
  it("mixed draws with no cartridge give only balls and items", () => {
    const r = drawWithInventory(idx.entries, emptyInventory(), { mode: "mixed", count: 200 });
    expect(r.receipts).toHaveLength(200);
    expect(r.receipts.every((x) => "kind" in x.result)).toBe(true);
  });
  it("Pokémon-only draws with no cartridge give nothing", () => {
    expect(drawWithInventory(idx.entries, emptyInventory(), { mode: "pokemon", count: 10 }).receipts).toHaveLength(0);
  });
  it("toggling inserts one cartridge at a time and ejects it on the second press", () => {
    const owned = { ...emptyInventory(), items: { "cartridge-kanto": 1, "cartridge-johto": 1 } };
    const a = toggleCartridge(owned, "cartridge-kanto");
    expect(a.activeCartridge).toBe("cartridge-kanto");
    expect(toggleCartridge(a, "cartridge-johto").activeCartridge).toBe("cartridge-johto");
    expect(toggleCartridge(a, "cartridge-kanto").activeCartridge).toBeNull();
    expect(toggleCartridge(owned, "cartridge-paldea").activeCartridge).toBeNull();
  });
  it("a saved cartridge that is not owned loads as none inserted", () => {
    const save = (items: Record<string, number>): string => JSON.stringify({ version: 3, inventory: { items, activeCartridge: "cartridge-kanto" } });
    expect(decodeInventory(save({}), idx.entries).activeCartridge).toBeNull();
    expect(decodeInventory(save({ "cartridge-kanto": 1 }), idx.entries).activeCartridge).toBe("cartridge-kanto");
  });
  it("adds 9 uncommon cartridges and a rare Letter", () => {
    expect(ITEMS.filter((i) => i.category === "cartridge" && i.rarityTier === "uncommon")).toHaveLength(9);
    expect(ITEMS.find((i) => i.id === "profs-letter")?.rarityTier).toBe("rare");
  });
});

describe("onboarding", () => {
  it("grants the starter, inserts the region cartridge and spends the Letter", () => {
    const v = startAdventure({ ...emptyInventory(), items: { "profs-letter": 1 } }, "johto", "totodile");
    expect(v.collection).toEqual(["totodile"]);
    expect(v.activeCartridge).toBe("cartridge-johto");
    expect(v.items["cartridge-johto"]).toBe(1);
    expect(v.items["profs-letter"]).toBe(0);
  });
  it("rejects a starter from another region", () => {
    expect(startAdventure(emptyInventory(), "johto", "bulbasaur").collection).toEqual([]);
  });
});
