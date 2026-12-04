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
# Official Italian/English names for forms PokeAPI leaves unnamed (or names badly, e.g. Paldean Tauros).
# Format: id -> (Italian, English). Listed explicitly so nothing is invented by the generic fallback.
_F = lambda sp, it, en: (f'{sp} {it}', f'{sp} {en}')
OVERRIDES = {
  'pikachu__starter': ('Pikachu Compagno', 'Partner Pikachu'), 'eevee__partner': ('Eevee Compagno', 'Partner Eevee'),
  'deoxys': _F('Deoxys', 'Forma Normale', 'Normal Forme'), 'deoxys__attack': _F('Deoxys', 'Forma Attacco', 'Attack Forme'),
  'deoxys__defense': _F('Deoxys', 'Forma Difesa', 'Defense Forme'), 'deoxys__speed': _F('Deoxys', 'Forma Velocità', 'Speed Forme'),
  'wormadam': _F('Wormadam', 'Manto Pianta', 'Plant Cloak'), 'wormadam__sandy': _F('Wormadam', 'Manto Sabbia', 'Sandy Cloak'),
  'wormadam__trash': _F('Wormadam', 'Manto Scarti', 'Trash Cloak'),
  'giratina': _F('Giratina', 'Forma Alterata', 'Altered Forme'), 'giratina__origin': _F('Giratina', 'Forma Originale', 'Origin Forme'),
  'shaymin': _F('Shaymin', 'Forma Terra', 'Land Forme'), 'shaymin__sky': _F('Shaymin', 'Forma Cielo', 'Sky Forme'),
  'basculin': _F('Basculin', 'Forma Linearossa', 'Red-Striped Form'), 'basculin__blue_striped': _F('Basculin', 'Forma Lineablu', 'Blue-Striped Form'),
  'basculin__white_striped': _F('Basculin', 'Forma Lineabianca', 'White-Striped Form'),
  'darmanitan__zen': _F('Darmanitan', 'Stato Zen', 'Zen Mode'), 'darmanitan__galar_standard': ('Darmanitan di Galar', 'Galarian Darmanitan'),
  'darmanitan__galar_zen': ('Darmanitan di Galar Stato Zen', 'Galarian Darmanitan Zen Mode'),
  **{f'{n}__therian': _F(n.title(), 'Forma Totem', 'Therian Forme') for n in ('tornadus', 'thundurus', 'landorus', 'enamorus')},
  **{n: _F(n.title(), 'Forma Incarnazione', 'Incarnate Forme') for n in ('tornadus', 'thundurus', 'landorus', 'enamorus')},
  'keldeo': _F('Keldeo', 'Forma Normale', 'Ordinary Form'), 'keldeo__resolute': _F('Keldeo', 'Forma Risoluta', 'Resolute Form'),
  'meloetta': _F('Meloetta', 'Forma Canto', 'Aria Forme'), 'meloetta__pirouette': _F('Meloetta', 'Forma Danza', 'Pirouette Forme'),
  'meowstic': ('Meowstic ♂', 'Meowstic ♂'), 'meowstic__f': ('Meowstic ♀', 'Meowstic ♀'),
  'aegislash': _F('Aegislash', 'Forma Scudo', 'Shield Forme'), 'aegislash__blade': _F('Aegislash', 'Forma Spada', 'Blade Forme'),
  'zygarde': _F('Zygarde', 'Forma 50%', '50% Forme'), 'zygarde__10_percent': _F('Zygarde', 'Forma 10%', '10% Forme'),
  'zygarde__complete': _F('Zygarde', 'Forma Perfetta', 'Complete Forme'),
  'oricorio': _F('Oricorio', 'Stile Flamenco', 'Baile Style'), 'oricorio__pom_pom': _F('Oricorio', 'Stile Cheerdance', 'Pom-Pom Style'),
  'oricorio__pau': _F('Oricorio', 'Stile Hula', "Pa’u Style"), 'oricorio__sensu': _F('Oricorio', 'Stile Buyō', 'Sensu Style'),
  'lycanroc': _F('Lycanroc', 'Forma Giorno', 'Midday Form'), 'lycanroc__midnight': _F('Lycanroc', 'Forma Notte', 'Midnight Form'),
  'lycanroc__dusk': _F('Lycanroc', 'Forma Crepuscolo', 'Dusk Form'),
  'wishiwashi': _F('Wishiwashi', 'Forma Individuale', 'Solo Form'), 'wishiwashi__school': _F('Wishiwashi', 'Forma Banco', 'School Form'),
  **{f'minior__core__{c}': _F('Minior', f'Nucleo {i}', f'{c.title()} Core') for c, i in (('blue', 'Blu'), ('green', 'Verde'), ('indigo', 'Indaco'), ('orange', 'Arancione'), ('red', 'Rosso'), ('violet', 'Viola'), ('yellow', 'Giallo'))},
  'mimikyu': _F('Mimikyu', 'Forma Mascherata', 'Disguised Form'), 'mimikyu__busted': _F('Mimikyu', 'Forma Smascherata', 'Busted Form'),
  'necrozma__dusk_mane': _F('Necrozma', 'Criniera del Vespro', 'Dusk Mane'), 'necrozma__dawn_wings': _F('Necrozma', "Ali dell’Aurora", 'Dawn Wings'),
  'magearna__original_color': _F('Magearna', 'Colore Originale', 'Original Color'),
  'toxtricity': _F('Toxtricity', 'Forma Melodia', 'Amped Form'), 'toxtricity__low_key': _F('Toxtricity', 'Forma Basso', 'Low Key Form'),
  'eiscue': _F('Eiscue', 'Testa Gelo', 'Ice Face'), 'eiscue__noice_face': _F('Eiscue', 'Testa Disgelo', 'Noice Face'),
  'indeedee': ('Indeedee ♂', 'Indeedee ♂'), 'indeedee__f': ('Indeedee ♀', 'Indeedee ♀'),
  'morpeko': _F('Morpeko', 'Motivo Panciapiena', 'Full Belly Mode'), 'morpeko__hangry': _F('Morpeko', 'Motivo Panciavuota', 'Hangry Mode'),
  'zacian': _F('Zacian', 'Eroe di Mille Lotte', 'Hero of Many Battles'), 'zacian__crowned_sword': _F('Zacian', 'Re delle Spade', 'Crowned Sword'),
  'zamazenta': _F('Zamazenta', 'Eroe di Mille Lotte', 'Hero of Many Battles'), 'zamazenta__crowned_shield': _F('Zamazenta', 'Re degli Scudi', 'Crowned Shield'),
  'urshifu__single_strike_gmax': ('Urshifu Gigamax Stile Singolcolpo', 'Gigantamax Single Strike Urshifu'),
  'urshifu__rapid_strike_gmax': ('Urshifu Gigamax Stile Pluricolpo', 'Gigantamax Rapid Strike Urshifu'),
  'basculegion': ('Basculegion ♂', 'Basculegion ♂'), 'basculegion__f': ('Basculegion ♀', 'Basculegion ♀'),
  'oinkologne': ('Oinkologne ♂', 'Oinkologne ♂'), 'oinkologne__f': ('Oinkologne ♀', 'Oinkologne ♀'),
  'maushold': _F('Maushold', 'Famiglia da Tre', 'Family of Three'), 'maushold__four': _F('Maushold', 'Famiglia da Quattro', 'Family of Four'),
  'squawkabilly': _F('Squawkabilly', 'Piume Verdi', 'Green Plumage'), 'squawkabilly__blue': _F('Squawkabilly', 'Piume Azzurre', 'Blue Plumage'),
  'squawkabilly__white': _F('Squawkabilly', 'Piume Bianche', 'White Plumage'), 'squawkabilly__yellow': _F('Squawkabilly', 'Piume Gialle', 'Yellow Plumage'),
  'palafin': _F('Palafin', 'Forma Ingenua', 'Zero Form'), 'palafin__hero': _F('Palafin', 'Forma Possente', 'Hero Form'),
  'tatsugiri': _F('Tatsugiri', 'Forma Arcuata', 'Curly Form'), 'tatsugiri__droopy': _F('Tatsugiri', 'Forma Distesa', 'Droopy Form'),
  'tatsugiri__stretchy': _F('Tatsugiri', 'Forma Tesa', 'Stretchy Form'),
  'tauros__paldea_combat': ('Tauros di Paldea Varietà Combattente', 'Paldean Tauros Combat Breed'),
  'tauros__paldea_blaze': ('Tauros di Paldea Varietà Infuocata', 'Paldean Tauros Blaze Breed'),
  'tauros__paldea_aqua': ('Tauros di Paldea Varietà Acquatica', 'Paldean Tauros Aqua Breed'),
}
P = Path('src/lib/pokemon/pokemon-index.json'); d = json.loads(P.read_text())
missing = []
ids = {e['id'] for e in d['entries']}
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
    elif f == 'primal': nit, nen = 'Archeo ' + it, 'Primal ' + en
    elif f == 'gmax': nit, nen = it + ' Gigamax', 'Gigantamax ' + en
    elif f in REGION: nit, nen = f'{it} {REGION[f][0]}', f'{REGION[f][1]} {en}'
    else:
        row = form_row(n, f); names = fnames.get(row['id'], {}) if row else {}
        fen = (names.get(EN) or {}).get('form_name', ''); fit = (names.get(IT) or {}).get('form_name', '') or fen
        if not fen and e['id'] not in OVERRIDES:
            missing.append(e['id']); fen = fit = f.replace('_', ' ').replace('/', ' ').title()
        join = lambda sp, fn: fn if sp.lower() in fn.lower() else f'{sp} ({fn})'
        nit, nen = join(it, fit), join(en, fen)
        if region in REGION and f != region: nit, nen = f'{it} {REGION[region][0]} ({fit})', f'{REGION[region][1]} {en} ({fen})'
    if e['id'] in OVERRIDES:
        nit, nen = OVERRIDES[e['id']]
        if e['id'] in missing: missing.remove(e['id'])
    e['displayNameIt'], e['displayName'] = re.sub(r'\s+', ' ', nit).strip(), re.sub(r'\s+', ' ', nen).strip()
P.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
Path('src/lib/pokemon/display-names-report.json').write_text(json.dumps({'source': 'https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv', 'formsWithoutOfficialName': missing, 'manualOverrides': sorted(k for k in OVERRIDES if k in ids)}, indent=2, ensure_ascii=False))
print('Named', len(d['entries']), 'entries;', len(missing), 'without official form name:', missing)
