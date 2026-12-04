import { useEffect, useState } from 'react';
import type { PokemonEntry, PlayerInventory } from './types';
import { decodeInventory, emptyInventory } from './progression';
export const INVENTORY_STORAGE_KEY='pokemon-player-v1';
export function useInventory(entries:PokemonEntry[]|null){
 const [inventory,setInventory]=useState<PlayerInventory>(emptyInventory);
 const [ready,setReady]=useState(false);
 const [storageError,setStorageError]=useState(false);
 useEffect(()=>{
  if(!entries)return;
  try{setInventory(decodeInventory(localStorage.getItem(INVENTORY_STORAGE_KEY),entries));}catch{setStorageError(true);}
  setReady(true);
 },[entries]);
 useEffect(()=>{
  if(!ready)return;
  try{localStorage.setItem(INVENTORY_STORAGE_KEY,JSON.stringify({version:3,inventory}));}catch{setStorageError(true);}
 },[inventory,ready]);
 return {inventory,setInventory,ready,storageError};
}
