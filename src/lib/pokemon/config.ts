import type { GameRulesConfig, GameRulesOverride } from "./types";

/** Regole classiche predefinite del modulo Pokémon. */
export const DEFAULT_RULES: GameRulesConfig = {
  mixedSplit: { pokemon: 80, items: 10, balls: 10 },
  cartridgeRequirement: {
    enabled: true,
    fallbackDrawMode: "farm_resources",
  },
  starterRules: {
    requireProfsLetter: true,
    alternativeFormsNeedBase: true,
  },
  progression: {
    xpGainMultiplier: 1.0,
  },
};

/** Modalità sandbox sbloccata: nessuna cartuccia richiesta, starter e forme speciali liberi, XP rapidi. */
export const SANDBOX_RULES: GameRulesConfig = {
  mixedSplit: { pokemon: 80, items: 10, balls: 10 },
  cartridgeRequirement: {
    enabled: false,
    fallbackDrawMode: "farm_resources",
  },
  starterRules: {
    requireProfsLetter: false,
    alternativeFormsNeedBase: false,
  },
  progression: {
    xpGainMultiplier: 2.0,
    guaranteeThresholds: {
      common: 50,
      uncommon: 100,
      rare: 150,
      "ultra-rare": 200,
      legendary: 250,
      mythical: 300,
    },
  },
};

/** Modalità hardcore: estrazioni bloccate senza cartuccia, XP dimezzati e soglie più alte. */
export const HARDCORE_RULES: GameRulesConfig = {
  mixedSplit: { pokemon: 70, items: 15, balls: 15 },
  cartridgeRequirement: {
    enabled: true,
    fallbackDrawMode: "block",
  },
  starterRules: {
    requireProfsLetter: true,
    alternativeFormsNeedBase: true,
  },
  progression: {
    xpGainMultiplier: 0.5,
    guaranteeThresholds: {
      common: 150,
      uncommon: 300,
      rare: 450,
      "ultra-rare": 600,
      legendary: 750,
      mythical: 900,
    },
  },
};

/** Unisce un override parziale con DEFAULT_RULES garantendo tutti i campi valorizzati. */
export function resolveGameRules(customRules?: Partial<GameRulesConfig> | GameRulesOverride): GameRulesConfig {
  if (!customRules || customRules === DEFAULT_RULES) return DEFAULT_RULES;
  if (customRules === SANDBOX_RULES) return SANDBOX_RULES;
  if (customRules === HARDCORE_RULES) return HARDCORE_RULES;
  const guaranteeThresholds =
    customRules.progression?.guaranteeThresholds ?? DEFAULT_RULES.progression.guaranteeThresholds;
  return {
    mixedSplit: {
      ...DEFAULT_RULES.mixedSplit,
      ...customRules.mixedSplit,
    },
    cartridgeRequirement: {
      ...DEFAULT_RULES.cartridgeRequirement,
      ...customRules.cartridgeRequirement,
    },
    starterRules: {
      ...DEFAULT_RULES.starterRules,
      ...customRules.starterRules,
    },
    progression: {
      xpGainMultiplier: customRules.progression?.xpGainMultiplier ?? DEFAULT_RULES.progression.xpGainMultiplier,
      ...(guaranteeThresholds ? { guaranteeThresholds } : {}),
    },
  };
}