import { createFileRoute } from '@tanstack/react-router';
import { PokedexScreen } from '@/components/pokemon/PokedexScreen';
export const Route=createFileRoute('/')({
 head:()=>({meta:[{title:'Pokédex Rarità — Collezione e sfere'},{name:'description',content:'Collezione Pokémon, 38 Poké Ball, strumenti evolutivi e probabilità di estrazione dinamiche.'},{property:'og:title',content:'Pokédex Rarità — Collezione e sfere'},{property:'og:description',content:'Sfere attive, inventario e progressione evolutiva della tua collezione Pokémon.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:Index,
});
function Index(){return <PokedexScreen/>;}
