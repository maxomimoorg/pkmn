import type { GameRulesConfig, GameRulesOverride, PlayerInventory } from "./types";
import { BALLS } from "./balls";
import { ITEMS } from "./items";
import { resolveGameRules } from "./config";

/** A reward triggered by an event of the host app (quest done, login streak, purchase...). */
export type RewardGrant =
  | { kind: "ball"; id: string; qty?: number; activate?: boolean }
  | { kind: "item"; id: string; qty?: number }
  | { kind: "xp"; amount: number; applyMultiplier?: boolean };

export type RewardError =
  | { code: "unknown-ball" | "unknown-item"; id: string }
  | { code: "invalid-quantity"; value: unknown }
  | { code: "invalid-kind"; value: unknown };

export interface RewardOutcome {
  inventory: PlayerInventory;
  /** Grants that changed the inventory, with the quantity actually credited. */
  applied: { grant: RewardGrant; credited: number }[];
  rejected: { grant: unknown; error: RewardError }[];
}

const MAX_QTY = 9999;
const isPositiveInt = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n > 0 && n <= MAX_QTY;

/** Validates an untrusted grant; returns null when it is acceptable. */
export function validateReward(grant: unknown): RewardError | null {
  if (!grant || typeof grant !== "object" || !("kind" in grant)) return { code: "invalid-kind", value: grant };
  const g = grant as Record<string, unknown>;
  if (g["kind"] === "xp") {
    const a = g["amount"];
    return typeof a === "number" && Number.isFinite(a) && a > 0 && a <= 1e6 ? null : { code: "invalid-quantity", value: a };
  }
  if (g["kind"] !== "ball" && g["kind"] !== "item") return { code: "invalid-kind", value: g["kind"] };
  const id = g["id"];
  const catalog: { id: string }[] = g["kind"] === "ball" ? BALLS : ITEMS;
  if (typeof id !== "string" || !catalog.some((e) => e.id === id))
    return { code: g["kind"] === "ball" ? "unknown-ball" : "unknown-item", id: String(id) };
  const qty = g["qty"] ?? 1;
  return isPositiveInt(qty) ? null : { code: "invalid-quantity", value: qty };
}

function applyOne(inv: PlayerInventory, grant: RewardGrant, rules: GameRulesConfig): { inventory: PlayerInventory; credited: number } {
  if (grant.kind === "xp") {
    const earned = grant.applyMultiplier === false ? grant.amount : Math.max(0, grant.amount * rules.progression.xpGainMultiplier);
    if (!earned) return { inventory: inv, credited: 0 };
    return { inventory: { ...inv, xp: { ...inv.xp, available: inv.xp.available + earned, totalEarned: inv.xp.totalEarned + earned } }, credited: earned };
  }
  const qty = grant.qty ?? 1;
  if (grant.kind === "ball") {
    const prev = inv.balls[grant.id];
    const isActive = grant.activate ?? (prev?.qty ? prev.isActive : true);
    return { inventory: { ...inv, balls: { ...inv.balls, [grant.id]: { qty: (prev?.qty ?? 0) + qty, isActive } } }, credited: qty };
  }
  return { inventory: { ...inv, items: { ...inv.items, [grant.id]: (inv.items[grant.id] ?? 0) + qty } }, credited: qty };
}

/**
 * Pure and immutable: credits external rewards and returns a new inventory.
 * Invalid grants are skipped and reported; the input inventory is never mutated.
 */
export function applyRewards(
  inventory: PlayerInventory,
  grants: readonly unknown[],
  customRules?: Partial<GameRulesConfig> | GameRulesOverride,
): RewardOutcome {
  const rules = resolveGameRules(customRules);
  const out: RewardOutcome = { inventory, applied: [], rejected: [] };
  for (const grant of grants) {
    const error = validateReward(grant);
    if (error) { out.rejected.push({ grant, error }); continue; }
    const r = applyOne(out.inventory, grant as RewardGrant, rules);
    out.inventory = r.inventory;
    if (r.credited) out.applied.push({ grant: grant as RewardGrant, credited: r.credited });
  }
  return out;
}

/** Single-grant convenience wrapper around applyRewards. */
export function applyReward(inventory: PlayerInventory, grant: unknown, customRules?: Partial<GameRulesConfig> | GameRulesOverride): RewardOutcome {
  return applyRewards(inventory, [grant], customRules);
}

export const grantBalls = (inventory: PlayerInventory, id: string, qty = 1, rules?: Partial<GameRulesConfig> | GameRulesOverride) =>
  applyReward(inventory, { kind: "ball", id, qty }, rules).inventory;
export const grantItems = (inventory: PlayerInventory, id: string, qty = 1, rules?: Partial<GameRulesConfig> | GameRulesOverride) =>
  applyReward(inventory, { kind: "item", id, qty }, rules).inventory;
export const grantXp = (inventory: PlayerInventory, amount: number, rules?: Partial<GameRulesConfig> | GameRulesOverride) =>
  applyReward(inventory, { kind: "xp", amount }, rules).inventory;
