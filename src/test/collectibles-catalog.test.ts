import { existsSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";

import { BALLS } from "@/lib/pokemon/balls";
import { ITEMS, ITEM_TIER_SHARES_PERCENT, findItem } from "@/lib/pokemon/items";
import { BADGES } from "@/lib/preview-extras";

const pub = (...p: string[]) => join(process.cwd(), "public", ...p);
const sum = (rates: number[]) => rates.reduce((s, v) => s + v, 0);

describe("collectibles catalog", () => {
  it("has a PNG for every item and ball entry (the release build fails otherwise)", () => {
    const missing = [
      ...ITEMS.filter((i) => !existsSync(pub("item-icons", i.file))).map((i) => i.id),
      ...BALLS.filter((b) => !existsSync(pub("ball-icons", b.file))).map((b) => b.id),
    ];
    expect(missing).toEqual([]);
  });

  it("gives the new collectibles the decided rarities", () => {
    expect(findItem("ash-cap")?.rarityTier).toBe("legendary");
    expect(findItem("medal-box")?.rarityTier).toBe("uncommon");
    expect(findItem("seal-bag")?.rarityTier).toBe("rare");
  });

  it("keeps the confirmed legendary item share at 0.103 percent", () => {
    expect(ITEM_TIER_SHARES_PERCENT.legendary).toBe(0.103);
    expect(findItem("ash-cap")?.dropRatePercent).toBe(0.103);
  });

  it("keeps item and ball drop rates summing to 100 each", () => {
    expect(sum(ITEMS.map((i) => i.dropRatePercent))).toBeCloseTo(100, 6);
    expect(sum(BALLS.map((b) => b.dropRatePercent))).toBeCloseTo(100, 6);
  });

  it("keeps the X a UI icon: a file in ui-icons, never a catalog entry", () => {
    expect(existsSync(pub("ui-icons", "x.png"))).toBe(true);
    expect(findItem("x")).toBeUndefined();
  });

  it("provides all 68 distinct gym badges, including both Unova sets and Galar variants", () => {
    expect(BADGES).toHaveLength(68);
    expect(new Set(BADGES.map((badge) => badge.id)).size).toBe(68);
    for (const [region, count] of Object.entries({ kanto: 8, johto: 8, hoenn: 8, sinnoh: 8, unova: 10, kalos: 8, galar: 10, paldea: 8 })) {
      expect(BADGES.filter((badge) => badge.id.startsWith(`${region}-`))).toHaveLength(count);
    }
  });

  it("ships badge PNGs outside the draw pool", () => {
    for (const badge of BADGES) {
      expect(existsSync(pub("badge-icons", `${badge.id}.png`))).toBe(true);
      expect(findItem(badge.id)).toBeUndefined();
    }
  });
});
