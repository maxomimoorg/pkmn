import { memo, useState } from "react";
import { cn } from "@/lib/utils";
import { iconUrl, POKEMON_ICON_BASE_URL } from "@/lib/pokemon/data";
import { usePokemon } from "@/lib/pokemon/usePokemon";
import { RARITY_LABELS } from "@/lib/pokemon/utils";
import type { PokemonEntry, RarityTier } from "@/lib/pokemon/types";

const SIZES = { sm: "size-8", md: "size-16", lg: "size-24" } as const;
export type PokemonIconSize = keyof typeof SIZES;

export const RARITY_STYLES: Record<RarityTier, { ring: string; badge: string }> = {
  common: { ring: "ring-zinc-300", badge: "bg-zinc-200 text-zinc-800" },
  uncommon: { ring: "ring-emerald-400", badge: "bg-emerald-500 text-white" },
  rare: { ring: "ring-sky-500", badge: "bg-sky-600 text-white" },
  "ultra-rare": { ring: "ring-violet-500", badge: "bg-violet-600 text-white" },
  legendary: { ring: "ring-amber-400", badge: "bg-amber-400 text-amber-950" },
  mythical: { ring: "ring-pink-500", badge: "bg-linear-to-r from-pink-500 to-fuchsia-600 text-white" },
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
  baseUrl?: string;
  className?: string;
}

function IconInner({ entry, size = "md", rarityBorder, rarityBadge, baseUrl = POKEMON_ICON_BASE_URL, className, loading }: Omit<PokemonIconProps, "pokemon"> & { loading?: boolean }) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const tier = entry?.rarityTier ?? null;
  const showFallback = !entry || state === "error";
  return (
    <span className={cn("inline-flex flex-col items-center gap-1", className)}>
      <span
        className={cn(
          "relative grid place-items-center rounded-lg bg-muted/40",
          SIZES[size],
          rarityBorder && tier && cn("ring-2", RARITY_STYLES[tier].ring),
        )}
        title={entry ? `${entry.displayNameIt ?? entry.id}${tier ? ` · ${RARITY_LABELS[tier]}` : ""}` : undefined}
      >
        {(loading || (entry && state === "loading")) && <span className="absolute inset-1 animate-pulse rounded-md bg-muted" />}
        {showFallback && !loading ? (
          <span className="text-muted-foreground text-lg font-bold" aria-label="Icona non disponibile">?</span>
        ) : entry ? (
          <img
            src={iconUrl(entry, baseUrl)}
            alt={entry.displayNameIt ?? entry.name}
            width={32}
            height={32}
            loading="lazy"
            decoding="async"
            onLoad={() => setState("ok")}
            onError={() => setState("error")}
            className={cn("size-full object-contain [image-rendering:pixelated]", state !== "ok" && "opacity-0")}
          />
        ) : null}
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
