import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  PokemonIcon, ItemIcon, RARITY_LABELS, KINSHIP_LABELS, kinshipLabel, RARITY_TIERS, getRandomDraw, loadPokemonIndex,
  useFilteredPokemon, isItemEntry, ITEMS, evolutionsByItem, type DrawMode, type DrawResult, type RarityTier,
} from "@/lib/pokemon";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Pokédex Rarità — demo modulo" }, { name: "description", content: "Rarità, estrazioni e strumenti evolutivi di 1.408 Pokémon." }, { property: "og:title", content: "Pokédex Rarità — demo modulo" }, { property: "og:description", content: "Rarità, estrazioni e strumenti evolutivi di 1.408 Pokémon." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Index,
});

const MODES: Record<DrawMode, string> = { pokemon: "Solo Pokémon", items: "Solo Strumenti", mixed: "Mista (Pokémon + Strumenti)" };

function Index() {
  const [gen, setGen] = useState<number | null>(null);
  const [tier, setTier] = useState<RarityTier | null>(null);
  const [drawn, setDrawn] = useState<DrawResult[]>([]);
  const [mode, setMode] = useState<DrawMode>("pokemon");
  const [stage, setStage] = useState<keyof typeof KINSHIP_LABELS | null>(null);
  const list = useFilteredPokemon({ generations: gen ? [gen] : [], tiers: tier ? [tier] : [], stages: stage ? [stage] : [] });

  async function draw() {
    const { entries } = await loadPokemonIndex();
    setDrawn(getRandomDraw(entries, ITEMS, { mode, count: 10 }));
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Pokédex rarità</h1>
      <p className="text-muted-foreground mt-1">Demo del modulo: filtri per generazione e rarità, estrazione ponderata.</p>

      <section className="mt-6 rounded-xl border p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Modalità di estrazione" className="inline-flex rounded-md border p-0.5">
            {(Object.entries(MODES) as [DrawMode, string][]).map(([m, label]) => (
              <button key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                className={`rounded px-3 py-1.5 text-sm ${mode === m ? "bg-secondary font-medium" : "text-muted-foreground"}`}>{label}</button>
            ))}
          </div>
          <button onClick={draw} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Estrai 10 elementi</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {drawn.map((e, i) => (
            <div key={i} className="flex flex-col items-center">
              {isItemEntry(e) ? <ItemIcon entry={e} size="lg" rarityBorder rarityBadge /> : <PokemonIcon entry={e} size="lg" rarityBorder rarityBadge />}
              <span className="mt-1 max-w-24 truncate text-[11px]">{isItemEntry(e) ? e.displayNameIt : e.id}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-xl font-semibold">Strumenti evolutivi</h2>
        <p className="text-muted-foreground text-sm">{ITEMS.length} strumenti e i Pokémon che sbloccano.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map((it) => (
            <div key={it.id} className="rounded-lg border p-3">
              <div className="flex items-center gap-3">
                <ItemIcon entry={it} size="sm" rarityBorder />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{it.displayNameIt}</div>
                  <div className="text-muted-foreground text-[11px]">{RARITY_LABELS[it.rarityTier]} · {it.dropRatePercent.toFixed(2)}%</div>
                </div>
              </div>
              <ul className="mt-2 space-y-1">
                {evolutionsByItem(it.id).map((ev) => (
                  <li key={ev.from + ev.to} className="flex items-center gap-1 text-[11px]">
                    <PokemonIcon pokemon={ev.from} size="sm" /> <span>{ev.from}</span>
                    <span className="text-muted-foreground">+ {it.displayNameIt} ➔</span>
                    <PokemonIcon pokemon={ev.to} size="sm" /> <span>{ev.to}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 flex flex-wrap gap-2">
        <select aria-label="Generazione" className="rounded-md border px-2 py-1" value={gen ?? ""} onChange={(e) => setGen(e.target.value ? Number(e.target.value) : null)}>
          <option value="">Tutte le generazioni</option>
          {Array.from({ length: 9 }, (_, i) => <option key={i} value={i + 1}>Gen {i + 1}</option>)}
        </select>
        <select aria-label="Rarità" className="rounded-md border px-2 py-1" value={tier ?? ""} onChange={(e) => setTier((e.target.value || null) as RarityTier | null)}>
          <option value="">Tutte le rarità</option>
          {RARITY_TIERS.map((t) => <option key={t} value={t}>{RARITY_LABELS[t]}</option>)}
        </select>
        <select aria-label="Stadio" className="rounded-md border px-2 py-1" value={stage ?? ""} onChange={(e) => setStage((e.target.value || null) as keyof typeof KINSHIP_LABELS | null)}>
          <option value="">Tutti gli stadi</option>
          {(Object.keys(KINSHIP_LABELS) as (keyof typeof KINSHIP_LABELS)[]).map((k) => <option key={k} value={k}>{KINSHIP_LABELS[k]}</option>)}
        </select>
        <span className="text-muted-foreground self-center text-sm">{list.length} risultati</span>
      </div>

      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-3">
        {list.map((e) => (
          <div key={e.id} className="flex flex-col items-center text-center">
            <PokemonIcon entry={e} size="md" rarityBorder />
            <span className="mt-1 w-full truncate text-[11px]">{e.id}</span>
            <span className="text-[10px] font-medium">{kinshipLabel(e)} · {e.kinship?.rank}</span>
            <span className="text-muted-foreground text-[10px]">{e.dropRatePercent.toFixed(4)}%</span>
          </div>
        ))}
      </div>
    </main>
  );
}
