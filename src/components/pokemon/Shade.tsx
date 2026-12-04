import type { KeyboardEvent, ReactElement } from "react";
import { cn } from "@/lib/utils";

/** none = full colour; inactive = owned but off (45%); dimmed = not owned (60%); locked = unusable (75%). */
export type ShadeLevel = "none" | "inactive" | "dimmed" | "locked";

const LEVELS: Record<ShadeLevel, string> = {
  none: "bg-shade/0",
  inactive: "bg-shade/45",
  dimmed: "bg-shade/60",
  locked: "bg-shade/75",
};

export function shadeLevel(flags: { locked?: boolean | undefined; dimmed?: boolean | undefined; inactive?: boolean | undefined }): ShadeLevel {
  if (flags.locked === true) {
    return "locked";
  }
  if (flags.dimmed === true) {
    return "dimmed";
  }
  if (flags.inactive === true) {
    return "inactive";
  }
  return "none";
}

export function ShadeOverlay({ level }: { level: ShadeLevel }): ReactElement {
  return <span aria-hidden className={cn("shade-veil", LEVELS[level])} />;
}

/** Desaturation that pairs with the veil so shaded sprites read as switched off. */
export function shadeImageClass(level: ShadeLevel): string {
  return level === "locked" ? "grayscale" : level === "dimmed" ? "grayscale-[60%]" : "";
}

/** role=button props for a clickable sprite/card: click, Enter and Space. */
export function pressable(onPress: () => void, pressed: boolean, disabled: boolean): {
  role: "button";
  tabIndex: number;
  "aria-pressed": boolean;
  "aria-disabled": boolean;
  onClick: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
} {
  return {
    role: "button",
    tabIndex: disabled ? -1 : 0,
    "aria-pressed": pressed,
    "aria-disabled": disabled,
    onClick: () => {
      if (!disabled) {
        onPress();
      }
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (!disabled && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        onPress();
      }
    },
  };
}
