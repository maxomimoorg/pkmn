#!/usr/bin/env bun
/**
 * Creates the four PKMN release artifacts in dist/assets-release/:
 * pokemon.json, items.json, pkmn-assets-v1.zip and manifest.json.
 *
 * Run with: bun run build:assets-release
 * CI provides GITHUB_REPOSITORY and RELEASE_TAG so manifest URLs are absolute.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";
import { zipSync, type Zippable } from "fflate";
import { BALLS } from "../src/lib/pokemon/balls";
import { ITEM_EVOLUTIONS, ITEM_TIER_SHARES_PERCENT, ITEMS } from "../src/lib/pokemon/items";
import type { BallEntry, ItemEntry, ItemEvolution, PokemonIndex, RarityTier } from "../src/lib/pokemon/types";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist", "assets-release");
const MTIME = new Date("2000-01-01T00:00:00Z");

export const ASSETS_VERSION = "v1";
export const RELEASE_FILE_NAMES = ["pokemon.json", "items.json", "pkmn-assets-v1.zip", "manifest.json"] as const;

export interface ItemsDocument {
  schemaVersion: 1;
  tierSharesPercent: Partial<Record<RarityTier, number>>;
  entries: Array<ItemEntry | BallEntry>;
  itemEvolutions: ItemEvolution[];
}

export function createItemsDocument(
  items: ItemEntry[] = ITEMS,
  balls: BallEntry[] = BALLS,
  itemEvolutions: ItemEvolution[] = ITEM_EVOLUTIONS,
): ItemsDocument {
  return {
    schemaVersion: 1,
    tierSharesPercent: ITEM_TIER_SHARES_PERCENT,
    entries: [...items, ...balls],
    itemEvolutions,
  };
}

function assertUniqueIds(label: string, entries: Array<{ id: string }>) {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!entry.id) throw new Error(`${label}: missing collectible id`);
    if (seen.has(entry.id)) throw new Error(`${label}: duplicate collectible id "${entry.id}"`);
    seen.add(entry.id);
  }
}

export function assertValidCatalogs(pokemon: PokemonIndex, items: ItemsDocument) {
  if (pokemon.entries.length === 0) throw new Error("pokemon.json: the catalog is empty");
  if (items.entries.length === 0) throw new Error("items.json: the catalog is empty");
  assertUniqueIds("pokemon.json", pokemon.entries);
  assertUniqueIds("items.json", items.entries);

  for (const entry of [...pokemon.entries, ...items.entries]) {
    if (basename(entry.file) !== entry.file || !entry.file.endsWith(".png")) {
      throw new Error(`${entry.id}: invalid icon file name "${entry.file}"`);
    }
  }
}

async function collectDirectory(directory: string, publicRoot: string, archive: Zippable) {
  const children = await readdir(directory, { withFileTypes: true });
  children.sort((a, b) => a.name.localeCompare(b.name));
  for (const child of children) {
    const path = join(directory, child.name);
    if (child.isDirectory()) {
      await collectDirectory(path, publicRoot, archive);
    } else if (child.isFile()) {
      const archivePath = relative(publicRoot, path).split("\\").join("/");
      archive[archivePath] = [await readFile(path), { level: 0, mtime: MTIME }];
    }
  }
}

async function buildAssetsArchive(pokemon: PokemonIndex, items: ItemsDocument) {
  const publicRoot = join(ROOT, "public");
  const archive: Zippable = {};
  for (const directory of ["pokemon-icons", "ball-icons", "item-icons"]) {
    await collectDirectory(join(publicRoot, directory), publicRoot, archive);
  }
  // Graphics-only folders with no catalog entries (UI icons, gym badges): packed when present.
  for (const directory of ["ui-icons", "badge-icons"]) {
    if (existsSync(join(publicRoot, directory))) {
      await collectDirectory(join(publicRoot, directory), publicRoot, archive);
    }
  }
  for (const frame of ["pokedex-frame-1.png", "pokedex-frame-2.png"]) {
    archive[frame] = [await readFile(join(publicRoot, frame)), { level: 0, mtime: MTIME }];
  }

  const available = new Set(Object.keys(archive));
  const references = [
    ...pokemon.entries.map((entry) => `pokemon-icons/${entry.file}`),
    ...items.entries.map((entry) => `${entry.kind === "ball" ? "ball-icons" : "item-icons"}/${entry.file}`),
  ];
  const missing = references.filter((path) => !available.has(path));
  if (missing.length > 0) throw new Error(`Missing icons referenced by the catalogs:\n${missing.join("\n")}`);

  return { bytes: Buffer.from(zipSync(archive)), fileCount: available.size };
}

interface ArtifactInfo {
  sha256: string;
  sizeBytes: number;
}

export function createManifest(input: {
  release: string;
  repository: string;
  assets: ArtifactInfo & { fileCount: number };
  pokemon: ArtifactInfo & { entries: number };
  items: ArtifactInfo & { entries: number; items: number; balls: number };
}) {
  const baseUrl = `https://github.com/${input.repository}/releases/download/${input.release}`;
  return {
    schemaVersion: 1,
    name: "pkmn",
    release: input.release,
    assets: {
      version: ASSETS_VERSION,
      url: `${baseUrl}/pkmn-assets-${ASSETS_VERSION}.zip`,
      ...input.assets,
    },
    data: {
      pokemon: { url: `${baseUrl}/pokemon.json`, ...input.pokemon },
      items: { url: `${baseUrl}/items.json`, ...input.items },
    },
  };
}

const artifactInfo = (bytes: Buffer): ArtifactInfo => ({
  sha256: createHash("sha256").update(bytes).digest("hex"),
  sizeBytes: bytes.byteLength,
});

export async function main() {
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")) as { version: string };
  const release = process.env["RELEASE_TAG"]?.trim() || `v${pkg.version}`;
  const repository = process.env["GITHUB_REPOSITORY"]?.trim() || "maxomimoorg/pkmn";
  const pokemon = JSON.parse(await readFile(join(ROOT, "src/lib/pokemon/pokemon-index.json"), "utf8")) as PokemonIndex;
  const items = createItemsDocument();
  assertValidCatalogs(pokemon, items);

  const pokemonJson = Buffer.from(`${JSON.stringify({ schemaVersion: 1, ...pokemon })}\n`);
  const itemsJson = Buffer.from(`${JSON.stringify(items)}\n`);
  const assets = await buildAssetsArchive(pokemon, items);
  const manifest = createManifest({
    release,
    repository,
    assets: { ...artifactInfo(assets.bytes), fileCount: assets.fileCount },
    pokemon: { ...artifactInfo(pokemonJson), entries: pokemon.entries.length },
    items: {
      ...artifactInfo(itemsJson),
      entries: items.entries.length,
      items: ITEMS.length,
      balls: BALLS.length,
    },
  });
  const manifestJson = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await Promise.all([
    writeFile(join(OUT, "pokemon.json"), pokemonJson),
    writeFile(join(OUT, "items.json"), itemsJson),
    writeFile(join(OUT, `pkmn-assets-${ASSETS_VERSION}.zip`), assets.bytes),
    writeFile(join(OUT, "manifest.json"), manifestJson),
  ]);

  const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  console.log(`PKMN ${release}: release assets ready in ${relative(ROOT, OUT)}/`);
  console.log(`- pokemon.json: ${pokemon.entries.length} entries, ${mb(pokemonJson.byteLength)}`);
  console.log(`- items.json: ${ITEMS.length} items + ${BALLS.length} balls, ${mb(itemsJson.byteLength)}`);
  console.log(`- pkmn-assets-${ASSETS_VERSION}.zip: ${assets.fileCount} files, ${mb(assets.bytes.byteLength)}`);
  console.log("- manifest.json: absolute release URLs and SHA-256 hashes");
  return manifest;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
