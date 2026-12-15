# Release degli asset PKMN

Questa distribuzione contiene soltanto dati e immagini. Non contiene il plug-in, React o altro codice da installare in Mood n Task.

## Pubblicare una release

1. Invia il codice al repository GitHub.
2. Su GitHub apri **Releases → Create a new release** e crea un tag come `v1.0.0`.
3. Pubblica la release. La GitHub Action esegue i test, crea i pacchetti e allega automaticamente questi quattro file:
   - `pokemon.json`
   - `items.json`
   - `pkmn-assets-v1.zip`
   - `manifest.json`

Non servono chiavi, secret o impostazioni aggiuntive. Attendi che la Action sia completata prima di usare i file in Mood n Task.

Per ripetere l'upload su una release esistente, apri **Actions → Release PKMN assets → Run workflow** e indica il tag della release.

## Contenuto dei dati

### `pokemon.json`

```ts
{
  schemaVersion: 1;
  source: string;
  tierSharesPercent: Record<string, number>;
  entries: PokemonEntry[];
}
```

Ogni elemento di `entries` conserva tutte le informazioni del catalogo originale: identificativo, nomi inglese e italiano, forma, numero Pokédex, generazione, file dell'icona, catch rate, statistiche, tipi, peso, velocità, linea evolutiva, rarità, probabilità di estrazione e flag starter.

Il campo `file` è il nome del file dentro `pokemon-icons/`. Per esempio, `bulbasaur.png` diventa `pokemon-icons/bulbasaur.png` dopo aver estratto lo ZIP.

### `items.json`

```ts
{
  schemaVersion: 1;
  tierSharesPercent: Partial<Record<string, number>>;
  entries: Array<ItemEntry | BallEntry>;
  itemEvolutions: Array<{ from: string; item: string; to: string }>;
}
```

`entries` contiene sia gli strumenti e le cartucce (`kind: "item"`) sia tutte le Ball (`kind: "ball"`). Ogni collezionabile include identificativo, nomi, categoria, icona, rarità e probabilità. Gli strumenti possono includere descrizione italiana, generazione e regione; le Ball includono la loro affinità d'uso.

`itemEvolutions` collega gli strumenti alle evoluzioni tramite gli identificativi Pokémon presenti in `pokemon.json`.

Le icone degli strumenti sono in `item-icons/`; quelle delle Ball sono in `ball-icons/`.

## Contenuto dello ZIP

`pkmn-assets-v1.zip` conserva questa struttura alla propria radice:

```text
pokemon-icons/
ball-icons/
item-icons/
ui-icons/        (icone dell'interfaccia, senza voci nei JSON: per esempio x.png)
badge-icons/     (medaglie di palestra, senza voci nei JSON; presente solo quando ci sono i file)
pokedex-frame-1.png
pokedex-frame-2.png
```

La versione `v1` identifica il contenuto grafico, indipendentemente dalla versione della release. Se le immagini non cambiano, Mood n Task può riutilizzare lo ZIP già scaricato anche quando cambiano i JSON.

## Leggere il manifest

Il `manifest.json` contiene:

- `release`: tag della release, per esempio `v1.0.0`;
- `assets`: versione, URL, SHA-256, dimensione e numero di file dello ZIP;
- `data.pokemon`: URL, SHA-256, dimensione e numero di voci di `pokemon.json`;
- `data.items`: URL, SHA-256, dimensione e conteggi di `items.json`.

Gli URL sono assoluti e puntano ai file allegati alla stessa release GitHub. Un'app può scaricare prima il manifest, confrontare `assets.version` con la copia locale e scaricare lo ZIP soltanto quando necessario. Dopo ogni download può verificare che lo SHA-256 del file ricevuto corrisponda a quello dichiarato.

## Creare i file in locale

Con Bun installato:

```sh
bun install --frozen-lockfile
bun run test
bun run build:assets-release
```

I quattro file vengono creati in `dist/assets-release/`, cartella ignorata da Git. La compilazione fallisce se un identificativo è duplicato, un nome icona non è valido o un'icona referenziata dai JSON non esiste.

Per provare un tag o un repository diverso:

```sh
RELEASE_TAG=v1.0.0 GITHUB_REPOSITORY=maxomimoorg/pkmn bun run build:assets-release
```
