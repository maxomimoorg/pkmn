/** Slot and screen components of the PKMN plugin. Every root is a [data-pkmn] node (scoped CSS). */
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { BallIcon, PokedexIcon } from "@/components/pokemon";
import { PokedexScreen } from "@/components/pokemon/PokedexScreen";
import { PokemonProvider } from "@/lib/pokemon/PokemonProvider";
import { BALLS } from "@/lib/pokemon/balls";
import { ITEMS } from "@/lib/pokemon/items";
import { PortalContainerContext } from "@/lib/portal-container";
import type { ActivityRowBadgeProps, DayActionBarProps, HostApiV1, RewardNotifyProps, ScreenProps } from "./host-api";
import { PRESETS, type PkmnEngine, type PresetId, type RewardEvent } from "./engine";

export const POKEDEX_SCREEN_ID = "pkmn.pokedex";

export interface PluginContext {
  host: HostApiV1;
  engine: PkmnEngine;
}

function useRevision(engine: PkmnEngine) {
  return useSyncExternalStore(engine.onChange, () => engine.revision, () => 0);
}
function usePreset(engine: PkmnEngine): PresetId | null {
  const rev = useRevision(engine);
  const [preset, setPreset] = useState<PresetId | null>(null);
  useEffect(() => { let alive = true; void engine.getPreset().then((p) => alive && setPreset(p)); return () => { alive = false; }; }, [engine, rev]);
  return preset;
}
function Scope({ children, className }: { children: ReactNode; className?: string }) {
  return <div data-pkmn="" className={className}>{children}</div>;
}

export function makeComponents({ host, engine }: PluginContext) {
  const assets = { pokemon: `${host.plugin.assetsBaseUrl}/pokemon-icons`, balls: `${host.plugin.assetsBaseUrl}/ball-icons`, items: `${host.plugin.assetsBaseUrl}/item-icons`, pokedex: host.plugin.assetsBaseUrl };

  function Screen({ close }: ScreenProps) {
    const rev = useRevision(engine);
    const preset = usePreset(engine);
    const [portal, setPortal] = useState<HTMLElement | null>(null);
    useEffect(() => {
      const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[data-pkmn] [role=dialog]")) close(); };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [close]);
    return (
      <div data-pkmn="" ref={setPortal} className="relative min-h-full bg-background text-foreground">
        <div className="sticky top-0 z-40 flex justify-end p-2">
          <button type="button" onClick={close} className="gba-btn px-3 py-1 text-xs">✕ Chiudi Pokédex</button>
        </div>
        {preset && portal && (
          <PortalContainerContext.Provider value={portal}>
            {/* Remount on engine changes so the screen reloads rewards granted while it was closed. */}
            <PokemonProvider key={`${preset}-${rev}`} rules={PRESETS[preset].rules} assets={assets} storage={engine.inventoryAdapter}>
              <PokedexScreen embedded />
            </PokemonProvider>
          </PortalContainerContext.Provider>
        )}
      </div>
    );
  }

  function ActionBar(_props: DayActionBarProps) {
    const [lit, setLit] = useState(false);
    return (
      <Scope className="h-full w-full">
        <button
          type="button"
          aria-label="Apri Pokédex"
          onClick={() => { setLit(true); host.screens.open(POKEDEX_SCREEN_ID, ({ close }) => <Screen close={() => { setLit(false); close(); }} />); }}
          onMouseEnter={() => setLit(true)} onMouseLeave={() => setLit(false)} onFocus={() => setLit(true)} onBlur={() => setLit(false)}
          className="gba-btn flex h-full min-h-10 w-full items-center justify-center p-1"
        >
          <PokedexIcon size="sm" frame={lit ? 2 : 1} baseUrl={host.plugin.assetsBaseUrl} label="Pokédex" />
        </button>
      </Scope>
    );
  }

  function RowBadge({ activityId, day }: ActivityRowBadgeProps) {
    const rev = useRevision(engine);
    const [done, setDone] = useState(false);
    useEffect(() => { let alive = true; void engine.isRewarded(activityId, day).then((v) => alive && setDone(v)); return () => { alive = false; }; }, [activityId, day, rev]);
    const ball = BALLS.find((b) => b.id === "poke-ball");
    if (!done || !ball) return null;
    return (
      <Scope className="inline-flex">
        <span title="Ricompensa Pokémon già ottenuta" aria-label="Ricompensa Pokémon già ottenuta" className="inline-flex">
          <img src={`${assets.balls}/${ball.file}`} alt="" width={20} height={20} className="size-5 [image-rendering:pixelated]" />
        </span>
      </Scope>
    );
  }

  function describe(e: RewardEvent) {
    return e.outcome.applied.map(({ grant, credited }) =>
      grant.kind === "xp" ? `+${credited} XP`
        : `${(grant.kind === "ball" ? BALLS : ITEMS).find((x) => x.id === grant.id)?.displayNameIt ?? grant.id} ×${credited}`);
  }

  function RewardNotify({ onDismiss }: RewardNotifyProps) {
    const [toast, setToast] = useState<RewardEvent | null>(null);
    useEffect(() => engine.onReward(setToast), []);
    useEffect(() => {
      if (!toast) return;
      const t = setTimeout(() => { setToast(null); onDismiss?.(); }, 4000);
      return () => clearTimeout(t);
    }, [toast, onDismiss]);
    if (!toast) return null;
    const firstBall = toast.outcome.applied.find((a) => a.grant.kind === "ball")?.grant;
    const ball = firstBall && firstBall.kind === "ball" ? BALLS.find((b) => b.id === firstBall.id) : undefined;
    return (
      <Scope>
        <div role="status" className="gba-window flex items-center gap-3 p-3 text-sm animate-in slide-in-from-bottom-4 fade-in duration-300">
          {ball && <PokemonProvider assets={assets}><BallIcon entry={ball} size="sm" glow /></PokemonProvider>}
          <div>
            <p className="font-semibold">Ricompensa ottenuta!</p>
            <p className="text-xs text-muted-foreground">{describe(toast).join(" · ")}</p>
          </div>
        </div>
      </Scope>
    );
  }

  function SettingsSection() {
    const preset = usePreset(engine);
    return (
      <Scope>
        <section className="gba-window p-4">
          <h2 className="text-sm font-semibold">Regole Pokédex</h2>
          <p className="mb-3 text-xs text-muted-foreground">Scegli una sola modalità di gioco.</p>
          <div role="radiogroup" aria-label="Regole Pokédex" className="flex flex-wrap gap-2">
            {(Object.keys(PRESETS) as PresetId[]).map((id) => (
              <button key={id} type="button" role="radio" aria-checked={preset === id} onClick={() => void engine.setPreset(id)}
                className={`gba-btn px-3 py-1 text-xs ${preset === id ? "bg-primary text-primary-foreground" : ""}`}>
                {PRESETS[id].label}
              </button>
            ))}
          </div>
        </section>
      </Scope>
    );
  }

  return { Screen, ActionBar, RowBadge, RewardNotify, SettingsSection };
}
