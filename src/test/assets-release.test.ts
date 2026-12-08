import { describe, expect, it } from "vitest";
import { BALLS } from "@/lib/pokemon/balls";
import { ITEM_EVOLUTIONS, ITEMS } from "@/lib/pokemon/items";
import pokemonIndex from "@/lib/pokemon/pokemon-index.json";
import type { PokemonIndex } from "@/lib/pokemon/types";
import {
  RELEASE_FILE_NAMES,
  assertValidCatalogs,
  createItemsDocument,
  createManifest,
} from "../../scripts/build-assets-release";

describe("asset release catalogs", () => {
  it("keeps items, balls and item evolutions together in items.json", () => {
    const document = createItemsDocument();
    expect(document.entries).toHaveLength(ITEMS.length + BALLS.length);
    expect(document.entries.slice(0, ITEMS.length)).toEqual(ITEMS);
    expect(document.entries.slice(ITEMS.length)).toEqual(BALLS);
    expect(document.itemEvolutions).toEqual(ITEM_EVOLUTIONS);
  });

  it("accepts the current catalogs and rejects duplicate collectible ids", () => {
    const pokemon = pokemonIndex as PokemonIndex;
    const items = createItemsDocument();
    expect(() => assertValidCatalogs(pokemon, items)).not.toThrow();

    const first = ITEMS[0]!;
    const duplicated = createItemsDocument([first, first], BALLS, ITEM_EVOLUTIONS);
    expect(() => assertValidCatalogs(pokemon, duplicated)).toThrow(`duplicate collectible id "${first.id}"`);
  });
});

describe("asset release manifest", () => {
  it("publishes exactly the four planned files", () => {
    expect(RELEASE_FILE_NAMES).toEqual(["pokemon.json", "items.json", "pkmn-assets-v1.zip", "manifest.json"]);
  });

  it("uses permanent GitHub URLs and records every artifact hash and size", () => {
    const manifest = createManifest({
      release: "v1.0.0",
      repository: "maxomimoorg/pkmn",
      assets: { sha256: "a".repeat(64), sizeBytes: 2000, fileCount: 1492 },
      pokemon: { sha256: "b".repeat(64), sizeBytes: 800, entries: 1410 },
      items: { sha256: "c".repeat(64), sizeBytes: 20, entries: 80, items: 42, balls: 38 },
    });
    const base = "https://github.com/maxomimoorg/pkmn/releases/download/v1.0.0";
    expect(manifest.assets.url).toBe(`${base}/pkmn-assets-v1.zip`);
    expect(manifest.data.pokemon.url).toBe(`${base}/pokemon.json`);
    expect(manifest.data.items.url).toBe(`${base}/items.json`);
    expect(manifest.assets.sha256).toHaveLength(64);
    expect(manifest.data.pokemon.entries).toBe(1410);
    expect(manifest.data.items).toMatchObject({ entries: 80, items: 42, balls: 38 });
  });
});
