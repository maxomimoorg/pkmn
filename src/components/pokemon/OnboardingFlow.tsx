import { useMemo, useState, type ReactElement } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { REGIONS, cartridgeIdFor, type PokemonEntry, type RegionId } from "@/lib/pokemon";
import { PokedexIcon } from "./PokedexIcon";
import { PokemonIcon } from "./PokemonIcon";
import { ItemIcon } from "./ItemIcon";
import { ThemeToggle } from "./ThemeToggle";
import { pressable } from "./Shade";

export interface OnboardingFlowProps {
  entries: PokemonEntry[];
  onConfirm: (region: RegionId, starterId: string) => void;
}

export function OnboardingFlow({ entries, onConfirm }: OnboardingFlowProps): ReactElement {
  const [regionId, setRegionId] = useState<RegionId>("kanto");
  const region = useMemo(() => REGIONS.find((r) => r.id === regionId) ?? REGIONS[0], [regionId]);
  const [starterId, setStarterId] = useState<string>(REGIONS[0].starters[0]);

  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const starters = useMemo(
    () => region.starters.map((id) => byId.get(id)).filter((e): e is PokemonEntry => e !== undefined),
    [region, byId],
  );
  const activeStarter = starters.find((s) => s.id === starterId) ?? starters[0];

  function selectRegion(nextId: RegionId): void {
    setRegionId(nextId);
    const nextRegion = REGIONS.find((r) => r.id === nextId);
    if (nextRegion) {
      setStarterId(nextRegion.starters[0]);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-4 py-10 sm:px-6">
      <header className="gba-window mb-8 flex items-start justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <PokedexIcon size="md" animated label="Pokédex animato" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Scegli il tuo primo Pokémon</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              PROF.: Benvenuto nel Laboratorio Pokémon! Seleziona una regione e lo starter con cui iniziare. Riceverai anche la sua Cartuccia Regionale.
            </p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <section aria-label="Selezione regione di partenza" className="gba-window mb-8 p-4">
        <h2 className="mb-3 text-xs uppercase text-muted-foreground">
          1. Regione di partenza
        </h2>
        <div role="radiogroup" aria-label="Regione di partenza" className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
          {REGIONS.map((r) => {
            const selected = r.id === region.id;
            return (
              <Button
                key={r.id}
                type="button"
                variant="outline"
                role="radio"
                aria-checked={selected}
                onClick={() => selectRegion(r.id)}
                className={cn(
                  "relative h-auto flex-col items-center gap-1.5 p-2.5 text-center before:absolute before:left-1 before:top-1",
                  selected ? "bg-accent text-accent-foreground" : "bg-card",
                )}
              >
                <ItemIcon item={cartridgeIdFor(r.id)} size="sm" shade={selected ? "none" : "inactive"} />
                <span className="text-xs font-medium">{r.nameIt}</span>
                <span className="text-[10px] text-muted-foreground">Gen {r.generation}</span>
              </Button>
            );
          })}
        </div>
      </section>

      <section aria-label="Selezione starter" className="gba-window mb-8 p-4">
        <h2 className="mb-3 text-xs uppercase text-muted-foreground">
          2. Starter di {region.nameIt}
        </h2>
        <div className={cn("grid gap-4", starters.length > 3 ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-1 sm:grid-cols-3")}>
          {starters.map((starter) => {
            const selected = activeStarter?.id === starter.id;
            return (
              <div
                key={starter.id}
                {...pressable(() => setStarterId(starter.id), selected, false)}
                aria-label={`Seleziona ${starter.displayNameIt}`}
                className={cn(
                  "gba-window gba-cursor gba-cursor-abs flex cursor-pointer flex-col items-center gap-3 p-5 text-center focus-visible:outline-3 focus-visible:outline-ring",
                  selected ? "glow-active" : "opacity-85 hover:opacity-100",
                )}
              >
                <PokemonIcon
                  entry={starter}
                  size="lg"
                  rarityBorder={selected}
                  shade={selected ? "none" : "dimmed"}
                  glow={selected}
                />
                <div>
                  <p className={cn("text-base font-semibold", !selected && "text-muted-foreground")}>
                    {starter.displayNameIt}
                  </p>
                  <p className="text-xs text-muted-foreground">#{starter.dexNumber}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="gba-window flex flex-col items-center justify-between gap-4 p-4 sm:flex-row">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <ItemIcon item={cartridgeIdFor(region.id)} size="sm" rarityBorder />
          <span>
            Include <strong className="text-foreground">Cartuccia {region.nameIt}</strong> inserita e consumo della{" "}
            <strong className="text-foreground">Lettera del Professore</strong> iniziale.
          </span>
        </div>
        <Button
          size="lg"
          disabled={!activeStarter}
          onClick={() => activeStarter && onConfirm(region.id, activeStarter.id)}
          className="h-auto min-h-11 w-full whitespace-normal py-3 sm:w-auto"
        >
          <Sparkles className="size-4" />
          {activeStarter ? `Inizia l'avventura con ${activeStarter.displayNameIt}` : "Scegli uno starter"}
        </Button>
      </div>
    </main>
  );
}