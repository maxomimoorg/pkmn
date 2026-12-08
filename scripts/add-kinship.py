"""Adds `kinship` to src/lib/pokemon/pokemon-index.json from PokeAPI pokemon_species.csv.
Rank: baby 0, base 1, fase1 2, fase2 3; Mega/Primal = max line stage + 0.5; Gigamax = max line stage + 0.4.

`form` (base/mega/gmax/alola/hisui...) is only the cosmetic variant; the stage comes from the species tree.
rank = depth(i) + (0 if the line's root is a baby else 1), where depth counts evolves_from links, so:
- branches share the depth of their siblings: Vileplume/Bellossom 3, Poliwrath/Politoed 3, Gardevoir/Gallade 3,
  Slowbro/Slowking 2, Glalie/Froslass 2, all 8 Eeveelutions 2;
- retroactive babies shift the line down by one: Pichu 0 / Pikachu 1 / Raichu 2 (same for Budew, Azurill);
- asymmetric lines: Flapple/Appletun/Dipplin 2, Hydrapple 3 (maxLineStage of Applin = fase2)."""
import csv, json, sys
P = "src/lib/pokemon/pokemon-index.json"
sp = {int(r["id"]): r for r in csv.DictReader(open(sys.argv[1] if len(sys.argv) > 1 else "/tmp/k/pokemon_species.csv"))}
parent = {i: int(r["evolves_from_species_id"]) if r["evolves_from_species_id"] else None for i, r in sp.items()}
children = {}
for c, p in parent.items():
    if p: children.setdefault(p, []).append(c)
def root(i):
    while parent[i]: i = parent[i]
    return i
def depth(i):
    d = 0
    while parent[i]: i = parent[i]; d += 1
    return d
def rank(i):
    return depth(i) + (0 if sp[root(i)]["is_baby"] == "1" else 1)
def maxdesc(i):
    return max([rank(i)] + [maxdesc(c) for c in children.get(i, [])])
STAGES = ["baby", "base", "fase1", "fase2"]
d = json.load(open(P))
base_id = {e["dexNumber"]: e["id"] for e in d["entries"] if e["form"] == "base" and e["dexNumber"]}
for e in d["entries"]:
    n = e["dexNumber"]
    if not n or n not in sp:
        e["kinship"] = None; continue
    r, m = rank(n), maxdesc(n)
    f = e["form"]
    mega = f.startswith("mega") or f == "primal"
    gmax = f == "gmax"
    e["kinship"] = {
        "stage": STAGES[r], "rank": m + 0.5 if mega else m + 0.4 if gmax else r,
        "isMega": mega, "isGigamax": gmax, "isAlternativeForm": f != "base",
        "parallelTo": base_id.get(n, e["id"]), "maxLineStage": STAGES[m],
    }
json.dump(d, open(P, "w"), ensure_ascii=False, separators=(",", ":"))
