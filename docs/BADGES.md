# Medaglie: fonti, riproduzione e verifiche

## Sprite recuperati

68 medaglie di palestra, pixel art HGSS di **VictorV111**, dal foglio originale 1226×1202:
https://www.deviantart.com/victorv111/art/Pokemon-HG-SS-Style-Badge-Sprites-838245608

Il foglio attualmente include anche Scarlatto/Violetto: recuperato automaticamente senza login, senza watermark. L'autore autorizza l'uso delle proprie creazioni chiedendo la citazione. Pokémon e relativi disegni restano dei rispettivi titolari; questa autorizzazione non trasferisce i loro diritti.

Il foglio è conservato in `scripts/sprite-sources/victor-badges.png`. Sono estratte solo le medaglie, mai i ritratti dei personaggi. Ogni PNG è centrato su tela trasparente 30×30, senza ridimensionamento né antialiasing. Solo lo sfondo bianco connesso al bordo della cella viene rimosso; i dettagli bianchi interni restano intatti.

Distribuzione: Kanto 8, Johto 8, Hoenn 8, Sinnoh 8, Unima 10 medaglie distinte comuni a BW/B2W2 e relative esclusive, Kalos 8, Galar 10 incluse varianti Spada/Scudo, Paldea 8 di palestra. Esclusi simboli del Parco Lotta, Team Star, dominanti e medaglioni completi di Galar.

## Nomi

File inglesi con prefisso regionale, nomi visualizzati italiani verificati su:
https://wiki.pokemoncentral.it/Medaglia

Correzioni rispetto alla prima proposta: Acquitrino (Fen), Scarabeo (Insect), Volt (Bolt), Jet, Stalattite (Freeze), Arsenico (Toxic), Insetto (Bug di Kalos), Rupe (Cliff). Unima ha **10**, non 11, disegni distinti: la Medaglia Base è condivisa.

La tabella completa e i ritagli si trovano in `scripts/badge-layout.json`; l'elenco per l'anteprima è generato in `src/lib/badges.json`. Le medaglie non entrano in `ITEMS` o `items.json`. Lo script di release già include `badge-icons/` quando presente.

## Riprodurre e verificare

```sh
python3 scripts/build-badge-sprites.py
python3 scripts/test-sprites.py
bunx vitest run --maxWorkers=2
```

Serve Pillow; il generatore degli altri sprite usa anche NumPy. Il lavoro è riproducibile offline dal foglio salvato, senza nuovi download o account.

Sciroppomo è ridotto a 19×20 con nearest-neighbour, centrato su 30×30; il Cappello di Ash mantiene i pixel e il contorno originali.

## Limiti del progetto minimo

La release integrale va generata nel repository completo: qui non sono presenti `pokemon-index.json`, `pokemon-icons/`, i frame del Pokédex e la GitHub Action. Non sostituire tali file con segnaposto. Questo commit non aggiorna Mood n Task, il suo download fissato a v1.0.0, né le evoluzioni community e i segreti del catalogo Pokémon, che richiedono il confronto con i dati originali.