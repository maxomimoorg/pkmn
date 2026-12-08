import { describe, expect, it } from "vitest";
import {
  applyReward, applyRewards, createMemoryStorageAdapter, decodeInventory, emptyInventory, encodeInventory,
  resolveAssets, DEFAULT_ASSETS, iconUrl, ballIconUrl, itemIconUrl, HARDCORE_RULES, BALLS, ITEMS, PROFS_LETTER_ID,
} from "@/lib/pokemon";

describe("rewards", () => {
  it("credits balls, items and xp without mutating the input", () => {
    const start = emptyInventory();
    const snapshot = JSON.stringify(start);
    const ball = BALLS[0]!.id, item = ITEMS[0]!.id;
    const out = applyRewards(start, [
      { kind: "ball", id: ball, qty: 3 },
      { kind: "item", id: item, qty: 2 },
      { kind: "item", id: PROFS_LETTER_ID },
      { kind: "xp", amount: 40 },
    ]);
    expect(JSON.stringify(start)).toBe(snapshot);
    expect(out.inventory.balls[ball]).toEqual({ qty: 3, isActive: true });
    expect(out.inventory.items[item]).toBe(2);
    expect(out.inventory.items[PROFS_LETTER_ID]).toBe(1);
    expect(out.inventory.xp.available).toBe(40);
    expect(out.inventory.xp.totalEarned).toBe(40);
    expect(out.rejected).toHaveLength(0);
  });
  it("applies the rules' xp multiplier unless disabled", () => {
    expect(applyReward(emptyInventory(), { kind: "xp", amount: 40 }, HARDCORE_RULES).inventory.xp.available).toBe(20);
    expect(applyReward(emptyInventory(), { kind: "xp", amount: 40, applyMultiplier: false }, HARDCORE_RULES).inventory.xp.available).toBe(40);
  });
  it("rejects unknown ids and invalid quantities", () => {
    const start = emptyInventory();
    const out = applyRewards(start, [
      { kind: "ball", id: "fake-ball" }, { kind: "item", id: "nope" }, { kind: "ball", id: BALLS[0]!.id, qty: -1 },
      { kind: "ball", id: BALLS[0]!.id, qty: 1.5 }, { kind: "xp", amount: Number.NaN }, { kind: "pokemon", id: "mew" }, null,
    ]);
    expect(out.inventory).toBe(start);
    expect(out.rejected.map((r) => r.error.code)).toEqual([
      "unknown-ball", "unknown-item", "invalid-quantity", "invalid-quantity", "invalid-quantity", "invalid-kind", "invalid-kind",
    ]);
  });
  it("keeps an inactive ball inactive when adding more", () => {
    const id = BALLS[0]!.id;
    const inv = { ...emptyInventory(), balls: { [id]: { qty: 1, isActive: false } } };
    expect(applyReward(inv, { kind: "ball", id }).inventory.balls[id]).toEqual({ qty: 2, isActive: false });
  });
});

describe("storage adapter", () => {
  it("round-trips through encode/decode", () => {
    const adapter = createMemoryStorageAdapter();
    const inv = applyReward(emptyInventory(), { kind: "xp", amount: 7 }).inventory;
    void adapter.save(encodeInventory(inv), inv);
    expect(decodeInventory(adapter.value, []).xp.available).toBe(7);
  });
});

describe("assets", () => {
  it("defaults to the public root and accepts overrides", () => {
    expect(resolveAssets()).toBe(DEFAULT_ASSETS);
    expect(iconUrl({ file: "a.png" })).toBe("/pokemon-icons/a.png");
    const a = resolveAssets({ balls: "https://cdn.example.com/balls/" });
    expect(a.balls).toBe("https://cdn.example.com/balls");
    expect(a.items).toBe("/item-icons");
    expect(ballIconUrl({ file: "x.png" }, a.balls)).toBe("https://cdn.example.com/balls/x.png");
    expect(itemIconUrl({ file: "y.png" })).toBe("/item-icons/y.png");
  });
});
