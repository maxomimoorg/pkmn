import { memo } from "react";
import { cn } from "@/lib/utils";
import { usePokemonAssets } from "@/lib/pokemon/PokemonProvider";

/** Local pixel-art frames in public/: frame 1 = sensor at rest, frame 2 = sensor lit / scanning. */
export const POKEDEX_FRAMES = ["/pokedex-frame-1.png", "/pokedex-frame-2.png"] as const;

const SIZES = { sm: "size-8", md: "size-16", lg: "size-24" } as const;

export interface PokedexIconProps {
  size?: keyof typeof SIZES;
  /** Cycles the two frames with a hard cut (steps(1)); respects prefers-reduced-motion. */
  animated?: boolean;
  /** Static frame shown when not animated: 1 = rest, 2 = scanning. */
  frame?: 1 | 2;
  /** Full cycle duration in ms (both frames). */
  durationMs?: number;
  /** Overrides the folder holding the frames (default: provider `assets.pokedex`, i.e. site root). */
  baseUrl?: string;
  className?: string;
  label?: string;
}

export const PokedexIcon = memo(function PokedexIcon({
  size = "md", animated = false, frame = 1, durationMs = 800, baseUrl, className, label = "Pokédex",
}: PokedexIconProps) {
  const assets = usePokemonAssets();
  const base = (baseUrl ?? assets.pokedex).replace(/\/+$/, "");
  const [f1, f2] = POKEDEX_FRAMES.map((f) => base + f);
  const img = "absolute inset-0 size-full object-contain [image-rendering:pixelated]";
  return (
    <span role="img" aria-label={label} className={cn("relative inline-block shrink-0", SIZES[size], className)}>
      <img src={animated || frame === 1 ? f1 : f2} alt="" width={32} height={32} className={img} />
      {animated && (
        <img src={f2} alt="" width={32} height={32} className={cn(img, "pokedex-blink")} style={{ animationDuration: `${durationMs}ms` }} />
      )}
    </span>
  );
});
