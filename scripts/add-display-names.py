"""Adds official display names to src/lib/pokemon/pokemon-index.json.
Usage: python3 scripts/add-display-names.py [CSV cache directory]  (defaults to /tmp/poke-data)

Sources (PokeAPI CSV): pokemon_species_names (official species names, IT=8, EN=9),
pokemon_forms + pokemon_form_names (official form names). Rules:
- base form -> official species name ("Mr. Mime", "Farfetch’d", "Tipo Zero").
- mega/primal/gmax/regional forms -> fixed official patterns ("Mega Charizard X", "Venusaur Gigamax",
  "Rattata di Alola"; EN: "Alolan Rattata").
- other forms -> PokeAPI form name; when it does not already contain the species name it is shown as
  "Species (Form)". Forms with no PokeAPI match are listed in display-names-report.json, never invented.
"""
import csv, json, re, sys
from pathlib import Path
cache = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/poke-data')
rows = lambda n: list(csv.DictReader((cache / f'{n}.csv').open(encoding='utf-8')))
IT, EN = '8', '9'
species = {}
for r in rows('pokemon_species_names'):
    if r['local_language_id'] in (IT, EN): species.setdefault(int(r['pokemon_species_id']), {})[r['local_language_id']] = r['name']
pk = {r['id']: r for r in rows('pokemon')}
forms = {}
for r in rows('pokemon_forms'):
    forms[r['identifier']] = r
fnames = {}
for r in rows('pokemon_form_names'):
    if r['local_language_id'] in (IT, EN): fnames.setdefault(r['pokemon_form_id'], {})[r['local_language_id']] = r
REGION = {'alola': ('di Alola', 'Alolan'), 'galar': ('di Galar', 'Galarian'), 'hisui': ('di Hisui', 'Hisuian'), 'paldea': ('di Paldea', 'Paldean')}
norm = lambda s: re.sub('[^a-z0-9]', '', s.lower())
by_norm = {norm(k): v for k, v in forms.items()}
species_ident = {int(r['species_id']): r['identifier'] for r in pk.values() if r['is_default'] == '1'}
def form_row(n, f):
    ident = species_ident.get(n, '')
    cands = [ident + '-' + f.replace('_', '-'), ident + '-' + f.split('/')[-1].replace('_', '-')]
    extra = {'f': 'female', 'mega': 'mega', '10_percent': '10'}
    if f in extra: cands.append(ident + '-' + extra[f])
    for c in cands:
        if norm(c) in by_norm: return by_norm[norm(c)]
    for k, v in by_norm.items():  # e.g. pikachu-alola-cap, oricorio-pom-pom, minior-orange-meteor
        if k.startswith(norm(ident + f)): return v
    return None
P = Path('src/lib/pokemon/pokemon-index.json'); d = json.loads(P.read_text())
missing = []
for e in d['entries']:
    n, f = e['dexNumber'], e['form']
    if not n or n not in species:
        e['displayName'] = e['displayNameIt'] = {'egg': 'Uovo', 'question_mark': '?'}.get(e['id'], e['name']); continue
    it, en = species[n].get(IT) or species[n][EN], species[n][EN]
    region = f.split('_')[0]
    if f == 'base': nit, nen = it, en
    elif f.startswith('mega'):
        suf = f[5:].upper()
        nit = nen = ('Mega ' + en + (' ' + suf if suf else '')).strip()
        nit = 'Mega ' + it + (' ' + suf if suf else '')
    elif f == 'primal': nit, nen = 'Archeo' + it, 'Primal ' + en
    elif f == 'gmax': nit, nen = it + ' Gigamax', 'Gigantamax ' + en
    elif f in REGION: nit, nen = f'{it} {REGION[f][0]}', f'{REGION[f][1]} {en}'
    else:
        row = form_row(n, f); names = fnames.get(row['id'], {}) if row else {}
        fen = (names.get(EN) or {}).get('form_name', ''); fit = (names.get(IT) or {}).get('form_name', '') or fen
        if not fen:
            missing.append(e['id']); fen = fit = f.replace('_', ' ').replace('/', ' ').title()
        join = lambda sp, fn: fn if sp.lower() in fn.lower() else f'{sp} ({fn})'
        nit, nen = join(it, fit), join(en, fen)
        if region in REGION and f != region: nit, nen = f'{it} {REGION[region][0]} ({fit})', f'{REGION[region][1]} {en} ({fen})'
    e['displayNameIt'], e['displayName'] = re.sub(r'\s+', ' ', nit).strip(), re.sub(r'\s+', ' ', nen).strip()
P.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
Path('src/lib/pokemon/display-names-report.json').write_text(json.dumps({'source': 'https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv', 'formsWithoutOfficialName': missing}, indent=2, ensure_ascii=False))
print('Named', len(d['entries']), 'entries;', len(missing), 'without official form name:', missing)
