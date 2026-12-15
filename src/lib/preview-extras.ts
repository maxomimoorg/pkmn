import badgeSprites from "./badges.json";

/**
 * Graphics-only sprites shown in the preview page. They ship in the ZIP but have NO entry in
 * items.json (they are never drawn). Preview-only file: not part of the upstream repo.
 */
export interface ExtraSprite {
  id: string;
  name: string;
  /** Path under public/. */
  src: string;
}

export const UI_ICONS: ExtraSprite[] = [{ id: "x", name: "X", src: "/ui-icons/x.png" }];

/** Gym badges: graphics only, independently generated and never added to ITEMS. */
export const BADGES: ExtraSprite[] = badgeSprites;
