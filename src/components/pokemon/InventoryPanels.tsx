import { useState, type ReactElement } from 'react';
import { BALLS, ITEMS, evolutionsByItem, RARITY_LABELS, xpKey, canAssignXp, xpForGuarantee, usePokemonRules, type PlayerInventory, type DrawResult } from '@/lib/pokemon';
import { BallIcon } from './BallIcon';
import { ItemIcon } from './ItemIcon';
import { pressable, shadeLevel } from './Shade';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type AssignXp=(e:DrawResult,delta:number)=>void;
/** +1 / +10 / +100 / refund controls; a target's assigned points are spent when it is obtained. */
export function XpControl({entry,inventory,onAssign,label}:{entry:DrawResult;inventory:PlayerInventory;onAssign:AssignXp;label:string}):ReactElement{
 const rules=usePokemonRules();
 const k=inventory.xp.assigned[xpKey(entry)]??0,cap=xpForGuarantee(entry.rarityTier,rules),can=canAssignXp(entry,inventory,rules)&&inventory.xp.available>0&&k<cap;
 return <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`Punti esperienza per ${label}`} onClick={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}><span className="mr-1 text-xs tabular-nums">XP {k}/{cap}</span><Button size="sm" variant="outline" disabled={!can} onClick={()=>onAssign(entry,1)} aria-label={`Assegna 1 XP a ${label}`}>+1</Button><Button size="sm" variant="outline" disabled={!can} onClick={()=>onAssign(entry,10)} aria-label={`Assegna 10 XP a ${label}`}>+10</Button><Button size="sm" variant="outline" disabled={!can} onClick={()=>onAssign(entry,100)} aria-label={`Assegna 100 XP a ${label}`}>+100</Button><Button size="sm" variant="ghost" disabled={!k} onClick={()=>onAssign(entry,-k)} aria-label={`Rimborsa XP di ${label}`}>Rimborsa</Button></div>;
}
export function BallInventory({inventory,onToggle,onAssign}:{inventory:PlayerInventory;onToggle:(id:string)=>void;onAssign:AssignXp}):ReactElement{
 const [ownedOnly,setOwnedOnly]=useState(false);
 const balls=BALLS.filter(b=>!ownedOnly||(inventory.balls[b.id]?.qty??0)>0);
 return (
  <section className="py-6">
   <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
    <h2 className="text-xl font-semibold">Inventario sfere <span className="text-muted-foreground">· {BALLS.length}</span></h2>
    <Button variant="outline" onClick={()=>setOwnedOnly(v=>!v)} aria-pressed={ownedOnly}>{ownedOnly?'Solo possedute':'Tutte le sfere'}</Button>
   </div>
   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {balls.map(b=>{
     const row=inventory.balls[b.id];
     const qty=row?.qty??0;
     const isActive=qty>0&&row?.isActive===true;
     const level=shadeLevel({locked:qty===0,inactive:qty>0&&!isActive});
     return (
      <article
       key={b.id}
       {...pressable(()=>onToggle(b.id),isActive,qty===0)}
       aria-label={`${b.displayNameIt}: ${isActive?'attiva, clicca per disattivare':qty>0?'inattiva, clicca per attivare':'non posseduta'}`}
       className={cn(
        'gba-window flex gap-3 p-4 focus-visible:outline-3 focus-visible:outline-ring',
        qty===0?'cursor-not-allowed opacity-70':'cursor-pointer hover:bg-accent/30',
        isActive&&'border-accent glow-active',
       )}
      >
       <BallIcon entry={b} size="sm" rarityBorder={qty>0} shade={level} glow={isActive}/>
       <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
         <h3 className={cn('text-sm font-semibold',qty===0&&'text-muted-foreground')}>{b.displayNameIt}</h3>
         <div className="flex items-center gap-1.5">
          {isActive&&<Badge variant="default" className="px-1.5 py-0 text-[10px]">Attiva</Badge>}
          <span className={cn(' px-1.5 py-0.5 text-xs tabular-nums',qty===0?'bg-muted text-muted-foreground':'font-medium')}>×{qty}</span>
         </div>
        </div>
        <p className="text-xs text-muted-foreground">{RARITY_LABELS[b.rarityTier]} · {b.dropRatePercent.toFixed(2)}%</p>
        <p className="mt-2 text-xs leading-relaxed">{b.affinity}</p>
        <p className="mt-2 text-[11px] text-muted-foreground">{isActive?'Clicca per disattivare':qty>0?'Clicca per attivare':'Non posseduta'}</p>
        <div className="mt-2"><XpControl entry={b} inventory={inventory} onAssign={onAssign} label={b.displayNameIt}/></div>
       </div>
      </article>
     );
    })}
   </div>
   {!balls.length&&<p className="py-8 text-muted-foreground">Nessuna sfera posseduta.</p>}
  </section>
 );
}
export function EvolutionInventory({inventory,onAssign,onToggleCartridge}:{inventory:PlayerInventory;onAssign:AssignXp;onToggleCartridge?:(id:string)=>void}):ReactElement{
 const cartridges=ITEMS.filter(i=>i.category==='cartridge');
 const otherItems=ITEMS.filter(i=>i.category!=='cartridge');
 return (
  <div className="space-y-8 py-6">
   <section aria-label="Cartucce Regionali">
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
     <h2 className="text-xl font-semibold">Cartucce Regionali <span className="text-muted-foreground">· {cartridges.length}</span></h2>
     <p className="text-xs text-muted-foreground">Solo una cartuccia può essere inserita alla volta. Clicca per inserire o espellere.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
     {cartridges.map(item=>{
      const qty=inventory.items[item.id]??0;
      const isInserted=qty>0&&inventory.activeCartridge===item.id;
      const level=shadeLevel({locked:qty===0,inactive:qty>0&&!isInserted});
      return (
       <article
        key={item.id}
        {...pressable(()=>onToggleCartridge?.(item.id),isInserted,qty===0)}
        aria-label={`${item.displayNameIt}: ${isInserted?'inserita, clicca per espellere':qty>0?'posseduta, clicca per inserire':'non posseduta'}`}
        className={cn(
         ' gba-window p-4 focus-visible:outline-3 focus-visible:outline-ring',
         qty===0?'cursor-not-allowed opacity-70':'cursor-pointer hover:bg-accent/30',
         isInserted&&'border-accent glow-active',
        )}
       >
        <div className="flex items-center gap-3">
         <ItemIcon entry={item} size="sm" rarityBorder={qty>0} shade={level} glow={isInserted}/>
         <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
           <h3 className={cn('text-sm font-semibold',qty===0&&'text-muted-foreground')}>{item.displayNameIt}</h3>
           {isInserted&&<Badge variant="default" className="px-1.5 py-0 text-[10px]">Inserita</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">{RARITY_LABELS[item.rarityTier]} · Gen {item.generation} · {item.dropRatePercent.toFixed(2)}%</p>
         </div>
         <span className={cn(' px-1.5 py-0.5 text-xs tabular-nums',qty===0?'bg-muted text-muted-foreground':'font-medium')}>×{qty}</span>
        </div>
        {item.descriptionIt&&<p className="mt-2 text-xs text-muted-foreground">{item.descriptionIt}</p>}
        <div className="mt-3"><XpControl entry={item} inventory={inventory} onAssign={onAssign} label={item.displayNameIt}/></div>
       </article>
      );
     })}
    </div>
   </section>
   <section aria-label="Strumenti evolutivi e chiave">
    <h2 className="mb-4 text-xl font-semibold">Strumenti evolutivi e chiave <span className="text-muted-foreground">· {otherItems.length}</span></h2>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
     {otherItems.map(item=>{
      const qty=inventory.items[item.id]??0;
      const level=shadeLevel({dimmed:qty===0});
      const evos=evolutionsByItem(item.id);
      return (
       <article key={item.id} className={cn('gba-window p-4',qty===0&&'opacity-70')}>
        <div className="flex items-center gap-3">
         <ItemIcon entry={item} size="sm" rarityBorder={qty>0} shade={level}/>
         <div className="min-w-0 flex-1">
          <h3 className={cn('text-sm font-semibold',qty===0&&'text-muted-foreground')}>{item.displayNameIt}</h3>
          <p className="text-xs text-muted-foreground">{RARITY_LABELS[item.rarityTier]} · {item.dropRatePercent.toFixed(2)}%</p>
         </div>
         <span className={cn(' px-1.5 py-0.5 text-xs tabular-nums',qty===0?'bg-muted text-muted-foreground':'font-medium')}>×{qty}</span>
        </div>
        {item.descriptionIt&&<p className="mt-2 text-xs text-muted-foreground">{item.descriptionIt}</p>}
        {evos.length>0&&<ul className="mt-3 space-y-1 text-xs text-muted-foreground">{evos.map(e=><li key={e.from+e.to} className="break-words">{e.from} → <span className={qty>0?'text-foreground':''}>{e.to}</span></li>)}</ul>}
        <div className="mt-3"><XpControl entry={item} inventory={inventory} onAssign={onAssign} label={item.displayNameIt}/></div>
       </article>
      );
     })}
    </div>
   </section>
  </div>
 );
}
