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

## Pokémon module architecture
- Keep injectable defaults and presets in `src/lib/pokemon/config.ts`; resolve nested overrides at engine boundaries so existing callers retain classic rules.
- Use `PokemonProvider` above the game and `usePokemonRules` for UI probabilities, XP controls and save decoding so displayed rules match draws.
- Preserve versioned local inventory storage and validate XP against the active rules on reload; fractional XP is valid because multipliers can be fractional.
- Keep onboarding and inventory presentations in `src/components/pokemon`; implement grants, consumption and cartridge exclusivity in the headless engine so rules remain independently testable.
- GBA look: frames use `.gba-window` (unlayered, so it beats utilities); `.gba-btn`/`.gba-field` live in `@layer components` so variant utilities can override them; the ▶ cursor is CSS on `[role=radio][aria-checked=true]`, active tabs and `.gba-cursor`. Why: one source of truth for the retro skin across both themes.
- Plugin seams: persistence goes through `InventoryStorageAdapter` (`storage.ts`, localStorage fallback); asset base URLs through `PokemonProvider assets` (`assets.ts`) with per-component `baseUrl` override; external rewards through pure `applyRewards` (`rewards.ts`). Why: hosts integrate without touching internal data shapes.
