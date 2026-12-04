import { memo, useState } from 'react';
import { ballIconUrl } from '@/lib/pokemon/balls';
import type { BallEntry } from '@/lib/pokemon/types';
import { RARITY_STYLES, type PokemonIconSize } from './PokemonIcon';
import { RARITY_LABELS } from '@/lib/pokemon/utils';
import { cn } from '@/lib/utils';
const SIZES={sm:'size-8',md:'size-16',lg:'size-24'};
export const BallIcon=memo(function BallIcon({entry,size='md',rarityBorder=false,rarityBadge=false}:{entry:BallEntry;size?:PokemonIconSize;rarityBorder?:boolean;rarityBadge?:boolean}){
 const [failed,setFailed]=useState(false);
 return <span className="inline-flex flex-col items-center gap-1"><span title={entry.displayNameIt} className={cn('grid place-items-center rounded-lg bg-muted/40',SIZES[size],rarityBorder&&`ring-2 ${RARITY_STYLES[entry.rarityTier].ring}`)}>{failed?<span aria-label="Icona non disponibile">?</span>:<img src={ballIconUrl(entry)} alt={entry.displayNameIt} width={30} height={30} className="size-3/5 object-contain [image-rendering:pixelated]" onError={()=>setFailed(true)} />}</span>{rarityBadge&&<span className={cn('rounded px-2 py-1 text-[10px]',RARITY_STYLES[entry.rarityTier].badge)}>{RARITY_LABELS[entry.rarityTier]}</span>}</span>;
});
