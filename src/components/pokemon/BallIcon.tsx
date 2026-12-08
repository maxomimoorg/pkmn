import { memo, useState } from 'react';
import { ballIconUrl } from '@/lib/pokemon/balls';
import { usePokemonAssets } from '@/lib/pokemon/PokemonProvider';
import type { BallEntry } from '@/lib/pokemon/types';
import { RARITY_STYLES, type PokemonIconSize } from './PokemonIcon';
import { RARITY_LABELS } from '@/lib/pokemon/utils';
import { cn } from '@/lib/utils';
import { ShadeOverlay, shadeImageClass, type ShadeLevel } from './Shade';
const SIZES={sm:'size-8',md:'size-16',lg:'size-24'};
export const BallIcon=memo(function BallIcon({entry,size='md',rarityBorder=false,rarityBadge=false,shade='none',glow=false,baseUrl}:{entry:BallEntry;baseUrl?:string;size?:PokemonIconSize;rarityBorder?:boolean;rarityBadge?:boolean;shade?:ShadeLevel;glow?:boolean}){
 const [failed,setFailed]=useState(false);
 const assets=usePokemonAssets();const base=baseUrl??assets.balls;
 return <span className="inline-flex flex-col items-center gap-1"><span title={entry.displayNameIt} className={cn('relative grid place-items-center overflow-hidden rounded-lg bg-muted/40',SIZES[size],rarityBorder&&`ring-2 ${RARITY_STYLES[entry.rarityTier].ring}`,glow&&'glow-active')}>{failed?<span aria-label="Icona non disponibile">?</span>:<img src={ballIconUrl(entry,base)} alt={entry.displayNameIt} width={30} height={30} className={cn('size-3/5 object-contain [image-rendering:pixelated]',shadeImageClass(shade))} onError={()=>setFailed(true)} />}{shade!=='none'&&<ShadeOverlay level={shade}/>}</span>{rarityBadge&&<span className={cn('rounded px-2 py-1 text-[10px]',RARITY_STYLES[entry.rarityTier].badge)}>{RARITY_LABELS[entry.rarityTier]}</span>}</span>;
});
