import { useEffect, useMemo, useState } from "react";
import { loadPokemonIndex } from "./data";
import type { PokemonEntry, PokemonFilterOptions } from "./types";
import { filterPokemon, findPokemon } from "./utils";

export function usePokemonIndex(): PokemonEntry[] | null {
  const [entries, setEntries] = useState<PokemonEntry[] | null>(null);
  useEffect(() => {
    let alive = true;
    void loadPokemonIndex().then((d) => alive && setEntries(d.entries));
    return () => { alive = false; };
  }, []);
  return entries;
}

export function usePokemon(key: string | number | undefined): PokemonEntry | undefined | null {
  const entries = usePokemonIndex();
  return useMemo(() => (entries && key !== undefined ? findPokemon(entries, key) : entries && undefined), [entries, key]) ?? (entries ? undefined : null);
}

export function useFilteredPokemon(options: PokemonFilterOptions): PokemonEntry[] {
  const entries = usePokemonIndex();
  const k = JSON.stringify(options);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (entries ? filterPokemon(entries, options) : []), [entries, k]);
}
