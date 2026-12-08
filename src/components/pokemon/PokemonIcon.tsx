import { memo, useState } from "react";
import { cn } from "@/lib/utils";
import { iconUrl, POKEMON_ICON_BASE_URL } from "@/lib/pokemon/data";
import { usePokemon } from "@/lib/pokemon/usePokemon";
import { usePokemonAssets } from "@/lib/pokemon/PokemonProvider";
import { RARITY_LABELS } from "@/lib/pokemon/utils";
import type { PokemonEntry, RarityTier } from "@/lib/pokemon/types";
import { ShadeOverlay, shadeImageClass, type ShadeLevel } from "./Shade";

const SIZES = { sm: "size-8", md: "size-16", lg: "size-24" } as const;
export type PokemonIconSize = keyof typeof SIZES;

export const RARITY_STYLES: Record<RarityTier, { ring: string; badge: string }> = {
  common: { ring: "rarity-common", badge: "rarity-common rarity-badge" },
  uncommon: { ring: "rarity-uncommon", badge: "rarity-uncommon rarity-badge" },
  rare: { ring: "rarity-rare", badge: "rarity-rare rarity-badge" },
  "ultra-rare": { ring: "rarity-ultra-rare", badge: "rarity-ultra-rare rarity-badge" },
  legendary: { ring: "rarity-legendary", badge: "rarity-legendary rarity-badge" },
  mythical: { ring: "rarity-mythical", badge: "rarity-mythical rarity-badge" },
};

export interface PokemonIconProps {
  /** Slug/id ("pikachu", "abomasnow__mega"), name, or national dex number. Ignored when `entry` is given. */
  pokemon?: string | number;
  entry?: PokemonEntry;
  size?: PokemonIconSize;
  /** Show a colored rarity ring. */
  rarityBorder?: boolean;
  /** Show a rarity label badge under the icon. */
  rarityBadge?: boolean;
  /** Optional shade veil level for unowned/inactive visuals. */
  shade?: ShadeLevel;
  /** Optional highlight glow ring when active/selected. */
  glow?: boolean;
  baseUrl?: string;
  className?: string;
}

function IconInner({ entry, size = "md", rarityBorder, rarityBadge, shade = "none", glow = false, baseUrl, className, loading }: Omit<PokemonIconProps, "pokemon"> & { loading?: boolean }) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const assets = usePokemonAssets();
  const base = baseUrl ?? assets.pokemon ?? POKEMON_ICON_BASE_URL;
  const tier = entry?.rarityTier ?? null;
  const showFallback = !entry || state === "error";
  return (
    <span className={cn("inline-flex flex-col items-center gap-1", className)}>
      <span
        className={cn(
          "relative grid place-items-center overflow-hidden rounded-lg bg-muted/40",
          SIZES[size],
          rarityBorder && tier && cn("ring-2", RARITY_STYLES[tier].ring),
          glow && "glow-active",
        )}
        title={entry ? `${entry.displayNameIt ?? entry.id}${tier ? ` · ${RARITY_LABELS[tier]}` : ""}` : undefined}
      >
        {(loading || (entry && state === "loading")) && <span className="absolute inset-1 animate-pulse rounded-md bg-muted" />}
        {showFallback && !loading ? (
          <span className="text-muted-foreground text-lg font-bold" aria-label="Icona non disponibile">?</span>
        ) : entry ? (
          <img
            src={iconUrl(entry, base)}
            alt={entry.displayNameIt ?? entry.name}
            width={32}
            height={32}
            loading="lazy"
            decoding="async"
            onLoad={() => setState("ok")}
            onError={() => setState("error")}
            className={cn("size-full object-contain [image-rendering:pixelated]", shadeImageClass(shade), state !== "ok" && "opacity-0")}
          />
        ) : null}
        {shade !== "none" && <ShadeOverlay level={shade} />}
      </span>
      {rarityBadge && tier && (
        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none", RARITY_STYLES[tier].badge)}>
          {RARITY_LABELS[tier]}
        </span>
      )}
    </span>
  );
}

function ByKey(props: PokemonIconProps & { pokemon: string | number }) {
  const found = usePokemon(props.pokemon);
  return found ? <IconInner {...props} key={found.id} entry={found} /> : <IconInner {...props} loading={found === null} />;
}

export const PokemonIcon = memo(function PokemonIcon(props: PokemonIconProps) {
  if (props.entry) return <IconInner key={props.entry.id} {...props} />;
  if (props.pokemon !== undefined) return <ByKey {...props} pokemon={props.pokemon} />;
  return <IconInner {...props} />;
});
