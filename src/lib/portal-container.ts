import { createContext, useContext } from "react";

/** Where Radix portals mount. The plugin points it at a [data-pkmn] node so scoped styles still apply. */
export const PortalContainerContext = createContext<HTMLElement | null>(null);
export const usePortalContainer = () => useContext(PortalContainerContext);
