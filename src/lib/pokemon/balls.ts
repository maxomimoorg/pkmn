import { DEFAULT_ASSETS, assetUrl } from './assets';
import type { BallEntry, PokemonEntry, PlayerInventory, RarityTier } from './types';
import { tierSharesFor, ITEM_EVOLUTIONS } from './items';

type RawBall = [string, string, string, BallEntry['category'], RarityTier, number, string];
const RAW: RawBall[] = [
 ['poke-ball','Poké Ball','Poké Ball','standard','common',10,'Base comuni · ×1,5 (esclusi Baby)'],
 ['great-ball','Great Ball','Mega Ball','standard','uncommon',28,'Fase 1 · ×2'],
 ['ultra-ball','Ultra Ball','Ultra Ball','standard','rare',52,'Fase 2 o rarità rara · ×2,5'],
 ['master-ball','Master Ball','Master Ball','exclusive','ultra-rare',100,'Leggendari, misteriosi o catch rate ≤3 · ×10'],
 ['premier-ball','Premier Ball','Premier Ball','standard','common',15,'Base comuni · ×1,5'],
 ['net-ball','Net Ball','Rete Ball','specialized','uncommon',32,'Acqua / Coleottero · ×3,5'],
 ['dive-ball','Dive Ball','Sub Ball','specialized','uncommon',35,'Acqua · ×3,5'],
 ['dusk-ball','Dusk Ball','Scuro Ball','specialized','rare',48,'Buio / Spettro / Roccia / Terra · ×3'],
 ['safari-ball','Safari Ball','Safari Ball','specialized','rare',55,'Erba / Terra / Coleottero · ×3'],
 ['sport-ball','Sport Ball','Gara Ball','specialized','rare',55,'Coleottero · ×4'],
 ['fast-ball','Fast Ball','Rapid Ball','specialized','rare',58,'Velocità ≥100 · ×3,5'],
 ['heavy-ball','Heavy Ball','Peso Ball','specialized','rare',56,'Peso ≥100 / 200 / 300 kg · ×2 / 3 / 4'],
 ['moon-ball','Moon Ball','Luna Ball','specialized','rare',60,'Linee Pietralunare o Folletto · ×(1,5 + 0,5 per pietra)'],
 ['level-ball','Level Ball','Level Ball','tactical','rare',62,'Sotto il rango medio: divario ≥0,5 / 1 / 2 · ×1,5 / 2,5 / 4'],
 ['love-ball','Love Ball','Love Ball','specialized','rare',60,'Folletto o linee con pietre · ×(1,5 + 0,25 per pietra pertinente)'],
 ['lure-ball','Lure Ball','Esca Ball','specialized','uncommon',35,'Acqua · ×3'],
 ['friend-ball','Friend Ball','Amico Ball','tactical','uncommon',30,'Baby o Base · ×2'],
 ['nest-ball','Nest Ball','Minor Ball','tactical','common',18,'Solo Baby · ×3'],
 ['quick-ball','Quick Ball','Rapida Ball','tactical','uncommon',36,'Velocità base ≥100 · ×3,5'],
 ['timer-ball','Timer Ball','Timer Ball','tactical','rare',50,'Rari ×(1 + min(2, catture/20)) · Ultra rari ×(1 + min(3, catture/15))'],
 ['repeat-ball','Repeat Ball','Bis Ball','tactical','uncommon',30,'Tipi elementali già presenti in collezione · ×3'],
 ['luxury-ball','Luxury Ball','Chic Ball','tactical','rare',58,'Ultra rari · ×3'],
 ['heal-ball','Heal Ball','Cura Ball','tactical','common',16,'Folletto / Psico · ×2'],
 ['dream-ball','Dream Ball','Dream Ball','tactical','rare',60,'Psico / Spettro · ×3'],
 ['beast-ball','Beast Ball','UC Ball','exclusive','ultra-rare',90,'Ultracreature · ×5; altri · ×0,1'],
 ['cherish-ball','Cherish Ball','Pregio Ball','exclusive','ultra-rare',95,'Misteriosi o status speciale · ×5'],
 ['park-ball','Park Ball','Parco Ball','exclusive','ultra-rare',85,'Stessa linea evolutiva di un posseduto · ×3; se consumata, XP della cattura ×2'],
 ['strange-ball','Strange Ball','Strange Ball','exclusive','ultra-rare',88,'Forme alternative · ×3'],
 ['lapoke-ball','Poké Ball (Hisui)','Poké Ball (Hisui)','hisui','common',14,'Base comuni · ×1,5 (esclusi Baby)'],
 ['lagreat-ball','Great Ball (Hisui)','Mega Ball (Hisui)','hisui','uncommon',30,'Fase 1 · ×2'],
 ['laultra-ball','Ultra Ball (Hisui)','Ultra Ball (Hisui)','hisui','rare',55,'Fase 2 o rarità rara · ×2,5'],
 ['laheavy-ball','Heavy Ball (Hisui)','Peso Ball (Hisui)','hisui','uncommon',34,'Peso ≥100 kg · ×2'],
 ['laleaden-ball','Leaden Ball','Megaton Ball','hisui','rare',58,'Peso ≥200 kg · ×3'],
 ['lagigaton-ball','Gigaton Ball','Gigaton Ball','hisui','ultra-rare',78,'Peso ≥300 kg · ×4'],
 ['lafeather-ball','Feather Ball','Piuma Ball','hisui','uncommon',32,'Volante · ×2'],
 ['lawing-ball','Wing Ball','Ala Ball','hisui','rare',54,'Volante · ×3'],
 ['lajet-ball','Jet Ball','Jet Ball','hisui','ultra-rare',76,'Volante · ×4'],
 ['laorigin-ball','Origin Ball','Origin Ball','hisui','ultra-rare',98,'Dialga / Palkia · ×10'],
];
/** Ball shares: only the tiers balls use (no legendary), so ball drop rates still sum to 100. */
export const BALL_TIER_SHARES_PERCENT = tierSharesFor(RAW.map(r=>r[4]));
export const BALLS: BallEntry[] = RAW.map(([id,name,displayNameIt,category,rarityTier,rarityScore,affinity]) => ({
 kind:'ball',id,name,displayNameIt,category,rarityTier,rarityScore,affinity,file:`${id}.png`,
 dropRatePercent:(BALL_TIER_SHARES_PERCENT[rarityTier] ?? 0)/RAW.filter(r=>r[4]===rarityTier).length,
}));
export const BALL_ICON_BASE_URL = DEFAULT_ASSETS.balls;
export const ballIconUrl = (e: Pick<BallEntry,'file'>, base=BALL_ICON_BASE_URL) => assetUrl(base, e.file);
export const isBallEntry = (e: { kind?: string } | PokemonEntry): e is BallEntry => 'kind' in e && e.kind==='ball';
export function collectionMeanRank(entries: PokemonEntry[], inventory: PlayerInventory): number {
 const owned=new Set(inventory.collection);
 const ranks=entries.filter(e=>owned.has(e.id) && e.kinship).map(e=>e.kinship?.rank ?? 0);
 return ranks.length ? ranks.reduce((a,b)=>a+b,0)/ranks.length : 0;
}
/** Game affinities, not battle capture formulae. Only quantities >0 and active switches apply. */
/** Elemental types of every owned Pokémon (Repeat Ball rule). */
export function ownedTypes(inventory: PlayerInventory, byId?: Map<string,PokemonEntry>): Set<string> {
 const out=new Set<string>();if(!byId)return out;
 for(const id of inventory.collection)for(const t of byId.get(id)?.types??[])out.add(t);
 return out;
}
/** Park Ball rule: the species' line (baseLineId) or direct pre-evolution is already owned. */
export function sharesOwnedLine(p: PokemonEntry, inventory: PlayerInventory, byId?: Map<string,PokemonEntry>): boolean {
 const owned=new Set(inventory.collection);
 if(p.evolvesFromId&&owned.has(p.evolvesFromId))return true;
 if(owned.has(p.baseLineId)&&p.baseLineId!==p.id)return true;
 if(!byId)return false;
 for(const id of owned){const o=byId.get(id);if(o&&o.id!==p.id&&o.baseLineId===p.baseLineId)return true;}
 return false;
}
export const PARK_BALL_XP_MULTIPLIER=2;
export function getAffinityMultiplier(ball: BallEntry | string, p: PokemonEntry, inventory: PlayerInventory, meanRank=0, entriesById?: Map<string,PokemonEntry>): number {
 const id=typeof ball==='string'?ball:ball.id;
 const stage=p.kinship?.stage;
 const type=(...t:string[])=>t.some(v=>p.types.includes(v));
 const ordinary=!p.kinship?.isAlternativeForm;
 switch(id){
 case 'poke-ball':case 'premier-ball':case 'lapoke-ball':return ordinary && stage==='base' && p.rarityTier==='common'?1.5:1;
 case 'nest-ball':return ordinary && stage==='baby'?3:1;
 case 'great-ball':case 'lagreat-ball':return stage==='fase1'?2:1;
 case 'ultra-ball':case 'laultra-ball':return stage==='fase2'||p.rarityTier==='rare'?2.5:1;
 case 'master-ball':return p.rarityTier==='legendary'||p.rarityTier==='mythical'||(p.catchRate!==null&&p.catchRate<=3)?10:1;
 case 'net-ball':return type('water','bug')?3.5:1;
 case 'dive-ball':return type('water')?3.5:1;
 case 'dusk-ball':return type('dark','ghost','rock','ground')?3:1;
 case 'safari-ball':return type('grass','ground','bug')?3:1;
 case 'sport-ball':return type('bug')?4:1;
 case 'fast-ball':return (p.baseSpeed??0)>=100?3.5:1;
 case 'heavy-ball':return (p.weightKg??0)>=300?4:(p.weightKg??0)>=200?3:(p.weightKg??0)>=100?2:1;
 case 'moon-ball':{
 const related=ITEM_EVOLUTIONS.some(e=>e.item==='moon-stone'&&(e.from===p.id||e.to===p.id));
 return related||type('fairy')?1.5+0.5*(inventory.items['moon-stone']??0):1;
 }
 case 'love-ball':{
 const stoneIds=new Set(ITEM_EVOLUTIONS.filter(e=>e.from===p.id||e.to===p.id).map(e=>e.item).filter(i=>i.endsWith('-stone')));
 if(type('fairy'))stoneIds.add('moon-stone');
 return stoneIds.size?1.5+0.25*[...stoneIds].reduce((s,i)=>s+(inventory.items[i]??0),0):1;
 }
 case 'level-ball':{const diff=meanRank-(p.kinship?.rank??0);return diff>=2?4:diff>=1?2.5:diff>=0.5?1.5:1;}
 case 'lure-ball':return type('water')?3:1;
 case 'friend-ball':return stage==='base'||stage==='baby'?2:1;
 case 'quick-ball':return (p.baseSpeed??0)>=100?3.5:1;
 case 'timer-ball':return p.rarityTier==='rare'?1+Math.min(2,inventory.pokemonDraws/20):p.rarityTier==='ultra-rare'?1+Math.min(3,inventory.pokemonDraws/15):1;
 case 'repeat-ball':return p.types.some(t=>ownedTypes(inventory,entriesById).has(t))?3:1;
 case 'luxury-ball':return p.rarityTier==='ultra-rare'?3:1;
 case 'heal-ball':return type('fairy','psychic')?2:1;
 case 'dream-ball':return type('psychic','ghost')?3:1;
 case 'beast-ball':return p.status==='ultra-beast'?5:0.1;
 case 'cherish-ball':return p.rarityTier==='mythical'||p.status==='special'?5:1;
 case 'park-ball':return sharesOwnedLine(p,inventory,entriesById)?3:1;
 case 'strange-ball':return p.kinship?.isAlternativeForm?3:1;
 case 'laheavy-ball':return (p.weightKg??0)>=100?2:1;
 case 'laleaden-ball':return (p.weightKg??0)>=200?3:1;
 case 'lagigaton-ball':return (p.weightKg??0)>=300?4:1;
 case 'lafeather-ball':return type('flying')?2:1;
 case 'lawing-ball':return type('flying')?3:1;
 case 'lajet-ball':return type('flying')?4:1;
 case 'laorigin-ball':return p.dexNumber===483||p.dexNumber===484?10:1;
 default:return 1;
 }
}
