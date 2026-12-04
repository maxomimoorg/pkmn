<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
- Pokémon module lives in src/lib/pokemon (+ src/components/pokemon/), icons in public/pokemon-icons; index JSON is dynamic-imported so it stays out of the main bundle.
- Rarity tiers/drop rates for Pokémon are precomputed offline into pokemon-index.json; don't recompute at runtime.
- Evolution items live in src/lib/pokemon/items.ts (small, static) with sprites in public/item-icons synced by scripts/sync-item-icons.sh; item tier shares mirror the Pokémon common…ultra-rare shares renormalized to 100.
- `form` is the cosmetic variant only; evolutionary stage is always `kinship.stage` (scripts/add-kinship.py).
- Enrich Pokémon stats offline with scripts/enrich-pokemon-data.py; record canonical-stat fallbacks explicitly so missing variant data is never silently invented.
- Keep the full core-series ball catalog and local sprites in balls.ts/public/ball-icons; affinities are custom collection-game rules, not battle catch probabilities.
- Use drawWithInventory for player draws: gate first, combine affinities in log-space, then apply consumption per slot against the updated inventory. Keep getRandomDraw as a stateless backward-compatible utility.
- Persist the standalone player's inventory with a versioned, validated browser-local save after hydration; no hosted service is required for this offline module.
- Mixed player draws allocate 80% to Pokémon, 10% to evolution items and 10% to balls; legacy stateless mixed draws retain 80/20 compatibility.

- Ball affinities must stay selective (never a uniform multiplier on the whole pool): with no-duplicates, uniform boosts cancel out after normalisation.
- XP-boosted chance is P = K + (1 − K) × Ppool with K = XP/100 × M(tier): M decreases linearly over RARITY_TIERS so only common reaches 100% at 100 XP; shown unrounded so the UI matches the roll.
- src/lib/pokemon/index.ts is headless only (no components); visual components are exported from src/components/pokemon/index.ts, so the engine can be reused without React UI.
- Always show `displayNameIt` in the UI; names come from scripts/add-display-names.py, with forms PokeAPI leaves unnamed listed explicitly in its OVERRIDES table (never guessed by the fallback).
- PokedexIcon frames are local files public/pokedex-frame-{1,2}.png, animated with the CSS `pokedex-blink` keyframes (steps(1)) in styles.css.
