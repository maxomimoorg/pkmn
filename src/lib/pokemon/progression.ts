import { RARITY_TIERS } from './types';
import type { RarityTier, BallEntry, DrawMode, DrawResult, GameRulesConfig, GameRulesOverride, PlayerInventory, PokemonEntry, PokemonFilterOptions } from './types';
import { BALLS, PARK_BALL_XP_MULTIPLIER, collectionMeanRank, getAffinityMultiplier, isBallEntry } from './balls';
import { CARTRIDGE_IDS, ITEMS, PROFS_LETTER_ID, REGIONS, cartridgeIdFor, requiredItemFor, type RegionId } from './items';
import { filterPokemon, getRandomItemByRarity, isItemEntry } from './utils';
import { resolveGameRules } from './config';

export function emptyInventory(): PlayerInventory { return {balls:{},items:{},collection:[],pokemonDraws:0,activeCartridge:null,xp:{available:0,assigned:{},totalEarned:0}}; }
export function requiredEvolutionItem(p: PokemonEntry): string | undefined {
 const regional:Record<string,string>={vulpix__alola:'',ninetales__alola:'ice-stone',sandslash__alola:'ice-stone',raichu__alola:'thunder-stone',exeggutor__alola:'leaf-stone',lilligant__hisui:'sun-stone',electrode__hisui:'leaf-stone',sneasler:'razor-claw'};
 if(p.id in regional)return regional[p.id]||undefined;
 // Cosmetic/Mega forms are not an item evolution; a canonical species must already be owned.
 if(p.kinship?.isAlternativeForm)return undefined;
 return requiredItemFor(p.id)?.item;
}
export function cartridgeForGeneration(generation:number|null):string|undefined{
 const region=REGIONS.find(r=>r.generation===generation);return region?cartridgeIdFor(region.id):undefined;
}
/** Generation unlocked by the inserted cartridge, or null when no cartridge is inserted. */
export function activeCartridgeGeneration(inventory:PlayerInventory):number|null{
 const id=inventory.activeCartridge;if(id===null||(inventory.items[id]??0)<1)return null;
 return ITEMS.find(i=>i.id===id)?.generation??null;
}
/** Owned and inactive → becomes the only inserted cartridge; already inserted → ejected (none active). */
export function toggleCartridge(inventory:PlayerInventory,cartridgeId:string):PlayerInventory{
 if(!CARTRIDGE_IDS.includes(cartridgeId)||(inventory.items[cartridgeId]??0)<1)return inventory;
 return {...inventory,activeCartridge:inventory.activeCartridge===cartridgeId?null:cartridgeId};
}
/** First-run onboarding: grants the chosen starter, the region's cartridge (inserted) and spends the initial Letter. */
export function startAdventure(inventory:PlayerInventory,region:RegionId,starterId:string):PlayerInventory{
 const r=REGIONS.find(x=>x.id===region);
 if(!r||inventory.collection.length>0||!(r.starters as readonly string[]).includes(starterId))return inventory;
 const cartridge=cartridgeIdFor(region);
 return {...inventory,collection:[starterId],activeCartridge:cartridge,items:{...inventory.items,[cartridge]:Math.max(1,inventory.items[cartridge]??0),[PROFS_LETTER_ID]:0}};
}
export function missingRequirements(p: PokemonEntry, inventory: PlayerInventory, customRules?: Partial<GameRulesConfig> | GameRulesOverride): string[] {
 return requirementsFor(p,inventory,resolveGameRules(customRules));
}
function requirementsFor(p:PokemonEntry,inventory:PlayerInventory,rules:GameRulesConfig):string[]{
 if(!p.kinship || p.rarityTier===null)return ['non-pokemon'];
 const owned=new Set(inventory.collection), missing=new Set<string>(), k=p.kinship;
 const skipAltBase=!rules.starterRules.alternativeFormsNeedBase && k.isAlternativeForm;
 if(!skipAltBase){
  if(k.isAlternativeForm && k.parallelTo!==p.id && !owned.has(k.parallelTo))missing.add(k.parallelTo);
  if(k.stage!=='base' && p.baseLineId!==p.id && !owned.has(p.baseLineId))missing.add(p.baseLineId);
  if((k.stage==='fase1'||k.stage==='fase2') && p.evolvesFromId && !owned.has(p.evolvesFromId))missing.add(p.evolvesFromId);
 }
 const item=requiredEvolutionItem(p);
 if(item && (inventory.items[item]??0)<1)missing.add(item);
 // Only base starters need the Letter; their alternative forms need the owned base form instead.
 if(rules.starterRules.requireProfsLetter && p.isStarter && (inventory.items[PROFS_LETTER_ID]??0)<1)missing.add(PROFS_LETTER_ID);
 if(rules.cartridgeRequirement.enabled){
  const cartridge=cartridgeForGeneration(p.generation);
  if(cartridge && activeCartridgeGeneration(inventory)!==p.generation)missing.add(cartridge);
 }
 return [...missing];
}
export interface WeightedCandidate { entry: PokemonEntry; weight: number; probabilityPercent: number; effectiveBalls: string[]; }
function isRulesObject(v: PokemonFilterOptions | Partial<GameRulesConfig> | GameRulesOverride | undefined): v is Partial<GameRulesConfig> | GameRulesOverride {
 return !!v && typeof v==='object' && ('mixedSplit' in v || 'cartridgeRequirement' in v || 'starterRules' in v || 'progression' in v);
}
/** Log-space prevents overflow when many active affinities stack; original weights remain immutable. */
export function getDynamicPool(
 entries: PokemonEntry[],
 inventory: PlayerInventory,
 filterOrRules: PokemonFilterOptions | Partial<GameRulesConfig> | GameRulesOverride = {},
 customRules?: Partial<GameRulesConfig> | GameRulesOverride,
): WeightedCandidate[] {
 const filter: PokemonFilterOptions = isRulesObject(filterOrRules) ? {} : filterOrRules;
 const rules = resolveGameRules(isRulesObject(filterOrRules) ? filterOrRules : customRules);
 const mean=collectionMeanRank(entries,inventory);
 const active=BALLS.filter(b=>{const v=inventory.balls[b.id];return v?.isActive && v.qty>0;});
 const byId=new Map(entries.map(e=>[e.id,e])),owned=new Set(inventory.collection);
 // Already-owned Pokémon have a 0% rate: they never re-enter the pool.
 const pool=filterPokemon(entries,filter).filter(p=>p.dropRatePercent>0 && !owned.has(p.id) && requirementsFor(p,inventory,rules).length===0).map(entry=>{
  let log=Math.log(entry.dropRatePercent);const effectiveBalls:string[]=[];
  for(const b of active){const m=getAffinityMultiplier(b,entry,inventory,mean,byId);log+=Math.log(m);if(m>1)effectiveBalls.push(b.id);}
  return {entry,log,effectiveBalls};
 });
 const max=pool.reduce((m,p)=>Math.max(m,p.log),-Infinity);
 const total=pool.reduce((s,p)=>s+Math.exp(p.log-max),0);
 return pool.map(p=>({entry:p.entry,weight:Math.exp(p.log-max),probabilityPercent:Math.exp(p.log-max)/total*100,effectiveBalls:p.effectiveBalls}));
}
function pick<T>(pool:T[], weight:(p:T)=>number, rng:()=>number):T|undefined{
 const total=pool.reduce((s,p)=>s+weight(p),0);if(!pool.length||total<=0)return undefined;
 let r=rng()*total;for(const p of pool){r-=weight(p);if(r<0)return p;}return pool.at(-1);
}
export interface DrawReceipt { result: DrawResult; consumedBalls:string[]; consumedItem?:string; earnedXp:number; xpTargetHit?:boolean; consumedXp?:number; }
export interface SessionDraw { inventory:PlayerInventory; receipts:DrawReceipt[]; }
/** 1 XP for common, +1 per higher rarity tier. */
export function xpForResult(e:DrawResult):number{const i=e.rarityTier?RARITY_TIERS.indexOf(e.rarityTier):0;return Math.max(0,i)+1;}
export const xpKey=(e:DrawResult)=>`${isBallEntry(e)?'ball':isItemEntry(e)?'item':'pokemon'}:${e.id}`;
export const XP_PER_RARITY_STEP=100;
/** XP needed for a guaranteed roll: common 100, then +100 for each higher rarity tier. */
export function xpForGuarantee(tier:RarityTier|null|undefined, customRules?:Partial<GameRulesConfig>|GameRulesOverride):number{
 const rules=resolveGameRules(customRules);
 const override=tier?rules.progression.guaranteeThresholds?.[tier]:undefined;
 if(typeof override==='number'&&override>0)return override;
 const index=tier?RARITY_TIERS.indexOf(tier):0;
 return XP_PER_RARITY_STEP*(Math.max(0,index)+1);
}
export const MAX_XP_PER_TARGET=xpForGuarantee('mythical');
/** Pokémon targets must be obtainable (not owned, requirements met); items and balls always are. */
export function canAssignXp(e:DrawResult,inventory:PlayerInventory,customRules?:Partial<GameRulesConfig>|GameRulesOverride):boolean{
 if(isBallEntry(e)||isItemEntry(e))return true;
 return e.dropRatePercent>0&&!inventory.collection.includes(e.id)&&missingRequirements(e,inventory,customRules).length===0;
}
/** delta>0 assigns, delta<0 refunds unspent points; clamped to available points and the target's rarity cap. */
export function assignXp(inventory:PlayerInventory,e:DrawResult,delta:number,customRules?:Partial<GameRulesConfig>|GameRulesOverride):PlayerInventory{
 const key=xpKey(e),cur=inventory.xp.assigned[key]??0;
 if(delta>0&&!canAssignXp(e,inventory,customRules))return inventory;
 const next=Math.max(0,Math.min(xpForGuarantee(e.rarityTier,customRules),cur+Math.min(delta,inventory.xp.available)));
 if(next===cur)return inventory;
 const assigned={...inventory.xp.assigned};if(next)assigned[key]=next;else delete assigned[key];
 return {...inventory,xp:{...inventory.xp,available:inventory.xp.available-(next-cur),assigned}};
}
/** XP efficacy: 100% at 100 / 200 / 300 / 400 / 500 / 600 XP by ascending rarity tier. */
export const XP_TIER_MULTIPLIER:Record<RarityTier,number>=Object.fromEntries(RARITY_TIERS.map((t,i)=>[t,1/(i+1)])) as Record<RarityTier,number>;
export function xpTierMultiplier(tier:RarityTier|null|undefined):number{return tier?XP_TIER_MULTIPLIER[tier]:1;}
/** K_tier = assigned XP / XP required for a guaranteed roll at that tier. */
export function xpRollChance(assignedXp:number,tier:RarityTier|null|undefined,customRules?:Partial<GameRulesConfig>|GameRulesOverride):number{
 const required=xpForGuarantee(tier,customRules);
 return Math.max(0,Math.min(required,assignedXp))/required;
}
/** Single-draw chance with an XP target: P = K_tier + (1 − K_tier) × Ppool, unrounded. */
export function getEffectiveProbability(poolProbabilityPercent:number,assignedXp:number,tier:RarityTier|null='common',customRules?:Partial<GameRulesConfig>|GameRulesOverride):number{
 const k=xpRollChance(assignedXp,tier,customRules);
 return (k+(1-k)*poolProbabilityPercent/100)*100;
}
/** Returns every assigned point to the available balance. */
export function refundAllXp(inventory:PlayerInventory):PlayerInventory{
 const back=Object.values(inventory.xp.assigned).reduce((s,n)=>s+n,0);
 if(!back)return inventory;
 return {...inventory,xp:{...inventory.xp,available:inventory.xp.available+back,assigned:{}}};
}
export const refundXp=(inventory:PlayerInventory,e:DrawResult)=>assignXp(inventory,e,-(inventory.xp.assigned[xpKey(e)]??0));
function cloneInventory(v:PlayerInventory):PlayerInventory{return {balls:Object.fromEntries(Object.entries(v.balls).map(([id,b])=>[id,{...b}])),items:{...v.items},collection:[...v.collection],pokemonDraws:v.pokemonDraws,activeCartridge:v.activeCartridge,xp:{...v.xp,assigned:{...v.xp.assigned}}};}
/** Each XP target of this kind gets a K% roll (K = assigned points), highest first, before the weighted pick. */
function xpRoll<T extends DrawResult>(candidates:T[],inventory:PlayerInventory,rng:()=>number,rules:GameRulesConfig):T|undefined{
 const targets=candidates.map(c=>({c,k:inventory.xp.assigned[xpKey(c)]??0})).filter(t=>t.k>0).sort((a,b)=>b.k-a.k);
 for(const t of targets)if(rng()<xpRollChance(t.k,t.c.rarityTier,rules))return t.c;
 return undefined;
}
export function drawWithInventory(
 entries:PokemonEntry[],
 initial:PlayerInventory,
 options:{mode:DrawMode;count?:number;filter?:PokemonFilterOptions},
 rng:()=>number=Math.random,
 customRules?:Partial<GameRulesConfig>|GameRulesOverride,
):SessionDraw{
 const rules=resolveGameRules(customRules);
 const inventory=cloneInventory(initial);
 const receipts:DrawReceipt[]=[];
 const obtain=(r:DrawResult,receipt:Omit<DrawReceipt,'earnedXp'|'result'>,hit:boolean)=>{
  const key=xpKey(r),spent=inventory.xp.assigned[key]??0;delete inventory.xp.assigned[key];
  const baseEarned=xpForResult(r)*(receipt.consumedBalls.includes('park-ball')?PARK_BALL_XP_MULTIPLIER:1);
  const earned=Math.max(0,baseEarned*rules.progression.xpGainMultiplier);
  inventory.xp.available+=earned;inventory.xp.totalEarned+=earned;
  receipts.push({result:r,...receipt,earnedXp:earned,...(spent?{consumedXp:spent}:{}),...(hit?{xpTargetHit:true}:{})});
 };
 const split=rules.mixedSplit;
 const splitTotal=Math.max(0,split.pokemon)+Math.max(0,split.items)+Math.max(0,split.balls);
 const pkmnCut=splitTotal>0?Math.max(0,split.pokemon)/splitTotal:0.8;
 const itemsCut=splitTotal>0?(Math.max(0,split.pokemon)+Math.max(0,split.items))/splitTotal:0.9;
 for(let i=0;i<(options.count??10);i++){
  const slot=options.mode==='mixed'?rng():0;
  const cartridgeMissing=rules.cartridgeRequirement.enabled&&activeCartridgeGeneration(inventory)===null;
  const noPokemon=options.mode==='mixed'&&(cartridgeMissing||getDynamicPool(entries,inventory,options.filter,rules).length===0);
  if(options.mode==='mixed'&&cartridgeMissing&&rules.cartridgeRequirement.fallbackDrawMode==='block')continue;
  const kind=options.mode==='mixed'?(noPokemon?(slot<0.5?'items':'balls'):slot<pkmnCut?'pokemon':slot<itemsCut?'items':'balls'):options.mode;
  if(kind==='pokemon'&&cartridgeMissing)continue;
  if(kind==='balls'){
   const hit=xpRoll(BALLS,inventory,rng,rules);const b=hit??pick(BALLS,b=>b.dropRatePercent,rng);if(!b)continue;
   const previous=inventory.balls[b.id];inventory.balls[b.id]={qty:(previous?.qty??0)+1,isActive:previous?.qty?previous.isActive:true};
   obtain(b,{consumedBalls:[]},!!hit);
  }else if(kind==='items'){
   const hit=xpRoll(ITEMS,inventory,rng,rules);const item=hit??getRandomItemByRarity(ITEMS,{},rng);if(!item)continue;
   inventory.items[item.id]=(inventory.items[item.id]??0)+1;obtain(item,{consumedBalls:[]},!!hit);
  }else{
   const pool=getDynamicPool(entries,inventory,options.filter,rules);
   const hit=xpRoll(pool.map(c=>c.entry),inventory,rng,rules);
   const p=hit?pool.find(c=>c.entry===hit):pick(pool,c=>c.weight,rng);if(!p)continue;
   // Affinities are recorded BEFORE changing collection, stones or counters.
   for(const id of p.effectiveBalls){const b=inventory.balls[id];if(b){b.qty=Math.max(0,b.qty-1);if(b.qty===0)b.isActive=false;}}
   const item=p.entry.isStarter?(rules.starterRules.requireProfsLetter?PROFS_LETTER_ID:undefined):requiredEvolutionItem(p.entry);
   if(item)inventory.items[item]=Math.max(0,(inventory.items[item]??0)-1);
   inventory.collection.push(p.entry.id);
   inventory.pokemonDraws++;
   obtain(p.entry,{consumedBalls:p.effectiveBalls,...(item?{consumedItem:item}:{})},!!hit);
  }
 }
 return {inventory,receipts};
}
/** Versioned, validated local saves; corrupt/unknown data can never inject resources into the pool. */
export function decodeInventory(raw:string|null, entries:PokemonEntry[],customRules?:Partial<GameRulesConfig>|GameRulesOverride):PlayerInventory{
 const inventory=emptyInventory();if(!raw)return inventory;
 try{
  const parsed:unknown=JSON.parse(raw);
  if(!parsed||typeof parsed!=='object'||!('version' in parsed)||(parsed.version!==1&&parsed.version!==2&&parsed.version!==3)||!('inventory' in parsed))return inventory;
  const v=parsed.inventory;if(!v||typeof v!=='object')return inventory;
  const qty=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0?n:0;
  if('balls' in v&&v.balls&&typeof v.balls==='object')for(const b of BALLS){const row=(v.balls as Record<string,unknown>)[b.id];if(row&&typeof row==='object'&&'qty'in row&&'isActive'in row){const q=qty(row.qty);inventory.balls[b.id]={qty:q,isActive:q>0&&row.isActive===true};}}
  if('items'in v&&v.items&&typeof v.items==='object')for(const item of ITEMS)inventory.items[item.id]=qty((v.items as Record<string,unknown>)[item.id]);
  if('collection'in v&&Array.isArray(v.collection)){const ids=new Set(entries.map(e=>e.id));inventory.collection=[...new Set(v.collection.filter((x):x is string=>typeof x==='string'&&ids.has(x)))];}
  if('pokemonDraws'in v)inventory.pokemonDraws=qty(v.pokemonDraws);
  // The inserted cartridge must be a real, owned cartridge; otherwise none is inserted.
  if('activeCartridge'in v&&typeof v.activeCartridge==='string'&&CARTRIDGE_IDS.includes(v.activeCartridge)&&(inventory.items[v.activeCartridge]??0)>=1)inventory.activeCartridge=v.activeCartridge;
  // Version 1 saves have no XP and start at zero.
  if('xp'in v&&v.xp&&typeof v.xp==='object'){
   const points=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>0?n:0;
   const x=v.xp as Record<string,unknown>;inventory.xp.available=points(x['available']);inventory.xp.totalEarned=points(x['totalEarned']);
    const valid=new Map<string,RarityTier|null>([...entries.map(e=>[`pokemon:${e.id}`,e.rarityTier] as const),...ITEMS.map(i=>[`item:${i.id}`,i.rarityTier] as const),...BALLS.map(b=>[`ball:${b.id}`,b.rarityTier] as const)]);
    if(x['assigned']&&typeof x['assigned']==='object')for(const [k,n] of Object.entries(x['assigned'] as Record<string,unknown>)){const cap=valid.has(k)?xpForGuarantee(valid.get(k),customRules):0,q=Math.min(cap,points(n));if(q)inventory.xp.assigned[k]=q;}
  }
 }catch{/* Recover a corrupt save without crashing. */}
 return inventory;
}
export function resultName(e:DrawResult):string{return isBallEntry(e)||isItemEntry(e)?e.displayNameIt:e.displayNameIt;}
export function toggleBall(inventory:PlayerInventory,id:BallEntry['id']):PlayerInventory{
 const b=inventory.balls[id];if(!b||b.qty<=0)return inventory;
 return {...inventory,balls:{...inventory.balls,[id]:{...b,isActive:!b.isActive}}};
}
