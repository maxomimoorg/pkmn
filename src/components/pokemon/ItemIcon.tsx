import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { findItem, ITEM_ICON_BASE_URL, itemIconUrl } from "@/lib/pokemon/items";
import { RARITY_LABELS } from "@/lib/pokemon/utils";
import type { ItemEntry } from "@/lib/pokemon/types";
import { usePokemonAssets } from "@/lib/pokemon/PokemonProvider";
import { RARITY_STYLES, type PokemonIconSize } from "./PokemonIcon";
import { ShadeOverlay, shadeImageClass, type ShadeLevel } from "./Shade";

const SIZES = { sm: "size-8", md: "size-16", lg: "size-24" } as const;

export interface ItemIconProps {
  /** Item id ("sun-stone"), English or Italian name. Ignored when `entry` is given. */
  item?: string;
  entry?: ItemEntry;
  size?: PokemonIconSize;
  rarityBorder?: boolean;
  rarityBadge?: boolean;
  shade?: ShadeLevel;
  glow?: boolean;
  baseUrl?: string;
  className?: string;
}

function Inner({ entry, size = "md", rarityBorder, rarityBadge, shade = "none", glow = false, baseUrl, className }: Omit<ItemIconProps, "item">) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const assets = usePokemonAssets();
  const base = baseUrl ?? assets.items ?? ITEM_ICON_BASE_URL;
  const tier = entry?.rarityTier;
  const ref = useRef<HTMLImageElement>(null);
  // SSR-rendered images can finish loading before hydration, so onLoad never fires.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete) setState(img.naturalWidth > 0 ? "ok" : "error");
  }, []);
  return (
    <span className={cn("inline-flex flex-col items-center gap-1", className)}>
      <span
        className={cn("relative grid place-items-center overflow-hidden rounded-lg bg-muted/40", SIZES[size], rarityBorder && tier && cn("ring-2", RARITY_STYLES[tier].ring), glow && "glow-active")}
        title={entry ? `${entry.displayNameIt}${tier ? ` · ${RARITY_LABELS[tier]}` : ""}` : undefined}
      >
        {entry && state === "loading" && <span className="absolute inset-1 animate-pulse rounded-md bg-muted" />}
        {!entry || state === "error" ? (
          <span className="text-muted-foreground text-lg font-bold" aria-label="Icona non disponibile">?</span>
        ) : (
          <img
            ref={ref}
            src={itemIconUrl(entry, base)}
            alt={entry.displayNameIt}
            width={30}
            height={30}
            loading="lazy"
            decoding="async"
            onLoad={() => setState("ok")}
            onError={() => setState("error")}
            className={cn("size-3/5 object-contain [image-rendering:pixelated]", shadeImageClass(shade), state !== "ok" && "opacity-0")}
          />
        )}
        {shade !== "none" && <ShadeOverlay level={shade} />}
      </span>
      {rarityBadge && tier && (
        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none", RARITY_STYLES[tier].badge)}>{RARITY_LABELS[tier]}</span>
      )}
    </span>
  );
}

export const ItemIcon = memo(function ItemIcon({ item, entry, ...rest }: ItemIconProps) {
  const e = entry ?? (item !== undefined ? findItem(item) : undefined);
  return e ? <Inner key={e.id} entry={e} {...rest} /> : <Inner {...rest} />;
});
