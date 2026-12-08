/**
 * Headless reward engine of the PKMN plugin. No React: it turns host activity events into
 * rewards via the original `applyRewards`, enforcing the plugin's game rules:
 *  - at most ONE reward per (activityId, day); un-completing never revokes, re-completing never re-rewards;
 *  - only days equal to host.today() or the day before are rewarded;
 *  - imports, syncs and bursts of completions (bulk imports) never reward.
 * The ledger and the inventory live in host.storage (never localStorage).
 */
import { applyRewards, type RewardOutcome } from "@/lib/pokemon/rewards";
import { DEFAULT_RULES, HARDCORE_RULES, SANDBOX_RULES } from "@/lib/pokemon/config";
import { decodeInventory, emptyInventory } from "@/lib/pokemon/progression";
import { encodeInventory, type InventoryStorageAdapter } from "@/lib/pokemon/storage";
import type { GameRulesConfig, PlayerInventory, PokemonEntry } from "@/lib/pokemon/types";
import { PKMN_STORAGE_KEYS, type ActivityEventPayload, type DayKey, type HostStorage } from "./host-api";

export const PRESETS = {
  classic: { label: "Classica", rules: DEFAULT_RULES },
  sandbox: { label: "Sandbox", rules: SANDBOX_RULES },
  hardcore: { label: "Hardcore", rules: HARDCORE_RULES },
} as const satisfies Record<string, { label: string; rules: GameRulesConfig }>;
export type PresetId = keyof typeof PRESETS;
export const isPresetId = (v: unknown): v is PresetId => typeof v === "string" && v in PRESETS;

/** Completions closer than BURST_WINDOW_MS beyond BURST_LIMIT are treated as a bulk import. */
export const BURST_LIMIT = 10;
export const BURST_WINDOW_MS = 2000;

/** Default reward for one completed activity. */
export const DEFAULT_ACTIVITY_REWARD = [
  { kind: "ball", id: "poke-ball", qty: 1 },
  { kind: "xp", amount: 10 },
] as const;

export type RewardStatus = "rewarded" | "duplicate" | "stale-day" | "not-user" | "bulk" | "invalid";
export interface RewardEvent {
  activityId: string;
  day: DayKey;
  outcome: RewardOutcome;
}
export interface LedgerEntry {
  at: string;
}
export type Ledger = Record<string, LedgerEntry>;

export const ledgerKey = (activityId: string, day: DayKey) => `${activityId}|${day}`;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
export function previousDay(day: DayKey): DayKey {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
/** True when `day` is today or yesterday according to the host. */
export function isRewardableDay(day: DayKey, today: DayKey): boolean {
  return DAY_RE.test(day) && (day === today || day === previousDay(today));
}

export interface EngineOptions {
  storage: HostStorage;
  today: () => DayKey;
  /** Pokémon index used to validate the save; loaded lazily by default. */
  loadEntries?: () => Promise<PokemonEntry[]>;
  rewardFor?: (payload: ActivityEventPayload) => readonly unknown[];
  now?: () => number;
}

export type PkmnEngine = ReturnType<typeof createPkmnEngine>;

export function createPkmnEngine(opts: EngineOptions) {
  const { storage, today } = opts;
  const now = opts.now ?? Date.now;
  const rewardFor = opts.rewardFor ?? (() => DEFAULT_ACTIVITY_REWARD);
  const loadEntries =
    opts.loadEntries ?? (() => import("@/lib/pokemon/data").then((m) => m.loadPokemonIndex()).then((i) => i.entries));

  let ledger: Ledger | null = null;
  let preset: PresetId | null = null;
  let entries: PokemonEntry[] | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  const burst: number[] = [];
  const rewardListeners = new Set<(e: RewardEvent) => void>();
  const changeListeners = new Set<() => void>();
  let revision = 0;

  /** Serializes every read-modify-write so concurrent events can never double-reward. */
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.catch(() => undefined);
    return run;
  };
  const changed = () => { revision++; changeListeners.forEach((l) => l()); };

  async function getLedger(): Promise<Ledger> {
    if (ledger) return ledger;
    try {
      const raw = await storage.get(PKMN_STORAGE_KEYS.ledger);
      const parsed: unknown = raw ? JSON.parse(raw) : {};
      ledger = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Ledger) : {};
    } catch { ledger = {}; }
    return ledger;
  }
  async function getPreset(): Promise<PresetId> {
    if (preset) return preset;
    const raw = await storage.get(PKMN_STORAGE_KEYS.preset).catch(() => null);
    preset = isPresetId(raw) ? raw : "classic";
    return preset;
  }
  async function getEntries() { return (entries ??= await loadEntries()); }
  async function readInventory(rules: GameRulesConfig): Promise<PlayerInventory> {
    const raw = await storage.get(PKMN_STORAGE_KEYS.inventory);
    return raw ? decodeInventory(raw, await getEntries(), rules) : emptyInventory();
  }

  async function handleCompleted(p: ActivityEventPayload): Promise<RewardStatus> {
    if (!p || typeof p.activityId !== "string" || !p.activityId || typeof p.day !== "string") return "invalid";
    if ((p.source ?? "user") !== "user") return "not-user";
    const t = now();
    while (burst.length && t - burst[0]! > BURST_WINDOW_MS) burst.shift();
    burst.push(t);
    if (burst.length > BURST_LIMIT) return "bulk";
    if (!isRewardableDay(p.day, today())) return "stale-day";
    return serial(async () => {
      const l = await getLedger();
      const key = ledgerKey(p.activityId, p.day);
      if (l[key]) return "duplicate" as const;
      const rules = PRESETS[await getPreset()].rules;
      const outcome = applyRewards(await readInventory(rules), rewardFor(p), rules);
      // Ledger first: a crash between the two writes loses a reward instead of granting it twice.
      ledger = { ...l, [key]: { at: new Date(t).toISOString() } };
      await storage.set(PKMN_STORAGE_KEYS.ledger, JSON.stringify(ledger));
      await storage.set(PKMN_STORAGE_KEYS.inventory, encodeInventory(outcome.inventory));
      const ev = { activityId: p.activityId, day: p.day, outcome };
      rewardListeners.forEach((fn) => fn(ev));
      changed();
      return "rewarded" as const;
    });
  }

  /** Un-completing an activity is a no-op by design (rewards are never revoked). */
  function handleUncompleted(_p: ActivityEventPayload): RewardStatus { return "duplicate"; }

  /** Adapter for the Pokédex UI: shares the engine's serialized queue and storage key. */
  const inventoryAdapter: InventoryStorageAdapter = {
    load: () => serial(() => storage.get(PKMN_STORAGE_KEYS.inventory)),
    save: (serialized) => serial(() => storage.set(PKMN_STORAGE_KEYS.inventory, serialized)),
  };

  return {
    handleCompleted,
    handleUncompleted,
    inventoryAdapter,
    async isRewarded(activityId: string, day: DayKey) { return Boolean((await getLedger())[ledgerKey(activityId, day)]); },
    getPreset,
    async setPreset(id: PresetId) {
      if (!isPresetId(id)) throw new Error(`Unknown preset ${String(id)}`);
      await serial(() => storage.set(PKMN_STORAGE_KEYS.preset, id));
      preset = id;
      changed();
    },
    async getInventory() { return serial(async () => readInventory(PRESETS[await getPreset()].rules)); },
    onReward(fn: (e: RewardEvent) => void) { rewardListeners.add(fn); return () => { rewardListeners.delete(fn); }; },
    onChange(fn: () => void) { changeListeners.add(fn); return () => { changeListeners.delete(fn); }; },
    get revision() { return revision; },
    /** Waits for queued writes (tests, deactivate). */
    flush: () => serial(async () => undefined),
  };
}
