# pkmn — modulo collezione Pokémon

Motore di collezione Pokémon con rarità precalcolate, 38 Poké Ball con affinità, strumenti evolutivi,
progressione evolutiva, punti esperienza e inventario salvato nel browser. Funziona offline: nessun servizio
esterno, tutte le immagini sono file statici locali.

Il modulo è diviso in due parti indipendenti:

| Parte | Percorso | Contenuto |
| --- | --- | --- |
| Motore headless | `src/lib/pokemon/` | tipi, dati, probabilità, estrazioni, progressione, inventario |
| Componenti grafici | `src/components/pokemon/` | `PokemonIcon`, `BallIcon`, `ItemIcon`, `PokedexIcon`, `InventoryPanels` |

## Installazione

Requisiti: Node 20+ o Bun, React 19, TypeScript, Tailwind CSS v4 (solo per i componenti grafici).

```bash
bun install        # oppure npm install
bun run dev        # app dimostrativa su http://localhost:8080
bunx vitest run    # suite di test
```

Per riusare il modulo in un altro progetto copia:

- `src/lib/pokemon/` — sempre (nessuna dipendenza da React tranne i due hook `usePokemonIndex` / `useInventory`);
- `src/components/pokemon/` — solo se vuoi l'interfaccia (richiede `cn` da `src/lib/utils.ts`, e per
  `InventoryPanels` i componenti shadcn `button` e `switch`);
- `public/pokemon-icons/`, `public/ball-icons/`, `public/item-icons/`, `public/pokedex-frame-{1,2}.png`.

L'alias `@/` deve puntare a `src/`.

## Uso headless (senza interfaccia)

```ts
import {
  loadPokemonIndex, emptyInventory, drawWithInventory, getDynamicPool,
  getRandomPokemonByRarity, filterPokemon, resultName,
} from "@/lib/pokemon";

const { entries } = await loadPokemonIndex();          // JSON caricato su richiesta, fuori dal bundle principale

// 1. Estrazione singola senza stato, pesata sulla rarità
const p = getRandomPokemonByRarity(entries, { generations: [1] });
console.log(p?.displayNameIt);                         // es. "Charmander"

// 2. Estrazioni del giocatore con inventario, sfere, sblocchi e consumo
let inventory = emptyInventory();
const { inventory: next, receipts } = drawWithInventory(entries, inventory, { mode: "mixed", count: 10 });
inventory = next;
receipts.forEach((r) => console.log(resultName(r.result), `+${r.earnedXp} XP`));

// 3. Pool ottenibile e probabilità correnti
const pool = getDynamicPool(entries, inventory);       // [{ entry, probabilityPercent }]

// 4. Ricerca per nome italiano, inglese o id
filterPokemon(entries, { search: "archeo kyogre" });
```

Modalità di estrazione: `pokemon`, `items`, `balls`, `mixed` (80% Pokémon, 10% strumenti, 10% sfere).
Verifica le funzioni esportate in `src/lib/pokemon/index.ts` (salvataggio con `decodeInventory`,
XP con `assignXp` / `refundXp`, affinità con `getAffinityMultiplier`, ecc.).

In React, gli hook gestiscono caricamento e salvataggio locale versionato:

```tsx
import { usePokemonIndex, useInventory } from "@/lib/pokemon";
const entries = usePokemonIndex();                      // null finché il JSON non è caricato
const { inventory, setInventory, ready } = useInventory(entries);
```

## Componenti grafici

```tsx
import { PokemonIcon, BallIcon, ItemIcon, PokedexIcon, BallInventory } from "@/components/pokemon";
// oppure un singolo file: import { PokedexIcon } from "@/components/pokemon/PokedexIcon";

<PokemonIcon entry={entry} size="md" rarityBorder rarityBadge />
<BallIcon entry={BALLS[0]} size="sm" />
<ItemIcon entry={ITEMS[0]} size="lg" rarityBorder />
<PokedexIcon size="lg" />                    {/* statico, sensore a riposo */}
<PokedexIcon frame={2} />                    {/* statico, sensore acceso */}
<PokedexIcon animated durationMs={600} />    {/* animazione a scatti steps(1) */}
<BallInventory inventory={inventory} onToggle={id => …} onAssign={(e, d) => …} />
```

`PokedexIcon` usa l'animazione CSS `pokedex-blink` definita in `src/styles.css`: copiala insieme al
componente. Con `prefers-reduced-motion` resta fermo sul primo fotogramma.

## Nomi ufficiali

Ogni voce ha `displayNameIt` (italiano ufficiale, da mostrare nell'interfaccia) e `displayName` (inglese),
generati offline da `scripts/add-display-names.py` con i CSV di PokeAPI:

```bash
mkdir -p /tmp/poke-data && cd /tmp/poke-data
for n in pokemon_species_names pokemon pokemon_forms pokemon_form_names; do
  curl -sSfLO https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/$n.csv; done
cd - && python3 scripts/add-display-names.py /tmp/poke-data
```

Le forme senza nome PokeAPI (Deoxys, Giratina, Lycanroc, Zygarde, Minior, Tauros di Paldea…) sono definite
esplicitamente nella tabella `OVERRIDES` dello script; `display-names-report.json` elenca le forme ancora
prive di nome ufficiale (oggi nessuna) e quelle corrette a mano.

## Icone e sprite locali

| Cartella | Contenuto | Sincronizzazione |
| --- | --- | --- |
| `public/pokemon-icons/` | uno sprite per voce, nome file = `id` (es. `charizard__mega_x.png`) | dataset pokeemerald-expansion |
| `public/ball-icons/` | 38 sfere | `scripts/sync-ball-icons.sh` |
| `public/item-icons/` | strumenti evolutivi | `scripts/sync-item-icons.sh` |
| `public/pokedex-frame-1.png`, `-2.png` | icona Pokédex 32×32, 2 fotogrammi | disegnata a mano |

`PokemonIcon`, `ItemIcon` e `PokedexIcon` accettano `baseUrl` per servire gli sprite da un'altra cartella; un'immagine mancante mostra
un segnaposto "?". Gli sprite vanno resi con `image-rendering: pixelated`.

## Altri script

- `scripts/enrich-pokemon-data.py` — tipi, peso, velocità, prerequisiti evolutivi da PokeAPI.
- `scripts/add-kinship.py` — stadio evolutivo (`kinship.stage`), distinto dalla forma cosmetica (`form`).

## Licenza e marchi

Pokémon e i relativi nomi sono marchi di Nintendo / Game Freak / The Pokémon Company. Progetto amatoriale
non affiliato. Gli sprite provengono da progetti comunitari: verifica le loro licenze prima di ridistribuirli.
