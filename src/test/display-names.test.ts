import { describe, expect, it } from "vitest";
import index from "@/lib/pokemon/pokemon-index.json";
import { filterPokemon, resultName, type PokemonEntry } from "@/lib/pokemon";

const entries = (index as unknown as { entries: PokemonEntry[] }).entries;
const it_ = (id: string) => entries.find((e) => e.id === id)?.displayNameIt;

describe("official Italian display names", () => {
  it("every entry has a displayNameIt", () => {
    expect(entries.filter((e) => !e.displayNameIt)).toEqual([]);
  });
  it("Primal forms keep the space", () => {
    expect(it_("kyogre__primal")).toBe("Archeo Kyogre");
    expect(it_("groudon__primal")).toBe("Archeo Groudon");
  });
  it("Paldean Tauros breeds have no repetitions", () => {
    expect(it_("tauros__paldea_combat")).toBe("Tauros di Paldea Varietà Combattente");
    expect(it_("tauros__paldea_blaze")).toBe("Tauros di Paldea Varietà Infuocata");
    expect(it_("tauros__paldea_aqua")).toBe("Tauros di Paldea Varietà Acquatica");
  });
  it("special forms use official Italian names", () => {
    expect(it_("deoxys")).toBe("Deoxys Forma Normale");
    expect(it_("deoxys__speed")).toBe("Deoxys Forma Velocità");
    expect(it_("giratina__origin")).toBe("Giratina Forma Originale");
    expect(it_("lycanroc__midnight")).toBe("Lycanroc Forma Notte");
  });
  it("search matches Italian names and draws report them", () => {
    expect(filterPokemon(entries, { search: "archeo kyogre" }).map((e) => e.id)).toContain("kyogre__primal");
    expect(resultName(entries.find((e) => e.id === "giratina__origin")!)).toBe("Giratina Forma Originale");
  });
});
