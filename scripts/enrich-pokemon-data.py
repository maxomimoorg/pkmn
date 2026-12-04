"""Offline PokeAPI enrichment. Usage: python3 scripts/enrich-pokemon-data.py [CSV cache directory].
Downloads only at authoring time; never changes precomputed rarity weights.
Unmapped cosmetic/new forms explicitly inherit canonical species statistics.
"""
import csv, json, re, sys, urllib.request
from pathlib import Path
cache = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/poke-data')
cache.mkdir(parents=True, exist_ok=True)
def rows(name):
 p=cache / (name+'.csv')
 if not p.exists(): urllib.request.urlretrieve('https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'+name+'.csv',p)
 return list(csv.DictReader(p.open()))
sp={int(r['id']):r for r in rows('pokemon_species')}
pk={int(r['id']):r for r in rows('pokemon')}
forms=rows('pokemon_forms'); types={r['id']:r['identifier'] for r in rows('types')}
pt={}; speed={}
for r in rows('pokemon_types'): pt.setdefault(int(r['pokemon_id']),[]).append(types[r['type_id']])
for r in rows('pokemon_stats'):
 if r['stat_id']=='6':speed[int(r['pokemon_id'])]=int(r['base_stat'])
path=Path('src/lib/pokemon/pokemon-index.json'); d=json.loads(path.read_text())
base={e['dexNumber']:e['id'] for e in d['entries'] if e['form']=='base' and e['dexNumber']}
entries={e['id']:e for e in d['entries']}
norm=lambda s:re.sub('[^a-z0-9]','',s.lower())
byname={norm(r['identifier']):int(r['id']) for r in pk.values()}
byname.update({norm(r['identifier']):int(r['pokemon_id']) for r in forms})
alias={'gmax':'gmax','galar_standard':'galar-standard','galar_zen':'galar-zen','10_percent':'10','paldea_aqua':'paldea-aqua-breed','paldea_blaze':'paldea-blaze-breed','paldea_combat':'paldea-combat-breed','rapid_strike_gmax':'rapid-strike-gmax','single_strike_gmax':'single-strike-gmax'}
parent={i:int(r['evolves_from_species_id']) if r['evolves_from_species_id'] else None for i,r in sp.items()}
def root(n):
 while parent[n]: n=parent[n]
 return n
def linebase(n):
 r=root(n)
 if sp[r]['is_baby']=='1':
  children=[i for i,p in parent.items() if p==r]
  if children:r=children[0]
 return base[r]
fallback=[]
for e in d['entries']:
 n=e['dexNumber']
 if not n or n not in sp:
  e.update(types=[],weightKg=None,baseSpeed=None,evolvesFromId=None,baseLineId=e['id'],statSource='non-pokemon');continue
 f=e['form']; canonical=base[n]; raw=sp[n]['identifier']
 default_pid=next((i for i,r in pk.items() if int(r['species_id'])==n and r['is_default']=='1'),n)
 variant=alias.get(f,f)
 if n==25 and f in ['alola','hoenn','kalos','original','partner','sinnoh','unova','world']:variant=f+'-cap'
 if n in [678,876,902,916] and f=='f':variant='female'
 if n==678 and f=='mega':variant='male-mega'
 if n==774 and f.startswith('core/') :variant=f.split('/')[1]
 if n==800:variant={'dawn_wings':'dawn','dusk_mane':'dusk'}.get(f,f)
 if n==801:variant={'original_color':'original','original_color/mega':'original-mega'}.get(f,f)
 if n==849 and f=='gmax':variant='amped-gmax'
 if n==875 and f=='noice_face':variant='noice'
 if n in [888,889] and f.startswith('crowned'):variant='crowned'
 if n==925 and f=='four':variant='family-of-four'
 if n==931 and f in ['blue','yellow','white']:variant=f+'-plumage'
 if n==978 and f=='mega':variant='curly-mega'
 if n==1017 and f in ['cornerstone','hearthflame','wellspring']:variant=f+'-mask'
 pid=default_pid if f=='base' else byname.get(norm(raw+'-'+variant))
 # Some ordinary variants map directly to the canonical API pokemon.
 if pid is None:
  pid=default_pid
  fallback.append(e['id'])
 p=parent[n]; prev=base.get(p) if p else None
 if f in ['alola','galar','hisui','paldea'] and prev and prev+'__'+f in entries:prev+='__'+f
 e.update(types=pt[pid],weightKg=int(pk[pid]['weight'])/10,baseSpeed=speed[pid],evolvesFromId=prev,baseLineId=linebase(n),statSource='canonical-fallback' if e['id'] in fallback else 'pokeapi-form')
 # Regional evolutions from regional parents, even when the evolved species has no regional suffix.
 if e['id']=='perrserker':e['evolvesFromId']='meowth__galar'
 if e['id']=='sirfetchd':e['evolvesFromId']='farfetchd__galar'
 if e['id']=='cursola':e['evolvesFromId']='corsola__galar'
 if e['id']=='runerigus':e['evolvesFromId']='yamask__galar'
 if e['id']=='overqwil':e['evolvesFromId']='qwilfish__hisui'
 if e['id']=='sneasler':e['evolvesFromId']='sneasel__hisui'
path.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
Path('src/lib/pokemon/enrichment-report.json').write_text(json.dumps({'source':'https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv','canonicalStatFallbacks':fallback},indent=2))
print('Enriched',len(d['entries']),'entries;',len(fallback),'canonical stat fallbacks (documented).')
