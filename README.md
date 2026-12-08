# PKMN

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Release asset per Mood n Task

La distribuzione pubblica contiene solo dati e immagini, senza il codice del plug-in:

- `pokemon.json`: catalogo completo dei Pokémon e delle forme;
- `items.json`: strumenti, cartucce, Ball ed evoluzioni tramite strumento;
- `pkmn-assets-v1.zip`: tutte le icone e i frame Pokédex;
- `manifest.json`: URL, dimensioni, conteggi e hash SHA-256.

Per pubblicare, crea una release GitHub con un tag come `v1.0.0`: la Action esegue test e build, poi allega automaticamente i quattro file. Per provare in locale:

```sh
bun install --frozen-lockfile
bun run build:assets-release
```

I file sono generati in `dist/assets-release/`. La struttura dei dati e le istruzioni complete sono in [docs/ASSETS_RELEASE.md](docs/ASSETS_RELEASE.md).
